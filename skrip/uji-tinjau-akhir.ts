import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { D } from "../src/lib/uang";
import { catatJurnal, tandaiProyek } from "../src/lib/akuntansi";
import { periksaTanpaProyekNegatif, saldoBebanTanpaProyek } from "../src/lib/alokasiBiaya";
import { buatJurnalManual, buatKasKeluar } from "../src/lib/aksi/jurnal";
import { buatAlokasiBiayaProyek } from "../src/lib/aksi/alokasiBiaya";
import { ajukanDokumen, setujuiDokumen } from "../src/lib/aksi/persetujuan";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import { buatPenawaran, buatPesanan } from "../src/lib/aksi/penjualan";
import { ubahPenawaran } from "../src/lib/aksi/dokumenPenjualan";
import { aturAktifItemKatalog, simpanItemKatalog } from "../src/lib/aksi/katalog";
import { buatDataInduk, ubahDataInduk } from "../src/lib/aksi/dataInduk";
import { aturPersetujuan, formulir, harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";

/*
 * Uji regresi temuan tinjauan akhir (TEMUAN-TINJAU-AKHIR.md, HEAD 0eb4aff). Tiap bagian memakai skenario gagal yang
 * ditemukan peninjau dan memastikan skenario itu kini ditolak.
 *  1. Alokasi bertanggal mundur tidak boleh memakai biaya yang sudah dialokasikan dokumen bertanggal lebih akhir.
 *  2. Jurnal biaya asal yang sudah dialokasikan tidak bisa dihapus (jurnal umum, dokumen kas); kartu Integritas
 *     menangkap beban tanpa proyek yang negatif.
 *  3. Barang titipan klien atau nonaktif ditolak server di baris BARU penawaran dan pesanan (permintaan langsung);
 *     baris lama di penawaran yang diubah tetap boleh.
 *  4. Paket aktif tidak boleh memuat komponen titipan atau nonaktif, dari dua arah: mengisi komponen paket aktif, dan
 *     menandai titipan atau menonaktifkan item yang jadi komponen paket aktif; mengaktifkan paket berkomponen kotor.
 *  5. Harga jual dan harga minimum Barang lewat data induk wajib `katalog.kelola`; Gudang tetap bisa mengubah kolom lain.
 *  6. Jurnal berproyek X yang ditandai proyek Y tidak mengosongkan baris X (tandaiProyek dan trigger jurnal_proyek_ke_baris).
 * Data uji berawalan TTA dan dibuang di awal dan akhir.
 */

const K = "TTA";
const TH = new Date().getFullYear();
const tgl = (bb: string) => `${TH}-${bb}`;
const sama = (a: unknown, b: number) => D(a as number).equals(D(b));

async function bersihkan() {
  const proyek = await db.proyek.findMany({ where: { kode: { startsWith: K } }, select: { id: true } });
  const akun = await db.akun.findMany({ where: { kode: { startsWith: K } }, select: { id: true } });
  const idProyek = proyek.map((p) => p.id);
  const idAkun = akun.map((a) => a.id);
  const jurnal = await db.jurnal.findMany({ where: { OR: [{ baris: { some: { akunId: { in: idAkun } } } }, { baris: { some: { proyekId: { in: idProyek } } } }] }, select: { id: true } });
  const idJurnal = jurnal.map((j) => j.id);
  await db.alokasiBiayaProyek.deleteMany({ where: { akunBebanId: { in: idAkun } } });
  await db.dokumenKas.deleteMany({ where: { OR: [{ akunLawanId: { in: idAkun } }, { jurnalId: { in: idJurnal } }] } });
  await db.barisJurnal.deleteMany({ where: { jurnalId: { in: idJurnal } } });
  await db.jurnal.deleteMany({ where: { id: { in: idJurnal } } });
  await db.proyek.deleteMany({ where: { id: { in: idProyek } } });
  await db.akun.deleteMany({ where: { id: { in: idAkun } } });
  const pel = (await db.pelanggan.findMany({ where: { kode: { startsWith: K } }, select: { id: true } })).map((x) => x.id);
  await db.barisPesananPenjualan.deleteMany({ where: { pesanan: { pelangganId: { in: pel } } } });
  await db.rencanaTermin.deleteMany({ where: { OR: [{ pesanan: { pelangganId: { in: pel } } }, { penawaran: { pelangganId: { in: pel } } }] } });
  await db.pesananPenjualan.deleteMany({ where: { pelangganId: { in: pel } } });
  await db.barisPenawaranPenjualan.deleteMany({ where: { penawaran: { pelangganId: { in: pel } } } });
  await db.penawaranPenjualan.deleteMany({ where: { pelangganId: { in: pel } } });
  await db.pelanggan.deleteMany({ where: { id: { in: pel } } });
  const brg = (await db.barang.findMany({ where: { kode: { startsWith: K } }, select: { id: true } })).map((x) => x.id);
  await db.komponenPaketBarang.deleteMany({ where: { OR: [{ paketId: { in: brg } }, { komponenId: { in: brg } }] } });
  await db.riwayatHargaBarang.deleteMany({ where: { barangId: { in: brg } } });
  // pengajuan Harga Minimum dari Admin (src/lib/pengajuanPerubahan.ts) beserta log dan notifikasinya
  const aju = await db.pengajuanPerubahan.findMany({ where: { sasaran: { startsWith: K } }, select: { nomor: true } });
  await db.notifikasi.deleteMany({ where: { judul: { in: aju.map((a) => `Persetujuan diminta: Pengajuan ke Pemilik ${a.nomor}`) } } });
  await db.logAktivitas.deleteMany({ where: { nomor: { in: aju.map((a) => a.nomor) } } });
  await db.pengajuanPerubahan.deleteMany({ where: { sasaran: { startsWith: K } } });
  await db.barang.deleteMany({ where: { id: { in: brg } } });
}

async function biaya(akunId: string, kasId: string, jumlah: number, tanggal: string, ket: string) {
  return db.$transaction((tx) =>
    catatJurnal(tx, "JU", `${K} ${ket}`, "KAS_KELUAR", [
      { akunId, debit: D(jumlah), kredit: D(0), keterangan: ket },
      { akunId: kasId, debit: D(0), kredit: D(jumlah), keterangan: ket },
    ], { tanggal: new Date(`${tanggal}T12:00:00`), perusahaanId: "utama" }),
  );
}

async function denganPeran<T>(peran: string, fn: () => Promise<T>): Promise<T> {
  const lama = process.env.UJI_PERAN;
  process.env.UJI_PERAN = peran;
  try {
    return await fn();
  } finally {
    if (lama === undefined) delete process.env.UJI_PERAN;
    else process.env.UJI_PERAN = lama;
  }
}

const alokasi = (akunBebanId: string, proyekId: string, jumlah: number, tanggal: string, keterangan?: string) =>
  buatAlokasiBiayaProyek(formulir({ tanggal, akunBebanId, keterangan, baris: [{ proyekId, jumlah }] }));

async function main() {
  await bersihkan();
  aturPersetujuan(false);
  try {
    const kas = await db.akun.findFirstOrThrow({ where: { kode: "1-1100" } });
    const prA = await db.proyek.create({ data: { kode: `${K}-A`, nama: "Proyek Uji Tinjau A" } });
    const prB = await db.proyek.create({ data: { kode: `${K}-B`, nama: "Proyek Uji Tinjau B" } });

    console.log("=== 1. Alokasi bertanggal mundur ===");
    const b1 = await db.akun.create({ data: { kode: `${K}-B1`, nama: "Beban Uji Tinjau 1", jenis: "BEBAN" } });
    await biaya(b1.id, kas.id, 100_000, tgl("01-15"), "biaya Januari");
    await jalankan("alokasi 31 Mar 100 rb ke A", () => alokasi(b1.id, prA.id, 100_000, tgl("03-31")));
    await harusDitolak("alokasi 1 Feb 100 rb ke B (mundur, biaya sudah habis di 31 Mar)", () => alokasi(b1.id, prB.id, 100_000, tgl("02-01")), "melebihi biaya akun");
    await harusDitolak("alokasi 1 Feb 1 rupiah pun", () => alokasi(b1.id, prB.id, 1, tgl("02-01")), "melebihi biaya akun");
    pastikan(sama(await saldoBebanTanpaProyek(db, "utama", b1.id, new Date(`${tgl("02-01")}T12:00:00`)), 0), "saldo terendah per 1 Feb = 0 (bukan 100 rb seperti sebelum perbaikan)");
    await biaya(b1.id, kas.id, 40_000, tgl("04-10"), "biaya April");
    await harusDitolak("alokasi 1 Feb 40 rb walau ada biaya baru 10 Apr (saldo 31 Mar tetap 0)", () => alokasi(b1.id, prB.id, 40_000, tgl("02-01")), "melebihi biaya akun");
    await jalankan("alokasi 15 Apr 40 rb ke B (biaya April)", () => alokasi(b1.id, prB.id, 40_000, tgl("04-15")));
    const sisa1 = await periksaTanpaProyekNegatif(db, ["utama"]);
    pastikan(!sisa1.some((t) => t.akunId === b1.id), "akun B1 tidak pernah negatif sepanjang tahun");

    console.log("=== 1b. Cek ulang saat disetujui (dua draf, yang mundur disetujui terakhir) ===");
    const b1b = await db.akun.create({ data: { kode: `${K}-B1B`, nama: "Beban Uji Tinjau 1b", jenis: "BEBAN" } });
    await biaya(b1b.id, kas.id, 100_000, tgl("01-15"), "biaya Januari 1b");
    aturPersetujuan(true);
    await sebagai("owner", () => jalankan("draf 31 Mar 100 rb ke A", () => alokasi(b1b.id, prA.id, 100_000, tgl("03-31"), `${K} draf akhir`)));
    await sebagai("owner", () => jalankan("draf 1 Feb 100 rb ke B", () => alokasi(b1b.id, prB.id, 100_000, tgl("02-01"), `${K} draf mundur`)));
    const drafAkhir = await db.alokasiBiayaProyek.findFirstOrThrow({ where: { keterangan: `${K} draf akhir` } });
    const drafMundur = await db.alokasiBiayaProyek.findFirstOrThrow({ where: { keterangan: `${K} draf mundur` } });
    await sebagai("owner", () => jalankan("ajukan draf akhir", () => ajukanDokumen("alokasiBiaya", drafAkhir.id)));
    await sebagai("owner", () => jalankan("ajukan draf mundur", () => ajukanDokumen("alokasiBiaya", drafMundur.id)));
    await sebagai("admin", () => jalankan("setujui draf 31 Mar", () => setujuiDokumen("alokasiBiaya", drafAkhir.id)));
    await sebagai("admin", () => harusDitolak("setujui draf 1 Feb (mundur)", () => setujuiDokumen("alokasiBiaya", drafMundur.id), "melebihi biaya akun"));
    aturPersetujuan(false);

    console.log("=== 2. Jurnal biaya asal yang sudah dialokasikan ===");
    // jurnal umum dan kas keluar selalu bertanggal hari ini, jadi alokasinya juga hari ini
    const hariIni = new Date().toISOString().slice(0, 10);
    const b2 = await db.akun.create({ data: { kode: `${K}-B2`, nama: "Beban Uji Tinjau 2", jenis: "BEBAN" } });
    await jalankan("jurnal umum 50 rb tanpa proyek", () =>
      buatJurnalManual(formulir({ keterangan: `${K} asal JU`, baris: [{ akunId: b2.id, debit: 50_000, kredit: 0 }, { akunId: kas.id, debit: 0, kredit: 50_000 }] })),
    );
    const asalJu = await db.jurnal.findFirstOrThrow({ where: { keterangan: { contains: `${K} asal JU` } } });
    await jalankan("alokasi 50 rb ke A", () => alokasi(b2.id, prA.id, 50_000, hariIni));
    await harusDitolak("hapus jurnal umum asal", () => hapusDokumen("jurnal", asalJu.id), "sudah dialokasikan ke proyek");
    pastikan(!!(await db.jurnal.findUnique({ where: { id: asalJu.id } })), "jurnal asal tetap ada");

    // dokumen kas hanya ada saat alur persetujuan hidup (mode langsung hanya membuat jurnal KK)
    aturPersetujuan(true);
    await sebagai("owner", () => jalankan("kas keluar 30 rb ke B2 tanpa proyek (draf)", () =>
      buatKasKeluar(formulir({ akunKasId: kas.id, akunLawanId: b2.id, jumlah: 30_000, keterangan: `${K} asal KK` })),
    ));
    const drafKk = await db.dokumenKas.findFirstOrThrow({ where: { keterangan: { contains: `${K} asal KK` } } });
    await sebagai("owner", () => jalankan("ajukan kas keluar", () => ajukanDokumen("dokumenKas", drafKk.id)));
    await sebagai("admin", () => jalankan("setujui kas keluar", () => setujuiDokumen("dokumenKas", drafKk.id)));
    aturPersetujuan(false);
    const dokKk = await db.dokumenKas.findUniqueOrThrow({ where: { id: drafKk.id } });
    pastikan(!!dokKk.jurnalId, "dokumen kas disetujui dan berjurnal");
    await jalankan("alokasi 30 rb ke B", () => alokasi(b2.id, prB.id, 30_000, hariIni));
    await harusDitolak("hapus dokumen kas asal", () => hapusDokumen("dokumenKas", dokKk.id), "sudah dialokasikan ke proyek");
    if (dokKk.jurnalId) await harusDitolak("hapus jurnal KK asal lewat menu jurnal", () => hapusDokumen("jurnal", dokKk.jurnalId!), "sudah dialokasikan ke proyek");
    pastikan(!!(await db.dokumenKas.findUnique({ where: { id: dokKk.id } })), "dokumen kas asal tetap ada");

    await jalankan("jurnal umum 20 rb tambahan tanpa proyek", () =>
      buatJurnalManual(formulir({ keterangan: `${K} tambahan`, baris: [{ akunId: b2.id, debit: 20_000, kredit: 0 }, { akunId: kas.id, debit: 0, kredit: 20_000 }] })),
    );
    const tambahan = await db.jurnal.findFirstOrThrow({ where: { keterangan: { contains: `${K} tambahan` } } });
    await jalankan("hapus jurnal tambahan yang belum dialokasikan tetap boleh", () => hapusDokumen("jurnal", tambahan.id));

    const b3 = await db.akun.create({ data: { kode: `${K}-B3`, nama: "Beban Uji Tinjau 3", jenis: "BEBAN" } });
    await jalankan("jurnal umum akun tanpa alokasi", () =>
      buatJurnalManual(formulir({ keterangan: `${K} bebas`, baris: [{ akunId: b3.id, debit: 10_000, kredit: 0 }, { akunId: kas.id, debit: 0, kredit: 10_000 }] })),
    );
    const bebas = await db.jurnal.findFirstOrThrow({ where: { keterangan: { contains: `${K} bebas` } } });
    await jalankan("hapus jurnal akun yang tidak pernah dialokasikan tetap boleh", () => hapusDokumen("jurnal", bebas.id));

    console.log("=== 2b. Kartu Integritas: beban tanpa proyek negatif ===");
    pastikan(!(await periksaTanpaProyekNegatif(db, ["utama"])).some((t) => t.akunId === b2.id), "sebelum kerusakan: B2 tidak muncul");
    // tiru data lama yang rusak: kredit beban tanpa proyek langsung lewat catatJurnal (bukan jalur aksi)
    await biaya(kas.id, b2.id, 60_000, hariIni, "kredit beban mentah");
    const temuan = await periksaTanpaProyekNegatif(db, ["utama"]);
    const t2 = temuan.find((t) => t.akunId === b2.id);
    pastikan(!!t2 && sama(t2.saldo, -60_000) && t2.tahun === TH, "kartu Integritas menangkap B2 tanpa proyek -60 rb");

    console.log("=== 3. Barang titipan atau nonaktif lewat permintaan langsung ===");
    const pelanggan = await db.pelanggan.create({ data: { kode: `${K}-PLG`, nama: "Klien Uji Tinjau" } });
    const jasa = (kode: string, nama: string, extra: { aktif?: boolean; titipanKlien?: boolean } = {}) =>
      db.barang.create({ data: { kode: `${K}-${kode}`, nama: `${K} ${nama}`, satuan: "Paket", jenis: "JASA", hargaJual: 100_000, ...extra } });
    const biasa = await jasa("BIASA", "Jasa Biasa");
    const titipan = await jasa("TTP", "Hadiah Titipan", { titipanKlien: true, aktif: false });
    const titipanAktif = await jasa("TTPA", "Voucher Titipan", { titipanKlien: true });
    const mati = await jasa("MATI", "Jasa Nonaktif", { aktif: false });
    const isian = (barang: { id: string }[]) => formulir({ pelangganId: pelanggan.id, baris: barang.map((b) => ({ barangId: b.id, jumlah: 1, harga: 100_000 })) });
    await harusDitolak("penawaran baru berisi barang titipan", () => buatPenawaran(isian([biasa, titipan])), "titipan klien");
    await harusDitolak("penawaran baru berisi barang titipan yang (keliru) aktif", () => buatPenawaran(isian([titipanAktif])), "titipan klien");
    await harusDitolak("penawaran baru berisi barang nonaktif", () => buatPenawaran(isian([mati])), "sudah nonaktif");
    await harusDitolak("pesanan baru berisi barang titipan", () => buatPesanan(isian([titipan])), "titipan klien");
    await harusDitolak("pesanan baru berisi barang nonaktif", () => buatPesanan(isian([biasa, mati])), "sudah nonaktif");
    pastikan((await db.penawaranPenjualan.count({ where: { pelangganId: pelanggan.id } })) === 0, "tidak ada penawaran yang tersimpan");

    const lamaAktif = await jasa("LAMA", "Jasa Lama");
    await jalankan("penawaran berisi Jasa Lama yang masih aktif", () => buatPenawaran(isian([lamaAktif])));
    const pnw = await db.penawaranPenjualan.findFirstOrThrow({ where: { pelangganId: pelanggan.id } });
    await db.barang.update({ where: { id: lamaAktif.id }, data: { aktif: false } });
    await jalankan("ubah penawaran: baris lama berbarang yang kini nonaktif tetap boleh", () => ubahPenawaran(pnw.id, isian([lamaAktif, biasa])));
    pastikan((await db.barisPenawaranPenjualan.count({ where: { penawaranId: pnw.id } })) === 2, "penawaran kini dua baris (lama + biasa)");
    await harusDitolak("ubah penawaran: menambah barang nonaktif lain", () => ubahPenawaran(pnw.id, isian([lamaAktif, mati])), "sudah nonaktif");
    await harusDitolak("ubah penawaran: menambah barang titipan", () => ubahPenawaran(pnw.id, isian([lamaAktif, titipan])), "titipan klien");

    console.log("=== 4. Paket aktif dan komponen titipan atau nonaktif ===");
    const paket = await jasa("PKT", "Paket Uji");
    const k1 = await jasa("K1", "Komponen Satu");
    const k2 = await jasa("K2", "Komponen Dua");
    const formItem = (b: { nama: string }, extra: Record<string, string | object> = {}) => formulir({ nama: b.nama, satuan: "Paket", hargaJual: 100_000, ...extra });
    const formPaket = (komp: { id: string }[]) => formItem(paket, { komponen: komp.map((k) => ({ komponenId: k.id, jumlah: 1 })) });
    const jumlahKomp = () => db.komponenPaketBarang.count({ where: { paketId: paket.id } });
    await harusDitolak("paket aktif diisi komponen titipan", () => simpanItemKatalog(paket.id, formPaket([k1, titipan])), "adalah titipan klien");
    await harusDitolak("paket aktif diisi komponen nonaktif", () => simpanItemKatalog(paket.id, formPaket([k1, mati])), "sudah nonaktif");
    pastikan((await jumlahKomp()) === 0, "komponen paket tidak tersimpan sesudah ditolak");
    await jalankan("paket aktif diisi dua komponen aktif", () => simpanItemKatalog(paket.id, formPaket([k1, k2])));
    pastikan((await jumlahKomp()) === 2, "paket kini dua komponen");
    await harusDitolak("tandai titipan item yang jadi komponen paket aktif", () => simpanItemKatalog(k1.id, formItem(k1, { titipanKlien: "on" })), "masih menjadi komponen paket aktif");
    await harusDitolak("nonaktifkan item yang jadi komponen paket aktif", () => aturAktifItemKatalog(k1.id, false), "masih menjadi komponen paket aktif");
    pastikan((await db.barang.findUniqueOrThrow({ where: { id: k1.id } })).aktif && !(await db.barang.findUniqueOrThrow({ where: { id: k1.id } })).titipanKlien, "komponen satu tetap aktif dan bukan titipan");
    await jalankan("ubah item komponen tanpa menandai titipan tetap boleh", () => simpanItemKatalog(k1.id, formItem(k1, { deskripsi: "ubah biasa" })));
    await jalankan("nonaktifkan paketnya", () => aturAktifItemKatalog(paket.id, false));
    await jalankan("sesudah paket nonaktif, komponen dua boleh dinonaktifkan", () => aturAktifItemKatalog(k2.id, false));
    await jalankan("paket nonaktif boleh memuat komponen titipan", () => simpanItemKatalog(paket.id, formPaket([k1, k2, titipan])));
    await harusDitolak("aktifkan paket berkomponen titipan atau nonaktif", () => aturAktifItemKatalog(paket.id, true), "tidak bisa menjadi komponen paket aktif");
    await jalankan("keluarkan titipan dan komponen nonaktif dari paket nonaktif", () => simpanItemKatalog(paket.id, formPaket([k1])));
    await jalankan("aktifkan paket berkomponen bersih", () => aturAktifItemKatalog(paket.id, true));
    pastikan((await db.barang.findUniqueOrThrow({ where: { id: paket.id } })).aktif, "paket aktif lagi");

    console.log("=== 5. Harga Barang lewat data induk wajib katalog.kelola ===");
    const gdg = await db.barang.create({ data: { kode: `${K}-GDG`, nama: `${K} Kabel Roll`, satuan: "pcs", jenis: "BARANG", hargaJual: 100_000, hargaMinimum: 80_000, perusahaanId: "utama" } });
    // isian formulir ubah lengkap (bidang kosong = dihapus), harga hanya ikut bila disebut
    const isiBarang = (ubah: Record<string, string | number>) =>
      formulir({ kode: gdg.kode, nama: gdg.nama, jenis: "BARANG", perusahaanId: "utama", satuan: "pcs", warna: "", hargaBeli: 0, stokMinimum: 0, ...ubah });
    // Gudang tidak menerima harga sama sekali (tahap 1 butir 1): formulirnya tanpa isian harga, dan harga apa pun yang
    // terkirim ditolak, termasuk nilai yang sama dengan nilai lama (kalau diterima, Gudang bisa menebak harga lewat galat)
    const isiBarangGudang = (ubah: Record<string, string | number>) =>
      formulir({ kode: gdg.kode, nama: gdg.nama, jenis: "BARANG", perusahaanId: "utama", satuan: "pcs", warna: "", stokMinimum: 0, ...ubah });
    const DITOLAK_GUDANG = "tidak mengisi harga";
    const bacaGdg = () => db.barang.findUniqueOrThrow({ where: { id: gdg.id } });
    await denganPeran("GUDANG", () => harusDitolak("Gudang mengubah harga jual", () => ubahDataInduk("barang", gdg.id, isiBarang({ hargaJual: 150_000, hargaMinimum: 80_000 })), DITOLAK_GUDANG));
    await denganPeran("GUDANG", () => harusDitolak("Gudang mengubah harga minimum", () => ubahDataInduk("barang", gdg.id, isiBarang({ hargaJual: 100_000, hargaMinimum: 50_000 })), DITOLAK_GUDANG));
    await denganPeran("GUDANG", () => harusDitolak("Gudang mengosongkan harga jual (jadi 0)", () => ubahDataInduk("barang", gdg.id, isiBarang({ hargaJual: "", hargaMinimum: 80_000 })), DITOLAK_GUDANG));
    let g = await bacaGdg();
    pastikan(sama(g.hargaJual, 100_000) && sama(g.hargaMinimum, 80_000), "harga tetap 100 rb dan minimum 80 rb");
    // Gudang hanya menambah barang (tahap 1 butir 2): mengubah tanpa isian harga pun ditolak
    await denganPeran("GUDANG", () => harusDitolak("Gudang mengubah warna tanpa isian harga (formulir tanpa harga)", () => ubahDataInduk("barang", gdg.id, isiBarangGudang({ warna: "Hitam", stokMinimum: 5 })), "hanya bisa menambah barang"));
    g = await bacaGdg();
    pastikan(g.warna === null && sama(g.stokMinimum, 0) && sama(g.hargaJual, 100_000) && sama(g.hargaMinimum, 80_000), "warna, stok minimum, dan harga tidak berubah");
    await denganPeran("GUDANG", () => harusDitolak("Gudang mengirim harga yang sama sambil mengubah satuan", () => ubahDataInduk("barang", gdg.id, isiBarang({ satuan: "roll", warna: "Hitam", stokMinimum: 5, hargaJual: "100000.00", hargaMinimum: 80_000 })), DITOLAK_GUDANG));
    pastikan((await bacaGdg()).satuan === "pcs", "harga yang sama pun ditolak, satuan belum berubah");
    await denganPeran("GUDANG", () => harusDitolak("Gudang mengubah satuan tanpa isian harga", () => ubahDataInduk("barang", gdg.id, isiBarangGudang({ satuan: "roll", warna: "Hitam", stokMinimum: 5 })), "hanya bisa menambah barang"));
    g = await bacaGdg();
    pastikan(g.satuan === "pcs" && sama(g.hargaJual, 100_000), "satuan dan harga tetap");
    await denganPeran("GUDANG", () => harusDitolak("Gudang menambah barang berharga jual", () => buatDataInduk("barang", formulir({ kode: `${K}-GDG2`, nama: `${K} Lakban`, jenis: "BARANG", perusahaanId: "utama", satuan: "pcs", hargaJual: 5_000 })), DITOLAK_GUDANG));
    await denganPeran("GUDANG", () => jalankan("Gudang menambah barang tanpa harga", () => buatDataInduk("barang", formulir({ kode: `${K}-GDG3`, nama: `${K} Lakban`, jenis: "BARANG", perusahaanId: "utama", satuan: "pcs" }))));
    const g3 = await db.barang.findUnique({ where: { kode: `${K}-GDG3` } });
    pastikan(!!g3 && sama(g3.hargaJual, 0) && !(await db.barang.findUnique({ where: { kode: `${K}-GDG2` } })), "barang tanpa harga tersimpan berharga 0, barang berharga tidak tersimpan");
    await denganPeran("ADMIN", () => jalankan("Admin (katalog.kelola) mengubah harga", () => ubahDataInduk("barang", gdg.id, isiBarang({ satuan: "roll", hargaJual: 125_000, hargaMinimum: 90_000 }))));
    g = await bacaGdg();
    // Harga Minimum dari selain Pemilik menjadi pengajuan (keputusan pemilik sesudah panduan Admin); harga jual langsung
    const ajuGdg = await db.pengajuanPerubahan.findFirst({ where: { barangId: gdg.id, statusPersetujuan: "MENUNGGU" } });
    pastikan(sama(g.hargaJual, 125_000) && sama(g.hargaMinimum, 80_000) && !!ajuGdg && sama(ajuGdg.nilaiBaru!, 90_000), "Admin mengubah harga jual langsung, Harga Minimum 90 rb menjadi pengajuan ke Pemilik");

    console.log("=== 6. Jurnal berproyek X ditandai proyek Y ===");
    const b6 = await db.akun.create({ data: { kode: `${K}-B6`, nama: "Beban Uji Tinjau 6", jenis: "BEBAN" } });
    const jurnalUji = (ket: string, baris: { proyekId?: string | null }[], proyekId?: string) =>
      db.$transaction((tx) =>
        catatJurnal(tx, "JU", `${K} ${ket}`, "KAS_KELUAR", [
          { akunId: b6.id, debit: D(10_000), kredit: D(0), keterangan: ket, ...baris[0] },
          { akunId: kas.id, debit: D(0), kredit: D(10_000), keterangan: ket, ...baris[1] },
        ], { tanggal: new Date(`${tgl("05-10")}T12:00:00`), perusahaanId: "utama", proyekId }),
      );
    const prosesBaris = async (id: string) => {
      const j = await db.jurnal.findUniqueOrThrow({ where: { id }, select: { proyekId: true, baris: { select: { proyekId: true }, orderBy: { debit: "desc" } } } });
      return { kepala: j.proyekId, baris: j.baris.map((b) => b.proyekId) };
    };
    const j6a = (await jurnalUji("seragam A", [{}, {}], prA.id))!;
    await db.$transaction((tx) => tandaiProyek(tx, j6a, prB.id));
    let h = await prosesBaris(j6a.id);
    pastikan(h.kepala === prA.id && h.baris.every((x) => x === prA.id), "kepala A dan semua baris A tetap A sesudah ditandai B");
    const j6b = (await jurnalUji("A dan kosong", [{ proyekId: prA.id }, { proyekId: null }]))!;
    // tiru data lama: kepala A padahal satu baris kosong
    await db.$executeRaw`UPDATE "Jurnal" SET "proyekId" = ${prA.id} WHERE "id" = ${j6b.id}`;
    await db.$executeRaw`UPDATE "BarisJurnal" SET "proyekId" = NULL WHERE "jurnalId" = ${j6b.id} AND "kredit" > 0`;
    await db.$transaction((tx) => tandaiProyek(tx, j6b, prB.id));
    h = await prosesBaris(j6b.id);
    pastikan(h.kepala === null && h.baris[0] === prA.id && h.baris[1] === prB.id, "baris A tetap A, baris kosong menjadi B, kepala kosong (campuran)");
    await db.jurnal.update({ where: { id: j6a.id }, data: { proyekId: null } });
    h = await prosesBaris(j6a.id);
    pastikan(h.kepala === null && h.baris.every((x) => x === prA.id), "trigger: kepala dikosongkan langsung tidak mengosongkan baris");
  } finally {
    aturPersetujuan(false);
    await bersihkan();
  }
  console.log("=== DONE, semua uji tinjauan akhir lulus ===");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
