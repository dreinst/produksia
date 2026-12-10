import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { hashKataSandi } from "../src/lib/kataSandi";
import { D } from "../src/lib/uang";
import { hitungHak, HAK_TERTINGGI_SAJA } from "../src/lib/hakAkses";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { kunciNotifikasiHargaNol, muatPilihanKatalogBiaya, sinkronTandaHargaNol } from "../src/lib/katalogBiaya";
import { KATEGORI_BAWAAN } from "../src/lib/kategoriAnggaran";
import { ringkasanPengajuan } from "../src/lib/pengajuanPerubahan";
import { susunRencanaImpor, terapkanRencanaImpor } from "../src/lib/imporKatalogBiaya";
import { hapusItemBiaya, tambahItemBiaya, ubahHargaItemBiaya, ubahItemBiaya, verifikasiItemBiaya } from "../src/lib/aksi/katalogBiaya";
import { tambahBarisAnggaran, ubahBarisAnggaran } from "../src/lib/aksi/anggaranProyek";
import { hapusKategoriAnggaran } from "../src/lib/aksi/kategoriAnggaran";
import { setujuiDokumen, tolakDokumen } from "../src/lib/aksi/persetujuan";
import { harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";

/*
 * Katalog Biaya (src/lib/katalogBiaya.ts) dan pemakaiannya di Baris Anggaran proyek:
 *  1. Hak: Admin bawaan memegang katalog-biaya.kelola tanpa menyetujui; Kasir tanpa keduanya.
 *  2. Item banyak kategori: Pemilik menambah item di dua kategori, langsung terverifikasi dan tercatat di riwayat.
 *  3. Item baru dari Admin menunggu verifikasi, tidak muncul di pilihan, dan tidak bisa dipakai di baris anggaran.
 *  4. Admin tidak bisa mengubah harga langsung (pengajuan dengan nilai lama dan baru), verifikasi, atau hapus.
 *  5. Satu pengajuan terbuka per item, berurutan dan serentak.
 *  6. Admin tidak bisa menyetujui; Pemilik menyetujui dan harga berlaku dengan riwayat berjejak pengajuan.
 *  7. Persetujuan ditolak bila harga sudah berubah; Tolak wajib alasan.
 *  8. Item baru disetujui (terverifikasi) dan ditolak (DITOLAK).
 *  9. Harga paten di baris: rencana = jumlah × harga katalog, isian rencana dari formulir diabaikan, salinan tidak ikut
 *     berubah saat harga katalog berubah, CHECK di basis data menolak rencana yang tidak cocok.
 * 10. Hapus item yang dipakai dan kategori yang dipakai item ditolak; nonaktif menyembunyikan dari pilihan.
 * 11. Impor idempoten: dijalankan dua kali tidak menggandakan, perluDicek menunggu, kategori baru hanya dengan opsi.
 * 12. Admin mengajukan nama, satuan, dan status aktif: satu pengajuan per jenis, nilai lama dan baru, formulir usang
 *     ditolak, Pemilik menyetujui dan menolak, persetujuan ditolak bila nilai sudah berubah, satuan menunggu harga.
 * 13. Harga 0: boleh, memicu notifikasi berkunci ke Pemilik/Superadmin (tambah, impor, pengajuan, ubah langsung),
 *     judul ikut nama, dan notifikasi hilang saat harga di atas 0, item ditolak, atau item dihapus.
 * 14. Peta kategori impor: nama usulan dipetakan ke kategori yang ada, yang belum terpetakan dilaporkan dan hanya
 *     dibuat dengan buatKategori; peta bawaan hanya menuju kategori bawaan.
 * Data uji berawalan UJKB dan dihapus di awal dan akhir.
 */

const K = "UJKB";
const ADMIN = "uji-kb-admin";
const ADMIN2 = "uji-kb-admin2";
const PEMILIK = "uji-kb-pemilik";
const KASIR = "uji-kb-kasir";
const sama = (a: unknown, b: number) => D(a as number).equals(D(b));

/** FormData dengan kategoriId berulang (kotak centang). */
function isian(data: Record<string, string | number | undefined>, kategoriIds: string[] = []): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) if (v !== undefined) fd.set(k, String(v));
  for (const id of kategoriIds) fd.append("kategoriId", id);
  return fd;
}

const MULAI = new Date();

async function bersihkan() {
  const item = (await db.itemBiaya.findMany({ where: { nama: { startsWith: K } }, select: { id: true } })).map((i) => i.id);
  const aju = await db.pengajuanPerubahan.findMany({ where: { OR: [{ sasaran: { startsWith: K } }, { itemBiayaId: { in: item } }] }, select: { id: true, nomor: true } });
  const nomor = aju.map((a) => a.nomor);
  await db.notifikasi.deleteMany({ where: { OR: [...nomor.map((n) => ({ judul: { contains: n } })), { kunci: { in: item.map(kunciNotifikasiHargaNol) } }] } });
  await db.logAktivitas.deleteMany({
    where: { OR: [{ nomor: { in: nomor } }, { nomor: { startsWith: K } }, { keterangan: { contains: K } }, { nomor: "Impor Katalog Biaya", waktu: { gte: MULAI } }] },
  });
  await db.barisAnggaranProyek.deleteMany({ where: { OR: [{ itemBiayaId: { in: item } }, { deskripsi: { startsWith: K } }] } });
  await db.riwayatHargaItemBiaya.deleteMany({ where: { itemBiayaId: { in: item } } });
  await db.pengajuanPerubahan.deleteMany({ where: { id: { in: aju.map((a) => a.id) } } });
  await db.itemBiaya.deleteMany({ where: { id: { in: item } } });
  await db.kategoriAnggaran.deleteMany({ where: { nama: { startsWith: K } } });
}

