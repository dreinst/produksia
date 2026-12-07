import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { hashKataSandi } from "../src/lib/kataSandi";
import { D } from "../src/lib/uang";
import { buatDataInduk, ubahDataInduk } from "../src/lib/aksi/dataInduk";
import { bukaKembaliTahun, tutupTahun } from "../src/lib/aksi/tutupBuku";
import { ajukanDokumen, setujuiDokumen, tolakDokumen } from "../src/lib/aksi/persetujuan";
import { hitungHak, HAK_TERTINGGI_SAJA } from "../src/lib/hakAkses";
import { formulir, harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";

/*
 * Pengajuan ke Pemilik (keputusan pemilik sesudah panduan Admin): Harga Minimum barang dan tutup/buka kembali tahun
 * buku oleh selain Pemilik/Superadmin menjadi pengajuan yang baru berlaku setelah Pemilik menyetujui.
 *  1. Admin mengubah Harga Minimum: kolom lain tersimpan, Harga Minimum tetap, pengajuan MENUNGGU + log + notifikasi.
 *  2. Pengajuan ganda ditolak (berurutan dan serentak); simpan ulang tanpa mengubah Harga Minimum tetap boleh.
 *  3. Admin dan Kasir tidak bisa menyetujui; Pemilik menyetujui dan nilainya berlaku.
 *  4. Pemilik mengubah langsung (berjejak di log); pengajuan yang nilai lamanya sudah berubah ditolak saat disetujui.
 *  5. Barang baru dari Admin dengan Harga Minimum: tersimpan 0, Harga Minimum diajukan.
 *  6. Tutup dan buka kembali tahun buku dari Admin lewat pengajuan; ditolak tetap, disetujui berlaku.
 * Data uji berawalan UJAJU dan dihapus di awal dan akhir.
 */

const K = "UJAJU";
const ADMIN = "uji-aju-admin";
const ADMIN2 = "uji-aju-admin2";
const PEMILIK = "uji-aju-pemilik";
const KASIR = "uji-aju-kasir";
const sama = (a: unknown, b: number) => D(a as number).equals(D(b));

async function bersihkan(tahunUji: number | null) {
  const aju = await db.pengajuanPerubahan.findMany({
    where: { OR: [{ sasaran: { startsWith: K } }, ...(tahunUji ? [{ tahun: tahunUji }] : [])] },
    select: { id: true, nomor: true },
  });
  const nomor = aju.map((a) => a.nomor);
  await db.notifikasi.deleteMany({ where: { OR: nomor.map((n) => ({ judul: { contains: n } })) } });
  await db.logAktivitas.deleteMany({ where: { OR: [{ nomor: { in: nomor } }, { nomor: { startsWith: K } }] } });
  await db.pengajuanPerubahan.deleteMany({ where: { id: { in: aju.map((a) => a.id) } } });
  const brg = (await db.barang.findMany({ where: { kode: { startsWith: K } }, select: { id: true } })).map((b) => b.id);
  await db.riwayatHargaBarang.deleteMany({ where: { barangId: { in: brg } } });
  await db.barang.deleteMany({ where: { id: { in: brg } } });
}

const isiBarang = (b: { kode: string; nama: string }, ubah: Record<string, string | number>) =>
  formulir({ kode: b.kode, nama: b.nama, jenis: "BARANG", perusahaanId: "utama", satuan: "pcs", warna: "", hargaBeli: 0, hargaJual: 100_000, stokMinimum: 0, hargaMinimum: 0, ...ubah });

async function main() {
  pastikan(HAK_TERTINGGI_SAJA.includes("perubahan-owner.setujui"), "perubahan-owner.setujui hanya untuk Pemilik/Superadmin");
  pastikan(!hitungHak("ADMIN").includes("perubahan-owner.setujui") && hitungHak("ADMIN").includes("perubahan-owner.lihat"), "Admin bawaan bisa melihat pengajuan tapi tidak menyetujui");
  pastikan(hitungHak("PEMILIK").includes("perubahan-owner.setujui") && hitungHak("SUPERADMIN").includes("perubahan-owner.setujui"), "Pemilik dan Superadmin bisa menyetujui");

  // tahun uji: tahun lampau yang belum ditutup dan tanpa pengajuan menunggu
  const ditutup = new Set((await db.tutupBuku.findMany({ select: { tahun: true } })).map((t) => t.tahun));
  const sibuk = new Set((await db.pengajuanPerubahan.findMany({ where: { statusPersetujuan: "MENUNGGU", tahun: { not: null } }, select: { tahun: true } })).map((t) => t.tahun));
  const tahunUji = [2001, 2002, 2003, 2004, 2005].find((t) => !ditutup.has(t) && !sibuk.has(t));
  pastikan(tahunUji, `ada tahun uji yang masih terbuka (${tahunUji})`);
  await bersihkan(null);

  for (const [nama, peran] of [[ADMIN, "ADMIN"], [ADMIN2, "ADMIN"], [PEMILIK, "PEMILIK"], [KASIR, "KASIR"]] as const) {
    await db.pengguna.upsert({
      where: { namaPengguna: nama },
      create: { namaPengguna: nama, nama: `${peran} Uji Pengajuan`, peran, kataSandiHash: await hashKataSandi(`${nama}-123`) },
      update: { peran, aktif: true },
    });
  }
  const pemilik = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: PEMILIK } });
  const admin = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: ADMIN } });

  console.log("=== 1. Admin mengubah Harga Minimum ===");
  const b = await db.barang.create({ data: { kode: `${K}-01`, nama: `${K} Lampu Uji`, jenis: "BARANG", perusahaanId: "utama", satuan: "pcs", hargaJual: 100_000, hargaMinimum: 0 } });
  const baca = () => db.barang.findUniqueOrThrow({ where: { id: b.id } });
  await sebagai(ADMIN, () => jalankan("Admin menyimpan warna baru dan Harga Minimum 50 rb", () => ubahDataInduk("barang", b.id, isiBarang(b, { warna: "Merah", hargaMinimum: 50_000 }))));
  let brg = await baca();
  pastikan(brg.warna === "Merah" && sama(brg.hargaMinimum, 0), "warna tersimpan langsung, Harga Minimum tetap 0");
  const aju1 = await db.pengajuanPerubahan.findFirstOrThrow({ where: { barangId: b.id, statusPersetujuan: "MENUNGGU" } });
  pastikan(aju1.jenis === "HARGA_MINIMUM" && sama(aju1.nilaiLama, 0) && sama(aju1.nilaiBaru, 50_000) && aju1.diajukanOlehId === admin.id, `pengajuan ${aju1.nomor} MENUNGGU: 0 menjadi 50.000 dari Admin`);
  const logAju = await db.logAktivitas.findFirst({ where: { nomor: aju1.nomor, aksi: "AJUKAN" } });
  pastikan(logAju?.keterangan?.includes("0 menjadi 50.000"), `log AJUKAN memuat nilai lama dan baru ("${logAju?.keterangan}")`);
  const notif = await db.notifikasi.findMany({ where: { judul: { contains: aju1.nomor } }, select: { penggunaId: true } });
  pastikan(notif.some((n) => n.penggunaId === pemilik.id) && !notif.some((n) => n.penggunaId === admin.id), "Pemilik mendapat notifikasi, pengaju tidak");

  console.log("=== 2. Pengajuan ganda ===");
  await sebagai(ADMIN2, () => harusDitolak("Admin lain mengajukan Harga Minimum 60 rb", () => ubahDataInduk("barang", b.id, isiBarang(b, { warna: "Merah", hargaMinimum: 60_000 })), "masih punya pengajuan"));
  await sebagai(ADMIN2, () => jalankan("Admin lain mengubah warna dengan Harga Minimum lama", () => ubahDataInduk("barang", b.id, isiBarang(b, { warna: "Biru", hargaMinimum: 0 }))));
  brg = await baca();
  pastikan(brg.warna === "Biru" && (await db.pengajuanPerubahan.count({ where: { barangId: b.id } })) === 1, "warna berubah, tetap satu pengajuan");
  const b2 = await db.barang.create({ data: { kode: `${K}-02`, nama: `${K} Kabel Uji`, jenis: "BARANG", perusahaanId: "utama", satuan: "pcs", hargaJual: 100_000, hargaMinimum: 0 } });
  const serentak = await sebagai(ADMIN, () =>
    Promise.allSettled([20_000, 30_000, 40_000].map((v) => ubahDataInduk("barang", b2.id, isiBarang(b2, { hargaMinimum: v })))),
  );
  // revalidatePath di luar permintaan HTTP melempar galat sesudah transaksi selesai; itu dihitung berhasil (lihat jalankan)
  const gagal = serentak
    .filter((h) => h.status === "rejected")
    .map((h) => String((h as PromiseRejectedResult).reason?.message ?? ""))
    .filter((m) => !m.includes("static generation store missing") && !m.includes("outside a request scope"));
  pastikan(
    (await db.pengajuanPerubahan.count({ where: { barangId: b2.id } })) === 1 && gagal.length === 2 && gagal.every((g) => g.includes("masih punya pengajuan")),
    `tiga kiriman serentak menghasilkan satu pengajuan, dua lainnya ditolak sebagai ganda (${gagal.length})`,
  );

  console.log("=== 3. Siapa yang boleh menyetujui ===");
  await sebagai(ADMIN2, () => harusDitolak("Admin menyetujui pengajuan", () => setujuiDokumen("pengajuanPerubahan", aju1.id), "tidak punya hak"));
  await sebagai(KASIR, () => harusDitolak("Kasir mengubah Harga Minimum", () => ubahDataInduk("barang", b.id, isiBarang(b, { hargaMinimum: 10_000 })), "tidak punya hak"));
  await sebagai(KASIR, () => harusDitolak("Kasir menyetujui pengajuan", () => setujuiDokumen("pengajuanPerubahan", aju1.id), "tidak punya hak"));
  await sebagai(PEMILIK, () => jalankan("Pemilik menyetujui", () => setujuiDokumen("pengajuanPerubahan", aju1.id)));
  brg = await baca();
  const aju1s = await db.pengajuanPerubahan.findUniqueOrThrow({ where: { id: aju1.id } });
  pastikan(sama(brg.hargaMinimum, 50_000) && aju1s.statusPersetujuan === "DISETUJUI" && aju1s.disetujuiOlehId === pemilik.id, "Harga Minimum menjadi 50.000, pengajuan DISETUJUI oleh Pemilik");
  pastikan(!!(await db.logAktivitas.findFirst({ where: { nomor: aju1.nomor, aksi: "SETUJUI" } })), "persetujuan tercatat di log");
  await sebagai(PEMILIK, () => harusDitolak("Pemilik menyetujui dua kali", () => setujuiDokumen("pengajuanPerubahan", aju1.id), "perubahannya sudah berlaku"));

  console.log("=== 4. Pemilik langsung dan nilai usang ===");
  await sebagai(PEMILIK, () => jalankan("Pemilik mengubah Harga Minimum langsung ke 70 rb", () => ubahDataInduk("barang", b.id, isiBarang(b, { warna: "Biru", hargaMinimum: 70_000 }))));
  brg = await baca();
  pastikan(sama(brg.hargaMinimum, 70_000) && (await db.pengajuanPerubahan.count({ where: { barangId: b.id, statusPersetujuan: "MENUNGGU" } })) === 0, "Pemilik langsung berlaku tanpa pengajuan");
  pastikan(!!(await db.logAktivitas.findFirst({ where: { nomor: b.kode, jenis: "Harga Minimum", keterangan: { contains: "50.000 menjadi 70.000" } } })), "perubahan langsung Pemilik tercatat di log");
  await sebagai(ADMIN, () => jalankan("Admin mengajukan 80 rb", () => ubahDataInduk("barang", b.id, isiBarang(b, { warna: "Biru", hargaMinimum: 80_000 }))));
  const aju2 = await db.pengajuanPerubahan.findFirstOrThrow({ where: { barangId: b.id, statusPersetujuan: "MENUNGGU" } });
  await sebagai(PEMILIK, () => jalankan("Pemilik mengubah langsung ke 75 rb saat pengajuan menunggu", () => ubahDataInduk("barang", b.id, isiBarang(b, { warna: "Biru", hargaMinimum: 75_000 }))));
  await sebagai(PEMILIK, () => harusDitolak("Pemilik menyetujui pengajuan yang nilai lamanya sudah berubah", () => setujuiDokumen("pengajuanPerubahan", aju2.id), "sudah berubah sejak diajukan"));
  pastikan(sama((await baca()).hargaMinimum, 75_000), "Harga Minimum tetap 75.000");
  await sebagai(PEMILIK, () => harusDitolak("Pemilik menolak tanpa alasan", () => tolakDokumen("pengajuanPerubahan", aju2.id, ""), "lasan"));
  await sebagai(PEMILIK, () => jalankan("Pemilik menolak dengan alasan", () => tolakDokumen("pengajuanPerubahan", aju2.id, "Sudah diatur langsung")));
  const aju2s = await db.pengajuanPerubahan.findUniqueOrThrow({ where: { id: aju2.id } });
  pastikan(aju2s.statusPersetujuan === "DITOLAK" && aju2s.catatanPenolakan === "Sudah diatur langsung" && sama((await baca()).hargaMinimum, 75_000), "pengajuan DITOLAK dengan alasan, nilai tidak berubah");
  pastikan(!!(await db.logAktivitas.findFirst({ where: { nomor: aju2.nomor, aksi: "TOLAK" } })), "penolakan tercatat di log");
  await sebagai(ADMIN, () => harusDitolak("Admin mengajukan ulang pengajuan yang ditolak", () => ajukanDokumen("pengajuanPerubahan", aju2.id), "tidak punya hak"));

  console.log("=== 5. Barang baru dari Admin ===");
  await sebagai(ADMIN, () =>
    jalankan("Admin menambah barang dengan Harga Minimum 30 rb", () =>
      buatDataInduk("barang", formulir({ kode: `${K}-03`, nama: `${K} Tripod Uji`, jenis: "BARANG", perusahaanId: "utama", satuan: "pcs", hargaJual: 50_000, hargaMinimum: 30_000 })),
    ),
  );
  const b3 = await db.barang.findUniqueOrThrow({ where: { kode: `${K}-03` } });
  const aju3 = await db.pengajuanPerubahan.findFirst({ where: { barangId: b3.id, statusPersetujuan: "MENUNGGU" } });
  pastikan(sama(b3.hargaMinimum, 0) && sama(b3.hargaJual, 50_000) && !!aju3 && sama(aju3.nilaiLama, 0) && sama(aju3.nilaiBaru, 30_000), "barang tersimpan berharga jual 50.000 dan Harga Minimum 0, 30.000 diajukan");
  await sebagai(PEMILIK, () =>
    jalankan("Pemilik menambah barang dengan Harga Minimum 30 rb", () =>
      buatDataInduk("barang", formulir({ kode: `${K}-04`, nama: `${K} Stand Uji`, jenis: "BARANG", perusahaanId: "utama", satuan: "pcs", hargaJual: 50_000, hargaMinimum: 30_000 })),
    ),
  );
  const b4 = await db.barang.findUniqueOrThrow({ where: { kode: `${K}-04` } });
  pastikan(sama(b4.hargaMinimum, 30_000) && (await db.pengajuanPerubahan.count({ where: { barangId: b4.id } })) === 0, "barang baru dari Pemilik langsung ber-Harga Minimum 30.000");

  console.log(`=== 6. Tutup dan buka kembali tahun ${tahunUji} ===`);
  await sebagai(KASIR, () => harusDitolak("Kasir menutup tahun", () => tutupTahun(formulir({ tahun: tahunUji })), "tidak punya hak"));
  await sebagai(ADMIN, () => jalankan(`Admin mengajukan tutup ${tahunUji}`, () => tutupTahun(formulir({ tahun: tahunUji }))));
  pastikan(!(await db.tutupBuku.findUnique({ where: { tahun: tahunUji } })), `tahun ${tahunUji} belum ditutup`);
  const ajuT = await db.pengajuanPerubahan.findFirstOrThrow({ where: { tahun: tahunUji, statusPersetujuan: "MENUNGGU" } });
  pastikan(ajuT.jenis === "TUTUP_BUKU", `pengajuan ${ajuT.nomor} tutup buku menunggu`);
  await sebagai(ADMIN2, () => harusDitolak(`Admin lain mengajukan tutup ${tahunUji} lagi`, () => tutupTahun(formulir({ tahun: tahunUji })), "masih punya pengajuan"));
  await sebagai(ADMIN2, () => harusDitolak("Admin menyetujui tutup buku", () => setujuiDokumen("pengajuanPerubahan", ajuT.id), "tidak punya hak"));
  await sebagai(PEMILIK, () => jalankan("Pemilik menyetujui tutup buku", () => setujuiDokumen("pengajuanPerubahan", ajuT.id)));
  const tb = await db.tutupBuku.findUnique({ where: { tahun: tahunUji } });
  pastikan(tb?.statusPersetujuan === "DISETUJUI" && tb.diajukanOlehId === admin.id && tb.disetujuiOlehId === pemilik.id, `tahun ${tahunUji} ditutup, diajukan Admin dan disetujui Pemilik`);
  pastikan(
    !!(await db.logAktivitas.findFirst({ where: { aksi: "TUTUP", keterangan: { contains: ajuT.nomor } } })),
    "log tutup buku menyebut nomor pengajuan",
  );

  await sebagai(ADMIN, () => jalankan(`Admin mengajukan buka kembali ${tahunUji}`, () => bukaKembaliTahun(formulir({ tahun: tahunUji }))));
  const ajuB1 = await db.pengajuanPerubahan.findFirstOrThrow({ where: { tahun: tahunUji, statusPersetujuan: "MENUNGGU" } });
  pastikan(ajuB1.jenis === "BUKA_BUKU" && !!(await db.tutupBuku.findUnique({ where: { tahun: tahunUji } })), "pengajuan buka kembali menunggu, tahun tetap ditutup");
  await sebagai(PEMILIK, () => jalankan("Pemilik menolak buka kembali", () => tolakDokumen("pengajuanPerubahan", ajuB1.id, "Laporan sudah dikirim")));
  pastikan(!!(await db.tutupBuku.findUnique({ where: { tahun: tahunUji } })), "ditolak: tahun tetap ditutup");
  await sebagai(ADMIN, () => jalankan(`Admin mengajukan buka kembali ${tahunUji} lagi`, () => bukaKembaliTahun(formulir({ tahun: tahunUji }))));
  const ajuB2 = await db.pengajuanPerubahan.findFirstOrThrow({ where: { tahun: tahunUji, statusPersetujuan: "MENUNGGU" } });
  await sebagai(PEMILIK, () => jalankan("Pemilik menyetujui buka kembali", () => setujuiDokumen("pengajuanPerubahan", ajuB2.id)));
  pastikan(!(await db.tutupBuku.findUnique({ where: { tahun: tahunUji } })), `tahun ${tahunUji} terbuka lagi`);

  await sebagai(ADMIN, () => jalankan(`Admin mengajukan tutup ${tahunUji} sekali lagi`, () => tutupTahun(formulir({ tahun: tahunUji }))));
  const ajuT2 = await db.pengajuanPerubahan.findFirstOrThrow({ where: { tahun: tahunUji, statusPersetujuan: "MENUNGGU" } });
  await sebagai(PEMILIK, () => jalankan(`Pemilik menutup ${tahunUji} langsung saat pengajuan menunggu`, () => tutupTahun(formulir({ tahun: tahunUji }))));
  await sebagai(PEMILIK, () => harusDitolak("Pemilik menyetujui pengajuan tutup yang sudah tidak berlaku", () => setujuiDokumen("pengajuanPerubahan", ajuT2.id), "sudah ditutup"));
  await sebagai(PEMILIK, () => jalankan("Pemilik menolak pengajuan basi", () => tolakDokumen("pengajuanPerubahan", ajuT2.id, "Sudah ditutup langsung")));
  await sebagai(PEMILIK, () => jalankan(`Pemilik membuka ${tahunUji} langsung (pemulihan)`, () => bukaKembaliTahun(formulir({ tahun: tahunUji }))));
  pastikan(!(await db.tutupBuku.findUnique({ where: { tahun: tahunUji } })), `tahun ${tahunUji} kembali terbuka seperti sebelum uji`);

  await bersihkan(tahunUji);
  console.log("Uji pengajuan ke Pemilik selesai.");
}

main()
  .catch(async (e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