async function main() {
  console.log("=== 1. Hak ===");
  pastikan(hitungHak("ADMIN").includes("katalog-biaya.kelola") && !hitungHak("ADMIN").includes("perubahan-owner.setujui"), "Admin bawaan mengelola katalog tanpa hak menyetujui");
  pastikan(!hitungHak("KASIR").includes("katalog-biaya.kelola") && !hitungHak("KASIR").includes("anggaran-proyek.lihat"), "Kasir tidak mengelola maupun melihat katalog");
  pastikan(HAK_TERTINGGI_SAJA.includes("perubahan-owner.setujui") && hitungHak("PEMILIK").includes("katalog-biaya.kelola"), "Pemilik mengelola dan menyetujui");

  await bersihkan();
  for (const [nama, peran] of [[ADMIN, "ADMIN"], [ADMIN2, "ADMIN"], [PEMILIK, "PEMILIK"], [KASIR, "KASIR"]] as const) {
    await db.pengguna.upsert({
      where: { namaPengguna: nama },
      create: { namaPengguna: nama, nama: `${peran} Uji Katalog`, peran, kataSandiHash: await hashKataSandi(`${nama}-123`) },
      update: { peran, aktif: true },
    });
  }
  const katA = await db.kategoriAnggaran.create({ data: { nama: `${K} Sound`, namaKunci: `${K.toLowerCase()} sound` } });
  const katB = await db.kategoriAnggaran.create({ data: { nama: `${K} Produksi`, namaKunci: `${K.toLowerCase()} produksi` } });
  const katC = await db.kategoriAnggaran.create({ data: { nama: `${K} Konsumsi`, namaKunci: `${K.toLowerCase()} konsumsi` } });
  const proyek = await db.proyek.findFirstOrThrow({ where: { perusahaanId: "utama" }, select: { id: true, kode: true } });
  const cariItem = (nama: string) => db.itemBiaya.findUniqueOrThrow({ where: { namaKunci: nama.toLowerCase() }, include: { kategori: true } });

  console.log("=== 2. Item banyak kategori dari Pemilik ===");
  await sebagai(KASIR, () => harusDitolak("Kasir menambah item", () => tambahItemBiaya(isian({ nama: `${K} Kasir`, satuan: "pcs", harga: 1 }, [katA.id])), "tidak punya hak"));
  await sebagai(PEMILIK, () => harusDitolak("Item tanpa kategori", () => tambahItemBiaya(isian({ nama: `${K} Tanpa`, satuan: "pcs", harga: 1 })), "minimal satu kategori"));
  await sebagai(PEMILIK, () => jalankan("Pemilik menambah Sound 5000W di dua kategori", () => tambahItemBiaya(isian({ nama: `  ${K}   Sound 5000W `, satuan: "Paket", harga: 3_500_000 }, [katA.id, katB.id]))));
  let a = await cariItem(`${K} Sound 5000W`);
  pastikan(a.nama === `${K} Sound 5000W` && a.satuan === "paket" && a.status === "TERVERIFIKASI" && sama(a.harga, 3_500_000), "nama dirapikan, satuan huruf kecil, langsung terverifikasi");
  pastikan(a.kategori.length === 2, "satu item tertaut ke dua kategori");
  pastikan((await db.riwayatHargaItemBiaya.count({ where: { itemBiayaId: a.id, hargaLama: null } })) === 1, "harga pertama tercatat di riwayat");
  await sebagai(ADMIN, () => harusDitolak("Nama item ganda (beda huruf besar)", () => tambahItemBiaya(isian({ nama: `${K} sound 5000w`, satuan: "paket", harga: 1 }, [katA.id])), "sudah ada"));
  const pilihan = await muatPilihanKatalogBiaya(db);
  const opsiA = pilihan.item.find((i) => i.id === a.id);
  pastikan(opsiA && opsiA.kategoriIds.includes(katA.id) && opsiA.kategoriIds.includes(katB.id) && opsiA.harga === "3500000.00", "pilihan memuat item di kedua kategori dengan harga teks");

  console.log("=== 3. Item baru dari Admin menunggu verifikasi ===");
  await sebagai(ADMIN, () => jalankan("Admin menambah Genset", () => tambahItemBiaya(isian({ nama: `${K} Genset 20 kVA`, satuan: "hari", harga: 1_200_000 }, [katB.id]))));
  const genset = await cariItem(`${K} Genset 20 kVA`);
  const ajuGenset = await db.pengajuanPerubahan.findFirstOrThrow({ where: { itemBiayaId: genset.id, statusPersetujuan: "MENUNGGU" } });
  pastikan(genset.status === "MENUNGGU" && ajuGenset.jenis === "ITEM_BIAYA_BARU" && sama(ajuGenset.nilaiBaru, 1_200_000) && ajuGenset.nilaiLama === null, "item Admin MENUNGGU dengan pengajuan item baru");
  pastikan(!(await muatPilihanKatalogBiaya(db)).item.some((i) => i.id === genset.id), "item menunggu tidak muncul di pilihan");
  pastikan((await db.logAktivitas.count({ where: { nomor: ajuGenset.nomor, aksi: "AJUKAN" } })) === 1, "pengajuan item baru tercatat di log");
  await sebagai(ADMIN, () =>
    harusDitolak("Baris anggaran memakai item yang menunggu", () => tambahBarisAnggaran(proyek.id, isian({ kategoriId: katB.id, itemBiayaId: genset.id, jumlah: 1 })), "belum terverifikasi"),
  );
  await sebagai(ADMIN, () => harusDitolak("Admin mengajukan harga item yang belum terverifikasi", () => ubahHargaItemBiaya(genset.id, isian({ harga: 1 })), "belum terverifikasi"));

  console.log("=== 4. Admin tidak bisa mengubah langsung ===");
  await sebagai(ADMIN, () => jalankan("Admin mengajukan harga Sound 4 jt", () => ubahHargaItemBiaya(a.id, isian({ harga: 4_000_000, hargaDilihat: "3500000.00", catatan: "naik di kwitansi November" }))));
  a = await cariItem(a.nama);
  const aju1 = await db.pengajuanPerubahan.findFirstOrThrow({ where: { itemBiayaId: a.id, statusPersetujuan: "MENUNGGU" } });
  pastikan(sama(a.harga, 3_500_000), "harga tetap 3,5 jt sesudah Admin mengubah");
  pastikan(aju1.jenis === "HARGA_ITEM_BIAYA" && sama(aju1.nilaiLama, 3_500_000) && sama(aju1.nilaiBaru, 4_000_000) && aju1.diajukanOlehId !== null, "pengajuan menyimpan nilai lama dan baru");
  await sebagai(ADMIN, () =>
    harusDitolak("Admin mengajukan satuan selagi pengajuan harga menunggu", () => ubahItemBiaya(a.id, isian({ nama: a.nama, satuan: "unit", aktif: "on", catatan: "" }, [katA.id, katB.id])), "pengajuan harga"),
  );
  await sebagai(ADMIN, () =>
    jalankan("Admin mengubah kategori dan catatan langsung", () => ubahItemBiaya(a.id, isian({ nama: a.nama, satuan: "paket", aktif: "on", catatan: "catatan admin" }, [katA.id, katB.id, katC.id]))),
  );
  a = await cariItem(a.nama);
  pastikan(a.nama === `${K} Sound 5000W` && a.satuan === "paket" && a.aktif && a.catatan === "catatan admin" && a.kategori.length === 3, "kategori dan catatan dari Admin langsung berlaku");
  pastikan((await db.pengajuanPerubahan.count({ where: { itemBiayaId: a.id, statusPersetujuan: "MENUNGGU" } })) === 1, "tanpa perubahan nama, satuan, atau status tidak ada pengajuan baru");
  await sebagai(ADMIN, () => harusDitolak("Admin memverifikasi", () => verifikasiItemBiaya(genset.id), "hanya bisa dilakukan Pemilik"));
  await sebagai(ADMIN, () => harusDitolak("Admin menghapus item", () => hapusItemBiaya(genset.id), "hanya bisa dilakukan Pemilik"));

  console.log("=== 5. Satu pengajuan terbuka per item ===");
  await sebagai(ADMIN2, () => harusDitolak("Admin lain mengajukan harga item yang sama", () => ubahHargaItemBiaya(a.id, isian({ harga: 3_800_000 })), "masih punya pengajuan"));
  await sebagai(PEMILIK, () => jalankan("Pemilik menambah Lighting", () => tambahItemBiaya(isian({ nama: `${K} Lighting`, satuan: "paket", harga: 2_000_000 }, [katA.id]))));
  const lighting = await cariItem(`${K} Lighting`);
  const serentak = await Promise.allSettled([
    sebagai(ADMIN, () => ubahHargaItemBiaya(lighting.id, isian({ harga: 2_100_000 }))),
    sebagai(ADMIN2, () => ubahHargaItemBiaya(lighting.id, isian({ harga: 2_200_000 }))),
    sebagai(ADMIN, () => ubahHargaItemBiaya(lighting.id, isian({ harga: 2_300_000 }))),
  ]);
  const gagal = serentak.flatMap((h) => (h.status === "rejected" ? [String((h.reason as Error)?.message ?? h.reason)] : []));
  const gagalNyata = gagal.filter((g) => !g.includes("static generation store missing"));
  pastikan(
    (await db.pengajuanPerubahan.count({ where: { itemBiayaId: lighting.id, statusPersetujuan: "MENUNGGU" } })) === 1 && gagalNyata.length === 2 && gagalNyata.every((g) => g.includes("masih punya pengajuan")),
    `tiga pengajuan serentak, satu tersimpan (${gagalNyata.join(" | ")})`,
  );
  await sebagai(ADMIN, () => harusDitolak("Pengajuan dari potret usang (harga dilihat berbeda)", () => ubahHargaItemBiaya(genset.id, isian({ harga: 1, hargaDilihat: "5" })), "belum terverifikasi"));

  console.log("=== 6. Persetujuan harga ===");
  await sebagai(ADMIN2, () => harusDitolak("Admin menyetujui", () => setujuiDokumen("pengajuanPerubahan", aju1.id), "tidak punya hak"));
  await sebagai(KASIR, () => harusDitolak("Kasir menyetujui", () => setujuiDokumen("pengajuanPerubahan", aju1.id), "tidak punya hak"));
  await sebagai(PEMILIK, () => jalankan("Pemilik menyetujui harga 4 jt", () => setujuiDokumen("pengajuanPerubahan", aju1.id)));
  a = await cariItem(a.nama);
  const r1 = await db.riwayatHargaItemBiaya.findFirstOrThrow({ where: { itemBiayaId: a.id, pengajuanId: aju1.id } });
  pastikan(sama(a.harga, 4_000_000) && sama(r1.hargaLama, 3_500_000) && sama(r1.hargaBaru, 4_000_000) && r1.penggunaNama === "PEMILIK Uji Katalog", "harga berlaku, riwayat mencatat lama, baru, penyetuju, dan pengajuan");
  pastikan((await db.logAktivitas.count({ where: { nomor: aju1.nomor, aksi: "SETUJUI" } })) === 1, "persetujuan tercatat di log");
  await sebagai(PEMILIK, () => harusDitolak("Pemilik menyetujui dua kali", () => setujuiDokumen("pengajuanPerubahan", aju1.id), "sudah"));

  console.log("=== 7. Harga berubah sejak diajukan, tolak wajib alasan ===");
  const ajuL = await db.pengajuanPerubahan.findFirstOrThrow({ where: { itemBiayaId: lighting.id, statusPersetujuan: "MENUNGGU" } });
  await sebagai(PEMILIK, () => harusDitolak("Pemilik mengubah harga dengan potret usang", () => ubahHargaItemBiaya(lighting.id, isian({ harga: 2_500_000, hargaDilihat: "1999999" })), "sudah berubah"));
  await sebagai(PEMILIK, () => jalankan("Pemilik mengubah harga Lighting langsung ke 2,5 jt", () => ubahHargaItemBiaya(lighting.id, isian({ harga: 2_500_000, hargaDilihat: "2000000", catatan: "harga vendor baru" }))));
  pastikan(sama((await cariItem(lighting.nama)).harga, 2_500_000), "perubahan langsung Pemilik berlaku");
  pastikan((await db.logAktivitas.count({ where: { jenis: "Katalog Biaya", nomor: lighting.nama, aksi: "UBAH" } })) === 1, "perubahan langsung tercatat di log");
  await sebagai(PEMILIK, () => harusDitolak("Pemilik menyetujui pengajuan yang harganya sudah berubah", () => setujuiDokumen("pengajuanPerubahan", ajuL.id), "sudah berubah sejak diajukan"));
  pastikan(sama((await cariItem(lighting.nama)).harga, 2_500_000), "harga tidak tertimpa potret usang");
  await sebagai(PEMILIK, () => harusDitolak("Pemilik menolak tanpa alasan", () => tolakDokumen("pengajuanPerubahan", ajuL.id, "  "), "lasan"));
  await sebagai(PEMILIK, () => jalankan("Pemilik menolak dengan alasan", () => tolakDokumen("pengajuanPerubahan", ajuL.id, "Harga sudah diatur langsung")));
  const ajuLs = await db.pengajuanPerubahan.findUniqueOrThrow({ where: { id: ajuL.id } });
  pastikan(ajuLs.statusPersetujuan === "DITOLAK" && ajuLs.catatanPenolakan === "Harga sudah diatur langsung", "pengajuan ditolak dengan alasan");
  await sebagai(PEMILIK, () => harusDitolak("Pemilik mengajukan harga sama", () => ubahHargaItemBiaya(lighting.id, isian({ harga: 2_500_000 })), "sama dengan harga sekarang"));

  console.log("=== 8. Item baru disetujui dan ditolak ===");
  await sebagai(ADMIN, () => harusDitolak("Admin menyetujui item barunya sendiri", () => setujuiDokumen("pengajuanPerubahan", ajuGenset.id), "tidak punya hak"));
  await sebagai(PEMILIK, () => harusDitolak("Pemilik memverifikasi langsung item yang punya pengajuan", () => verifikasiItemBiaya(genset.id), "halaman Persetujuan"));
  await sebagai(PEMILIK, () => jalankan("Pemilik menyetujui Genset", () => setujuiDokumen("pengajuanPerubahan", ajuGenset.id)));
  const gensetS = await cariItem(genset.nama);
  pastikan(gensetS.status === "TERVERIFIKASI" && (await db.riwayatHargaItemBiaya.count({ where: { itemBiayaId: genset.id, pengajuanId: ajuGenset.id } })) === 1, "Genset terverifikasi, harga pertama di riwayat");
  pastikan((await muatPilihanKatalogBiaya(db)).item.some((i) => i.id === genset.id), "Genset muncul di pilihan");
  await sebagai(ADMIN, () => jalankan("Admin menambah Tenda", () => tambahItemBiaya(isian({ nama: `${K} Tenda`, satuan: "unit", harga: 750_000 }, [katB.id]))));
  const tenda = await cariItem(`${K} Tenda`);
  const ajuTenda = await db.pengajuanPerubahan.findFirstOrThrow({ where: { itemBiayaId: tenda.id, statusPersetujuan: "MENUNGGU" } });
  await sebagai(PEMILIK, () => jalankan("Pemilik menolak Tenda", () => tolakDokumen("pengajuanPerubahan", ajuTenda.id, "Pakai vendor tetap")));
  pastikan((await cariItem(tenda.nama)).status === "DITOLAK", "item yang ditolak berstatus DITOLAK");
  await sebagai(PEMILIK, () => jalankan("Pemilik memverifikasi langsung item yang ditolak", () => verifikasiItemBiaya(tenda.id)));
  pastikan((await cariItem(tenda.nama)).status === "TERVERIFIKASI", "verifikasi langsung Pemilik berlaku");

  console.log("=== 9. Harga paten di baris anggaran ===");
  await sebagai(ADMIN, () => harusDitolak("Item dari kategori lain", () => tambahBarisAnggaran(proyek.id, isian({ kategoriId: katC.id, itemBiayaId: genset.id, jumlah: 1 })), "tidak ada di kategori"));
  await sebagai(ADMIN, () => harusDitolak("Jumlah nol", () => tambahBarisAnggaran(proyek.id, isian({ kategoriId: katA.id, itemBiayaId: a.id, jumlah: 0 })), "Jumlah"));
  await sebagai(ADMIN, () =>
    jalankan("Admin menambah baris Sound 2,5 paket dengan isian rencana palsu", () =>
      tambahBarisAnggaran(proyek.id, isian({ kategoriId: katA.id, itemBiayaId: a.id, jumlah: "2.5", rencana: 1, deskripsi: "Dipalsukan", vendor: `${K} vendor` })),
    ),
  );
  let baris = await db.barisAnggaranProyek.findFirstOrThrow({ where: { proyekId: proyek.id, itemBiayaId: a.id } });
  pastikan(sama(baris.rencana, 10_000_000) && sama(baris.hargaSatuan, 4_000_000) && sama(baris.jumlah, 2.5) && baris.satuan === "paket" && baris.deskripsi === a.nama, "rencana = 2,5 × 4 jt; uraian, satuan, harga disalin dari katalog");
  await sebagai(PEMILIK, () => jalankan("Pemilik menaikkan harga Sound ke 4,5 jt", () => ubahHargaItemBiaya(a.id, isian({ harga: 4_500_000 }))));
  baris = await db.barisAnggaranProyek.findUniqueOrThrow({ where: { id: baris.id } });
  pastikan(sama(baris.hargaSatuan, 4_000_000) && sama(baris.rencana, 10_000_000), "baris lama tidak ikut berubah");
  await sebagai(ADMIN, () => jalankan("Admin mengubah jumlah baris jadi 3", () => ubahBarisAnggaran(proyek.id, baris.id, isian({ kategoriId: katA.id, itemBiayaId: a.id, jumlah: 3, vendor: `${K} vendor` }))));
  baris = await db.barisAnggaranProyek.findUniqueOrThrow({ where: { id: baris.id } });
  pastikan(sama(baris.hargaSatuan, 4_000_000) && sama(baris.rencana, 12_000_000), "ubah jumlah memakai salinan harga baris");
  await sebagai(ADMIN, () =>
    jalankan("Admin memakai harga baku terbaru", () => ubahBarisAnggaran(proyek.id, baris.id, isian({ kategoriId: katA.id, itemBiayaId: a.id, jumlah: 3, pakaiHargaTerbaru: "on" }))),
  );
  baris = await db.barisAnggaranProyek.findUniqueOrThrow({ where: { id: baris.id } });
  pastikan(sama(baris.hargaSatuan, 4_500_000) && sama(baris.rencana, 13_500_000), "harga baku terbaru dipakai bila dicentang");
  await sebagai(ADMIN, () => jalankan("Admin mengubah baris jadi uraian bebas", () => ubahBarisAnggaran(proyek.id, baris.id, isian({ kategoriId: katA.id, deskripsi: `${K} Bebas`, rencana: 123 }))));
  baris = await db.barisAnggaranProyek.findUniqueOrThrow({ where: { id: baris.id } });
  pastikan(baris.itemBiayaId === null && baris.satuan === null && baris.hargaSatuan === null && sama(baris.rencana, 123), "uraian bebas mengosongkan salinan item");
  await sebagai(ADMIN, () => jalankan("Admin kembali ke item Sound 1 paket", () => ubahBarisAnggaran(proyek.id, baris.id, isian({ kategoriId: katA.id, itemBiayaId: a.id, jumlah: 1 }))));
  let tembus = false;
  try {
    await db.$executeRaw`UPDATE "BarisAnggaranProyek" SET "rencana" = 1 WHERE "id" = ${baris.id}`;
    tembus = true;
  } catch {
    // ditolak CHECK BarisAnggaranProyek_item_check
  }
  pastikan(!tembus, "CHECK basis data menolak rencana yang tidak sama dengan jumlah × harga");

  console.log("=== 10. Hapus, nonaktif, kategori dipakai ===");
  await sebagai(PEMILIK, () => harusDitolak("Pemilik menghapus item yang dipakai baris", () => hapusItemBiaya(a.id), "Nonaktifkan"));
  await sebagai(PEMILIK, () => jalankan("Pemilik menonaktifkan Sound", () => ubahItemBiaya(a.id, isian({ nama: a.nama, satuan: "paket", catatan: "" }, [katA.id, katB.id]))));
  pastikan(!(await cariItem(a.nama)).aktif && !(await muatPilihanKatalogBiaya(db)).item.some((i) => i.id === a.id), "item nonaktif hilang dari pilihan");
  pastikan((await muatPilihanKatalogBiaya(db, [a.id])).item.some((i) => i.id === a.id), "item nonaktif tetap dikenali untuk baris yang sudah memakainya");
  await sebagai(ADMIN, () => harusDitolak("Baris baru dengan item nonaktif", () => tambahBarisAnggaran(proyek.id, isian({ kategoriId: katA.id, itemBiayaId: a.id, jumlah: 1 })), "dinonaktifkan"));
  await sebagai(PEMILIK, () => harusDitolak("Hapus kategori yang dipakai item", () => hapusKategoriAnggaran(katB.id), "item Katalog Biaya"));
  await sebagai(PEMILIK, () => jalankan("Pemilik menghapus Tenda (belum dipakai)", () => hapusItemBiaya(tenda.id)));
  pastikan(!(await db.itemBiaya.findUnique({ where: { id: tenda.id } })), "Tenda terhapus");

  console.log("=== 11. Impor idempoten ===");
  const usulan = [
    { item: `${K} Sound 5000W`, satuan: "paket", kategori: [katC.nama], harga: 3_900_000, perluDicek: false, catatan: "median 3" },
    { item: `${K} Nasi Kotak`, satuan: "porsi", kategori: [katC.nama, katB.nama], harga: 25_000, hargaMin: 20_000, hargaMaks: 30_000, jumlahKemunculan: 9, kepercayaan: "tinggi", perluDicek: false },
    { item: `${K} Snack Box`, satuan: "box", kategori: [katC.nama], harga: 12_000, perluDicek: true, catatan: "satu kwitansi" },
    { item: `${K} HT Sewa`, satuan: "unit", kategori: [`${K} Komunikasi Baru`], harga: 50_000, perluDicek: true },
    { item: "", satuan: "pcs", kategori: [katC.nama], harga: 1 },
    { item: `${K} Harga Teks`, satuan: "pcs", kategori: [katC.nama], harga: "1000" },
  ];
  const rencana1 = await susunRencanaImpor(db, usulan, { buatKategori: false });
  pastikan(rencana1.baru.length === 2 && rencana1.sudahAda.length === 1 && rencana1.dilewati.length === 3, `rencana tanpa buat kategori: 2 baru, 1 sudah ada, 3 dilewati (${rencana1.dilewati.map((d) => d.alasan).join("; ")})`);
  pastikan(rencana1.sudahAda[0].bedaHarga !== null && rencana1.sudahAda[0].kategoriBaruTertaut.length === 1, "item yang sudah ada: beda harga dilaporkan, kategori baru ditautkan");
  const sebelum = await db.itemBiaya.count();
  pastikan((await db.itemBiaya.count()) === sebelum, "menyusun rencana tidak menulis");
  const hasil1 = await db.$transaction((tx) => terapkanRencanaImpor(tx, rencana1));
  pastikan(hasil1.itemDibuat === 2 && hasil1.menunggu === 1 && hasil1.tautanDitambah === 1 && hasil1.kategoriDibuat === 0, `impor pertama: ${JSON.stringify(hasil1)}`);
  pastikan(sama((await cariItem(a.nama)).harga, 4_500_000), "impor tidak mengubah harga item yang sudah ada");
  pastikan((await cariItem(`${K} Snack Box`)).status === "MENUNGGU" && (await cariItem(`${K} Nasi Kotak`)).status === "TERVERIFIKASI", "perluDicek masuk menunggu verifikasi, sisanya terverifikasi");
  pastikan((await cariItem(`${K} Nasi Kotak`)).catatan?.includes("9 kemunculan") === true, "catatan impor memuat asal harga");
  const hasil2 = await db.$transaction(async (tx) => terapkanRencanaImpor(tx, await susunRencanaImpor(tx, usulan, { buatKategori: false })));
  pastikan(hasil2.itemDibuat === 0 && hasil2.tautanDitambah === 0, "impor kedua tidak menulis apa pun");
  const rencana3 = await susunRencanaImpor(db, usulan, { buatKategori: true });
  pastikan(rencana3.kategoriDibuat.length === 1 && rencana3.baru.length === 1, "dengan buat kategori: satu kategori baru untuk HT Sewa");
  const hasil3 = await db.$transaction((tx) => terapkanRencanaImpor(tx, rencana3));
  const katBaru = await db.kategoriAnggaran.findUniqueOrThrow({ where: { namaKunci: `${K.toLowerCase()} komunikasi baru` } });
  pastikan(hasil3.kategoriDibuat === 1 && hasil3.itemDibuat === 1 && katBaru.urutan === 1000 && !katBaru.bawaan, "kategori impor dibuat dengan urutan 1000");
  const hasil4 = await db.$transaction(async (tx) => terapkanRencanaImpor(tx, await susunRencanaImpor(tx, usulan, { buatKategori: true })));
  pastikan(hasil4.itemDibuat + hasil4.tautanDitambah + hasil4.kategoriDibuat === 0, "impor dengan buat kategori kedua kalinya juga tidak menulis");

  console.log("=== 12. Admin mengajukan nama, satuan, dan status aktif ===");
  await sebagai(PEMILIK, () => jalankan("Pemilik menambah Proyektor", () => tambahItemBiaya(isian({ nama: `${K} Proyektor`, satuan: "unit", harga: 1_000_000 }, [katB.id]))));
  let pr = await cariItem(`${K} Proyektor`);
  const dilihatPr = { namaDilihat: pr.nama, satuanDilihat: "unit", aktifDilihat: "aktif" };
  await sebagai(ADMIN, () =>
    harusDitolak("Admin mengganti nama ke nama item lain", () => ubahItemBiaya(pr.id, isian({ ...dilihatPr, nama: `${K} lighting`, satuan: "unit", aktif: "on" }, [katB.id])), "sudah ada"),
  );
  await sebagai(ADMIN, () =>
    harusDitolak("Formulir usang (nama dilihat berbeda)", () => ubahItemBiaya(pr.id, isian({ ...dilihatPr, namaDilihat: "nama lama", nama: `${K} Proyektor X`, satuan: "unit", aktif: "on" }, [katB.id])), "sudah diubah orang lain"),
  );
  await sebagai(ADMIN, () =>
    jalankan("Admin mengubah nama, satuan, nonaktif, dan catatan sekaligus", () =>
      ubahItemBiaya(pr.id, isian({ ...dilihatPr, nama: `${K} Proyektor 5000 Lumen`, satuan: "Hari", aktif: "", catatan: "untuk ballroom" }, [katB.id])),
    ),
  );
  pr = await cariItem(pr.nama);
  pastikan(pr.nama === `${K} Proyektor` && pr.satuan === "unit" && pr.aktif && pr.catatan === "untuk ballroom", "nama, satuan, aktif tetap; catatan langsung berlaku");
  const ajuPr = await db.pengajuanPerubahan.findMany({ where: { itemBiayaId: pr.id, statusPersetujuan: "MENUNGGU" }, orderBy: { jenis: "asc" } });
  const ajuNama = ajuPr.find((x) => x.jenis === "NAMA_ITEM_BIAYA");
  const ajuSatuan = ajuPr.find((x) => x.jenis === "SATUAN_ITEM_BIAYA");
  const ajuAktif = ajuPr.find((x) => x.jenis === "AKTIF_ITEM_BIAYA");
  pastikan(
    ajuPr.length === 3 && ajuNama?.teksLama === `${K} Proyektor` && ajuNama.teksBaru === `${K} Proyektor 5000 Lumen` && ajuSatuan?.teksLama === "unit" && ajuSatuan.teksBaru === "hari" && ajuAktif?.teksLama === "aktif" && ajuAktif.teksBaru === "nonaktif",
    "tiga pengajuan dengan nilai lama dan baru (satuan dirapikan huruf kecil)",
  );
  pastikan(ajuPr.every((x) => x.nilaiLama === null && x.nilaiBaru === null), "pengajuan teks tidak memakai kolom uang");
  pastikan(ringkasanPengajuan(ajuNama!) === `Nama ${K} Proyektor (per unit): ${K} Proyektor menjadi ${K} Proyektor 5000 Lumen`, "ringkasan menyebut nilai lama dan baru");
  pastikan((await db.logAktivitas.count({ where: { nomor: { in: ajuPr.map((x) => x.nomor) }, aksi: "AJUKAN" } })) === 3, "tiga pengajuan tercatat di log");
  await sebagai(ADMIN2, () =>
    harusDitolak("Admin lain mengajukan nama item yang sama", () => ubahItemBiaya(pr.id, isian({ nama: `${K} Proyektor Baru`, satuan: "unit", aktif: "on" }, [katB.id])), "masih punya pengajuan"),
  );
  await sebagai(ADMIN2, () => harusDitolak("Admin mengajukan harga selagi satuan menunggu", () => ubahHargaItemBiaya(pr.id, isian({ harga: 1_100_000 })), "pengajuan satuan"));
  await sebagai(ADMIN2, () => harusDitolak("Admin menyetujui pengajuan nama", () => setujuiDokumen("pengajuanPerubahan", ajuNama!.id), "tidak punya hak"));
  await sebagai(PEMILIK, () => jalankan("Pemilik menyetujui nama", () => setujuiDokumen("pengajuanPerubahan", ajuNama!.id)));
  await sebagai(PEMILIK, () => jalankan("Pemilik menyetujui satuan", () => setujuiDokumen("pengajuanPerubahan", ajuSatuan!.id)));
  await sebagai(PEMILIK, () => harusDitolak("Pemilik menolak status tanpa alasan", () => tolakDokumen("pengajuanPerubahan", ajuAktif!.id, " "), "lasan"));
  await sebagai(PEMILIK, () => jalankan("Pemilik menolak penonaktifan dengan alasan", () => tolakDokumen("pengajuanPerubahan", ajuAktif!.id, "Masih dipakai event Desember")));
  pr = await db.itemBiaya.findUniqueOrThrow({ where: { id: pr.id }, include: { kategori: true } });
  pastikan(pr.nama === `${K} Proyektor 5000 Lumen` && pr.namaKunci === `${K.toLowerCase()} proyektor 5000 lumen` && pr.satuan === "hari" && pr.aktif, "nama dan satuan berlaku, status aktif tetap karena ditolak");
  const ajuAktifS = await db.pengajuanPerubahan.findUniqueOrThrow({ where: { id: ajuAktif!.id } });
  pastikan(ajuAktifS.statusPersetujuan === "DITOLAK" && ajuAktifS.catatanPenolakan === "Masih dipakai event Desember", "penolakan menyimpan alasan");
  // nilai berubah sejak diajukan
  await sebagai(ADMIN, () => jalankan("Admin mengajukan nama lagi", () => ubahItemBiaya(pr.id, isian({ nama: `${K} Proyektor Laser`, satuan: "hari", aktif: "on" }, [katB.id]))));
  const ajuNama2 = await db.pengajuanPerubahan.findFirstOrThrow({ where: { itemBiayaId: pr.id, jenis: "NAMA_ITEM_BIAYA", statusPersetujuan: "MENUNGGU" } });
  await sebagai(PEMILIK, () => jalankan("Pemilik mengganti nama langsung", () => ubahItemBiaya(pr.id, isian({ nama: `${K} Proyektor LCD`, satuan: "hari", aktif: "on" }, [katB.id]))));
  await sebagai(PEMILIK, () => harusDitolak("Pemilik menyetujui nama yang sudah berubah", () => setujuiDokumen("pengajuanPerubahan", ajuNama2.id), "sudah berubah sejak diajukan"));
  pastikan((await db.itemBiaya.findUniqueOrThrow({ where: { id: pr.id } })).nama === `${K} Proyektor LCD`, "nama tidak tertimpa potret usang");
  await sebagai(PEMILIK, () => jalankan("Pemilik menolak pengajuan nama yang usang", () => tolakDokumen("pengajuanPerubahan", ajuNama2.id, "Nama sudah diganti")));
  // satuan tidak boleh berganti selama pengajuan harga menunggu, termasuk saat menyetujui
  await sebagai(ADMIN, () => jalankan("Admin mengajukan satuan jam", () => ubahItemBiaya(pr.id, isian({ nama: `${K} Proyektor LCD`, satuan: "jam", aktif: "on" }, [katB.id]))));
  const ajuSatuan2 = await db.pengajuanPerubahan.findFirstOrThrow({ where: { itemBiayaId: pr.id, jenis: "SATUAN_ITEM_BIAYA", statusPersetujuan: "MENUNGGU" } });
  await db.pengajuanPerubahan.update({ where: { id: ajuSatuan2.id }, data: { statusPersetujuan: "DITOLAK", catatanPenolakan: "jeda uji" } });
  await sebagai(ADMIN, () => jalankan("Admin mengajukan harga Proyektor", () => ubahHargaItemBiaya(pr.id, isian({ harga: 1_200_000 }))));
  await db.pengajuanPerubahan.update({ where: { id: ajuSatuan2.id }, data: { statusPersetujuan: "MENUNGGU", catatanPenolakan: null } });
  await sebagai(PEMILIK, () => harusDitolak("Menyetujui satuan selagi pengajuan harga menunggu", () => setujuiDokumen("pengajuanPerubahan", ajuSatuan2.id), "pengajuan harga"));
  const ajuHargaPr = await db.pengajuanPerubahan.findFirstOrThrow({ where: { itemBiayaId: pr.id, jenis: "HARGA_ITEM_BIAYA", statusPersetujuan: "MENUNGGU" } });
  await sebagai(PEMILIK, () => jalankan("Pemilik menolak harga Proyektor", () => tolakDokumen("pengajuanPerubahan", ajuHargaPr.id, "Tetap")));
  await sebagai(PEMILIK, () => jalankan("Pemilik menolak satuan jam", () => tolakDokumen("pengajuanPerubahan", ajuSatuan2.id, "Tetap per hari")));
  // menonaktifkan lewat pengajuan yang disetujui
  await sebagai(ADMIN, () => jalankan("Admin mengajukan nonaktif", () => ubahItemBiaya(pr.id, isian({ nama: `${K} Proyektor LCD`, satuan: "hari", aktif: "" }, [katB.id]))));
  const ajuAktif2 = await db.pengajuanPerubahan.findFirstOrThrow({ where: { itemBiayaId: pr.id, jenis: "AKTIF_ITEM_BIAYA", statusPersetujuan: "MENUNGGU" } });
  await sebagai(PEMILIK, () => jalankan("Pemilik menyetujui nonaktif", () => setujuiDokumen("pengajuanPerubahan", ajuAktif2.id)));
  pastikan(!(await db.itemBiaya.findUniqueOrThrow({ where: { id: pr.id } })).aktif && !(await muatPilihanKatalogBiaya(db)).item.some((i) => i.id === pr.id), "nonaktif berlaku dan item hilang dari pilihan");
  await sebagai(ADMIN, () => jalankan("Admin menambah Kabel (menunggu)", () => tambahItemBiaya(isian({ nama: `${K} Kabel`, satuan: "meter", harga: 5_000 }, [katB.id]))));
  const kabel = await cariItem(`${K} Kabel`);
  await sebagai(ADMIN, () =>
    harusDitolak("Admin mengganti nama item yang belum terverifikasi", () => ubahItemBiaya(kabel.id, isian({ nama: `${K} Kabel Power`, satuan: "meter", aktif: "on" }, [katB.id])), "belum terverifikasi"),
  );
  let tembusTeks = false;
  try {
    await db.$executeRaw`UPDATE "PengajuanPerubahan" SET "teksBaru" = "teksLama" WHERE "id" = ${ajuNama!.id}`;
    tembusTeks = true;
  } catch {
    // ditolak CHECK PengajuanPerubahan_isian_jenis_check
  }
  pastikan(!tembusTeks, "CHECK basis data menolak pengajuan teks dengan nilai lama sama dengan baru");

  console.log("=== 13. Harga 0 perlu dicek ===");
  const penerimaNotif = async (itemId: string) =>
    db.notifikasi.findMany({ where: { kunci: kunciNotifikasiHargaNol(itemId) }, select: { judul: true, tautan: true, pengguna: { select: { peran: true, namaPengguna: true } } } });
  await sebagai(PEMILIK, () => jalankan("Pemilik menambah item berharga 0", () => tambahItemBiaya(isian({ nama: `${K} Gratis Venue`, satuan: "paket", harga: 0 }, [katB.id]))));
  const gratis = await cariItem(`${K} Gratis Venue`);
  let notif = await penerimaNotif(gratis.id);
  pastikan(gratis.status === "TERVERIFIKASI" && sama(gratis.harga, 0), "harga 0 boleh");
  pastikan(
    notif.some((n) => n.pengguna.namaPengguna === PEMILIK) && notif.every((n) => n.pengguna.peran === "PEMILIK" || n.pengguna.peran === "SUPERADMIN") && notif.every((n) => n.judul === `Item katalog berharga 0 perlu dicek: ${K} Gratis Venue`),
    `notifikasi ke Pemilik dan Superadmin saja (${notif.length} penerima)`,
  );
  pastikan(notif.every((n) => n.tautan?.startsWith("/data-induk/katalog-biaya?q=")), "notifikasi menaut ke Katalog Biaya");
  const jumlahNotif = notif.length;
  await sinkronTandaHargaNol(db, gratis.id);
  pastikan((await penerimaNotif(gratis.id)).length === jumlahNotif, "sinkron ulang tidak menggandakan notifikasi");
  pastikan((await muatPilihanKatalogBiaya(db)).item.find((i) => i.id === gratis.id)?.harga === "0.00", "item harga 0 tetap muncul di pilihan");
  await sebagai(ADMIN, () => jalankan("Baris anggaran memakai item harga 0", () => tambahBarisAnggaran(proyek.id, isian({ kategoriId: katB.id, itemBiayaId: gratis.id, jumlah: 2 }))));
  const barisNol = await db.barisAnggaranProyek.findFirstOrThrow({ where: { itemBiayaId: gratis.id } });
  pastikan(sama(barisNol.hargaSatuan, 0) && sama(barisNol.rencana, 0), "baris harga 0 tersimpan dengan rencana 0");
  await sebagai(PEMILIK, () => jalankan("Pemilik mengganti nama item harga 0", () => ubahItemBiaya(gratis.id, isian({ nama: `${K} Venue Sponsor`, satuan: "paket", aktif: "on" }, [katB.id]))));
  notif = await penerimaNotif(gratis.id);
  pastikan(notif.length === jumlahNotif && notif.every((n) => n.judul.endsWith(`${K} Venue Sponsor`)), "judul notifikasi ikut nama baru");
  await sebagai(PEMILIK, () => jalankan("Pemilik mengisi harga 150 rb", () => ubahHargaItemBiaya(gratis.id, isian({ harga: 150_000 }))));
  pastikan((await penerimaNotif(gratis.id)).length === 0, "notifikasi hilang sesudah harga di atas 0");
  await sebagai(PEMILIK, () => jalankan("Pemilik mengubah harga kembali ke 0", () => ubahHargaItemBiaya(gratis.id, isian({ harga: 0 }))));
  pastikan((await penerimaNotif(gratis.id)).length === jumlahNotif, "harga diubah jadi 0 memicu notifikasi lagi");
  await sebagai(ADMIN, () => jalankan("Admin mengajukan harga 200 rb", () => ubahHargaItemBiaya(gratis.id, isian({ harga: 200_000 }))));
  const ajuGratis = await db.pengajuanPerubahan.findFirstOrThrow({ where: { itemBiayaId: gratis.id, jenis: "HARGA_ITEM_BIAYA", statusPersetujuan: "MENUNGGU" } });
  pastikan((await penerimaNotif(gratis.id)).length === jumlahNotif, "pengajuan saja belum menutup tanda");
  await sebagai(PEMILIK, () => jalankan("Pemilik menyetujui harga 200 rb", () => setujuiDokumen("pengajuanPerubahan", ajuGratis.id)));
  pastikan((await penerimaNotif(gratis.id)).length === 0, "persetujuan harga di atas 0 menutup tanda");
  await sebagai(ADMIN, () => jalankan("Admin mengajukan harga Lighting jadi 0", () => ubahHargaItemBiaya(lighting.id, isian({ harga: 0 }))));
  const ajuL0 = await db.pengajuanPerubahan.findFirstOrThrow({ where: { itemBiayaId: lighting.id, jenis: "HARGA_ITEM_BIAYA", statusPersetujuan: "MENUNGGU" } });
  await sebagai(PEMILIK, () => jalankan("Pemilik menyetujui harga Lighting 0", () => setujuiDokumen("pengajuanPerubahan", ajuL0.id)));
  pastikan((await penerimaNotif(lighting.id)).length === jumlahNotif, "harga 0 dari persetujuan memicu notifikasi");
  await sebagai(ADMIN, () => jalankan("Admin menambah item baru berharga 0", () => tambahItemBiaya(isian({ nama: `${K} Sampel Gratis`, satuan: "pcs", harga: 0 }, [katB.id]))));
  const sampel = await cariItem(`${K} Sampel Gratis`);
  pastikan(sampel.status === "MENUNGGU" && (await penerimaNotif(sampel.id)).length === jumlahNotif, "item baru Admin berharga 0 memicu notifikasi");
  const ajuSampel = await db.pengajuanPerubahan.findFirstOrThrow({ where: { itemBiayaId: sampel.id, statusPersetujuan: "MENUNGGU" } });
  await sebagai(PEMILIK, () => jalankan("Pemilik menolak item berharga 0", () => tolakDokumen("pengajuanPerubahan", ajuSampel.id, "Tidak perlu di katalog")));
  pastikan((await penerimaNotif(sampel.id)).length === 0, "item ditolak menutup tanda");
  await sebagai(PEMILIK, () => jalankan("Pemilik menghapus Lighting berharga 0", () => hapusItemBiaya(lighting.id)));
  pastikan((await penerimaNotif(lighting.id)).length === 0, "item dihapus menutup tanda");
  const hasilNol = await db.$transaction(async (tx) =>
    terapkanRencanaImpor(tx, await susunRencanaImpor(tx, [{ item: `${K} Impor Gratis`, satuan: "pcs", kategori: [katC.nama], harga: 0 }], { buatKategori: false })),
  );
  const imporNol = await cariItem(`${K} Impor Gratis`);
  pastikan(hasilNol.hargaNol === 1 && (await penerimaNotif(imporNol.id)).length === jumlahNotif, "impor item berharga 0 memicu notifikasi");

  console.log("=== 14. Peta kategori impor ===");
  const usulanPeta = [
    { item: `${K} Moving Head`, satuan: "unit", kategori: ["Sound, Lighting & LED Uji"], harga: 300_000 },
    { item: `${K} Mic Wireless`, satuan: "unit", kategori: ["sound,  lighting & led uji", `${K} Kosmik`], harga: 150_000 },
    { item: `${K} Roket`, satuan: "unit", kategori: [`${K} Kosmik`], harga: 1 },
  ];
  const petaUji = { "Sound, Lighting & LED Uji": katA.nama, "Tujuan Hilang": `${K} Tidak Ada` };
  const rp1 = await susunRencanaImpor(db, usulanPeta, { buatKategori: false, petaKategori: petaUji });
  pastikan(
    rp1.dipetakan.length === 1 && rp1.dipetakan[0].ke === katA.nama && rp1.dipetakan[0].baris === 2,
    `nama usulan dipetakan ke kategori yang ada tanpa beda huruf besar dan spasi (${JSON.stringify(rp1.dipetakan)})`,
  );
  pastikan(rp1.belumTerpetakan.length === 1 && rp1.belumTerpetakan[0].nama === `${K} Kosmik` && rp1.belumTerpetakan[0].baris === 2, "kategori belum terpetakan dilaporkan dengan jumlah barisnya");
  pastikan(rp1.baru.length === 2 && rp1.baru.every((r) => r.kategori.join() === katA.nama) && rp1.dilewati.some((d) => d.nama === `${K} Roket`), "item dengan kategori terpetakan masuk, item tanpa kategori dikenal dilewati");
  pastikan(rp1.kategoriDibuat.length === 0 && rp1.peringatan.some((p) => p.includes("Tujuan Hilang")), "tanpa buat kategori tidak ada kategori baru; peta ke kategori yang tidak ada diperingatkan");
  const rp2 = await susunRencanaImpor(db, usulanPeta, { buatKategori: true, petaKategori: petaUji });
  pastikan(rp2.kategoriDibuat.join() === `${K} Kosmik` && rp2.belumTerpetakan.length === 1 && rp2.baru.length === 3, "dengan buat kategori, kategori belum terpetakan dibuat dan tetap dilaporkan");
  const petaBawaan = JSON.parse(readFileSync(join(__dirname, "peta-kategori-katalog.json"), "utf8")) as { peta: Record<string, string> };
  const namaBawaan = new Set(KATEGORI_BAWAAN.map((k) => k.nama));
  pastikan(Object.values(petaBawaan.peta).every((v) => namaBawaan.has(v)) && petaBawaan.peta["Sound, Lighting & LED"] === "Produksi", "peta bawaan hanya menuju kategori bawaan");

  await db.barisAnggaranProyek.deleteMany({ where: { itemBiayaId: { not: null }, itemBiaya: { nama: { startsWith: K } } } });
  await db.kategoriItemBiaya.deleteMany({ where: { itemBiaya: { nama: { startsWith: K } } } });
  await bersihkan();
  console.log("Uji Katalog Biaya selesai.");
}

main()
  .catch(async (e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
