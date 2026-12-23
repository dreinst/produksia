import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { D } from "../src/lib/uang";
import type { Butir, DasarHarga, KirimanButir } from "../src/lib/acuanEvent";
import { hitungResmi, type ButirPotret } from "../src/lib/persetujuanAcuan";
import {
  ajukanRancangan, batalkanPenerapan, buatRancangan, hapusRancangan, kembalikanRancangan, revisiRancangan, setujuiRancangan, simpanRancangan, tarikRancangan, terapkanRancangan, type KirimanRancangan,
} from "../src/lib/aksi/acuanEvent";
import { harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";
import { AWALAN, HARGA_RAHASIA, JENIS_UJI, bersihkanAcuanUji, formRancangan, isiAcuanUji } from "./data-uji-acuan";

/*
 * Alur persetujuan rancangan acuan event:
 *  1. Ajukan, tarik, kembalikan: hak, kunci isi, catatan wajib, notifikasi dan log tanpa harga.
 *  2. Setujui: syarat grade dan harga, lima klik serentak, margin yang berganti di tengah jalan, potret permanen.
 *  3. Terapkan dari potret ke perusahaan yang sama, lalu batalkan sekaligus beserta grade proyeknya.
 *  4. Revisi: persetujuan gugur, potret lama tetap, persetujuan kedua memakai margin baru.
 */
async function main() {
  await bersihkanAcuanUji();
  const marginAwal = (await db.gradeEvent.findUniqueOrThrow({ where: { kode: "A" } })).margin;
  try {
    const { proyekId, proyekLainId } = await isiAcuanUji();
    const owner = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: "owner" } });
    const admin = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: "admin" } });
    await sebagai("admin", () => jalankan("Admin membuat rancangan", () => buatRancangan(formRancangan())));
    const id = (await db.rancanganEvent.findFirstOrThrow({ where: { jenis: JENIS_UJI } })).id;
    const ambil = () => db.rancanganEvent.findUniqueOrThrow({ where: { id } });
    const versi = async () => (await ambil()).versi;
    const kirim = async (ubah: (b: KirimanButir) => KirimanButir = (b) => b, lain: Partial<KirimanRancangan> = {}): Promise<KirimanRancangan> => {
      const x = await ambil();
      return { versi: x.versi, nama: x.nama, peserta: x.peserta, hari: x.hari, titik: x.titik, tanggalAcara: "2027-05-09", dasarHarga: x.dasarHarga, gradeKode: x.gradeKode ?? "", butir: (x.butir as unknown as Butir[]).map((b) => ubah({ kunci: b.kunci, pilih: b.pilih, jumlah: b.jumlah, vendor: b.vendor, catatan: b.catatan })), ...lain };
    };
    const total = async () => { const x = await ambil(); return hitungResmi(x.butir as unknown as Butir[], x.dasarHarga as DasarHarga, (await db.gradeEvent.findUniqueOrThrow({ where: { kode: x.gradeKode! } })).margin).totalHarga.toNumber(); };
    const potret = () => db.persetujuanRancangan.findMany({ where: { rancanganId: id }, orderBy: { versi: "asc" } });
    const status = async () => (await ambil()).statusPersetujuan;

    console.log("=== 1. Ajukan, tarik, kembalikan ===");
    pastikan((await status()) === "DRAFT", "rancangan baru berstatus draf");
    await harusDitolak("tarik sebelum diajukan", async () => sebagai("admin", async () => tarikRancangan(id, await versi())), "tidak sedang menunggu");
    await harusDitolak("Kasir mengajukan", async () => sebagai("kasir", async () => ajukanRancangan(id, await versi())), "hak");
    await sebagai("admin", () => jalankan("Admin mengajukan", async () => ajukanRancangan(id, await versi())));
    pastikan((await status()) === "MENUNGGU" && (await ambil()).diajukanOlehId === admin.id, "status menunggu, pengaju tercatat");
    pastikan((await db.notifikasi.count({ where: { penggunaId: owner.id, jenis: "PERSETUJUAN", tautan: `/proyek/acuan-event/${id}` } })) === 1, "Pemilik mendapat satu notifikasi");
    await harusDitolak("ajukan dua kali", async () => sebagai("admin", async () => ajukanRancangan(id, await versi())), "sudah diajukan");
    await harusDitolak("Admin mengubah selagi diperiksa", async () => sebagai("admin", async () => simpanRancangan(id, await kirim())), "sedang diperiksa");
    await harusDitolak("Admin menghapus selagi diperiksa", async () => sebagai("admin", async () => hapusRancangan(id, await versi())), "sedang diperiksa");
    await harusDitolak("Admin menyetujui", async () => sebagai("admin", async () => setujuiRancangan(id, await versi(), 0)), "hak");
    await harusDitolak("Admin mengembalikan", async () => sebagai("admin", async () => kembalikanRancangan(id, await versi(), "x")), "hak");
    await sebagai("admin", () => jalankan("Admin menarik kembali", async () => tarikRancangan(id, await versi())));
    pastikan((await status()) === "DRAFT" && (await ambil()).diajukanPada === null, "kembali ke draf");
    await sebagai("admin", () => jalankan("Admin mengajukan lagi", async () => ajukanRancangan(id, await versi())));
    await harusDitolak("kembalikan tanpa catatan", async () => sebagai("owner", async () => kembalikanRancangan(id, await versi(), "  ")), "Catatan wajib");
    await sebagai("owner", () => jalankan("Pemilik mengembalikan", async () => kembalikanRancangan(id, await versi(), "Tambah genset")));
    pastikan((await status()) === "DITOLAK" && (await ambil()).catatanPenolakan === "Tambah genset", "dikembalikan dengan catatan");
    pastikan((await db.notifikasi.count({ where: { penggunaId: admin.id, isi: "Catatan: Tambah genset" } })) === 1, "Admin mendapat catatannya");
    await sebagai("admin", () => jalankan("Admin membetulkan", async () => simpanRancangan(id, await kirim((b) => (b.kunci === "barikade uji" ? { ...b, vendor: `${AWALAN} Vendor Satu` } : b)))));
    await sebagai("admin", () => jalankan("Admin mengajukan sesudah dibetulkan", async () => ajukanRancangan(id, await versi())));
    pastikan((await ambil()).catatanPenolakan === null, "catatan lama hilang sesudah diajukan lagi");

    console.log("=== 2. Setujui ===");
    await harusDitolak("setujui tanpa grade", async () => sebagai("owner", async () => setujuiRancangan(id, await versi(), 0)), "Pilih grade");
    await sebagai("owner", () => jalankan("Pemilik memilih grade selagi memeriksa", async () => simpanRancangan(id, await kirim(undefined, { gradeKode: "A" }))));
    pastikan((await status()) === "MENUNGGU", "perubahan Pemilik tidak membatalkan pengajuan");
    await harusDitolak("setujui dengan kebutuhan tanpa harga", async () => sebagai("owner", async () => setujuiRancangan(id, await versi(), 0)), "Medis uji, Medali uji");
    await sebagai("owner", () => jalankan("Pemilik mengisi NET yang kosong", async () => simpanRancangan(id, await kirim((b) => (b.kunci === "medis uji" ? { ...b, netIsi: 250000 } : b.kunci === "medali uji" ? { ...b, netIsi: 17333.33 } : b)))));
    const t1 = await total(), v1 = await versi();
    await db.gradeEvent.update({ where: { kode: "A" }, data: { margin: 12 } });
    await harusDitolak("margin grade diganti sejak halaman dibuka", () => sebagai("owner", () => setujuiRancangan(id, v1, t1)), "Harga berubah");
    await db.gradeEvent.update({ where: { kode: "A" }, data: { margin: 20 } });
    await harusDitolak("versi usang", () => sebagai("owner", async () => setujuiRancangan(id, v1 - 1, t1)), "sudah diubah pengguna lain");
    const t2 = await total();
    const serentak = await sebagai("owner", () => Promise.allSettled([1, 2, 3, 4, 5].map(() => setujuiRancangan(id, v1, t2))));
    const ditolak = serentak.filter((h) => h.status === "rejected" && /sudah diubah pengguna lain/.test((h.reason as Error).message)).length;
    const [p1] = await potret();
    pastikan((await potret()).length === 1 && ditolak === 4 && (await status()) === "DISETUJUI", `lima persetujuan serentak: ${ditolak} ditolak, satu potret`);
    const b1 = p1.butir as unknown as ButirPotret[];
    pastikan(p1.versi === v1 && D(p1.marginPersen).eq(20) && p1.gradeKode === "A" && p1.disetujuiOlehNama === owner.nama && D(p1.totalHarga).eq(t2), "potret memuat versi, margin, grade, penyetuju, dan total");
    pastikan(b1.length === 4 && b1.every((b) => b.hargaSatuan === hitungHarga(b.netSatuan, 20)) && b1.find((b) => b.kunci === "barikade uji")!.vendor === `${AWALAN} Vendor Satu` && b1.find((b) => b.kunci === "barikade uji")!.hargaSatuan === 89000, "potret hanya memuat butir terpilih dengan harga resminya");
    pastikan(D(p1.totalHarga).eq(b1.reduce((t, b) => t.plus(D(b.jumlah).mul(b.hargaSatuan)), D(0))) && D(p1.totalNet).eq(b1.reduce((t, b) => t.plus(D(b.jumlah).mul(b.netSatuan)), D(0))), "total potret sama dengan jumlah barisnya");
    await db.gradeEvent.update({ where: { kode: "A" }, data: { margin: 25 } });
    pastikan(D((await potret())[0].totalHarga).eq(t2), "margin grade yang berubah tidak menggeser harga yang disetujui");
    for (const [label, fn] of [
      ["ubah potret", () => db.persetujuanRancangan.update({ where: { id: p1.id }, data: { totalHarga: 1 } })],
      ["hapus potret", () => db.persetujuanRancangan.delete({ where: { id: p1.id } })],
      ["hapus potret lewat SQL", () => db.$executeRaw`DELETE FROM "PersetujuanRancangan"`],
      ["kosongkan tabel potret", () => db.$executeRawUnsafe(`TRUNCATE "PersetujuanRancangan"`)],
      ["hapus rancangan lewat SQL", () => db.$executeRaw`DELETE FROM "RancanganEvent" WHERE "id" = ${id}`],
    ] as [string, () => Promise<unknown>][]) {
      const lolos = await fn().then(() => true, () => false);
      pastikan(!lolos && (await potret()).length === 1, `basis data menolak: ${label}`);
    }
    for (const siapa of ["admin", "owner"]) await harusDitolak(`${siapa} mengubah sesudah disetujui`, async () => sebagai(siapa, async () => simpanRancangan(id, await kirim())), "sudah disetujui");
    await harusDitolak("ajukan sesudah disetujui", async () => sebagai("admin", async () => ajukanRancangan(id, await versi())), "sudah disetujui");
    await harusDitolak("tarik sesudah disetujui", async () => sebagai("admin", async () => tarikRancangan(id, await versi())), "tidak sedang menunggu");

    console.log("=== 3. Terapkan dan batalkan ===");
    await harusDitolak("proyek perusahaan lain", async () => sebagai("owner", async () => terapkanRancangan(id, await versi(), proyekLainId, true)), "berbeda dengan perusahaan");
    await db.gradeProyek.create({ data: { proyekId, kode: "C", diubahOlehNama: "uji" } });
    const syarat = { proyekId, kunciSumber: { startsWith: `acuan:${id}:` } };
    const lama = JSON.stringify(await db.barisAnggaranProyek.findMany({ where: { proyekId }, orderBy: { id: "asc" } }));
    const terap = () => sebagai("owner", () => jalankan("Pemilik menerapkan", async () => terapkanRancangan(id, await versi(), proyekId, true)));
    const batal = async () => sebagai("owner", async () => batalkanPenerapan(id, await versi()));
    const grade = async () => (await db.gradeProyek.findUnique({ where: { proyekId } }))?.kode ?? null;
    await terap();
    const baris = await db.barisAnggaranProyek.findMany({ where: syarat });
    pastikan(baris.length === 4 && baris.reduce((t, b) => t.plus(b.rencana), D(0)).eq(p1.totalNet) && (await grade()) === "A", "baris anggaran memakai NET dari potret, grade ikut dipasang");
    await harusDitolak("Admin membatalkan", async () => sebagai("admin", async () => batalkanPenerapan(id, await versi())), "hak");
    await harusDitolak("revisi sebelum dibatalkan", async () => sebagai("owner", async () => revisiRancangan(id, await versi())), "Batalkan penerapannya dulu");
    const barikade = baris.find((b) => b.deskripsi === "Barikade uji")!;
    for (const [label, ubah] of [["rencana", { rencana: 1 }], ["vendor", { vendor: "Lain" }], ["catatan", { catatan: null }], ["uraian", { deskripsi: "Barikade besi" }]] as const) {
      await db.barisAnggaranProyek.update({ where: { id: barikade.id }, data: ubah });
      await harusDitolak(`batal sesudah ${label} diubah`, batal, "sudah diubah");
      await db.barisAnggaranProyek.update({ where: { id: barikade.id }, data: { rencana: barikade.rencana, vendor: barikade.vendor, catatan: barikade.catatan, deskripsi: barikade.deskripsi } });
    }
    const rujukan = await db.barangPemasok.create({ data: { pemasokId: (await db.pemasok.findFirstOrThrow({ where: { kode: `${AWALAN}-V1` } })).id, nama: "Barikade", kategori: "x", namaAcara: "x", kunciSumber: `${AWALAN}|rujuk`, barisAnggaranId: barikade.id } });
    await harusDitolak("batal sesudah barisnya dirujuk", batal, "Barikade uji (sudah dirujuk");
    await db.barangPemasok.delete({ where: { id: rujukan.id } });
    const hapus = baris.find((b) => b.deskripsi === "Medis uji")!;
    await db.barisAnggaranProyek.delete({ where: { id: hapus.id } });
    await harusDitolak("batal sesudah satu baris dihapus", batal, "Medis uji (sudah dihapus");
    await db.barisAnggaranProyek.create({ data: hapus });
    pastikan((await db.barisAnggaranProyek.count({ where: syarat })) === 4, "pembatalan yang ditolak tidak menghapus apa pun");
    const hasilBatal = await Promise.allSettled([1, 2, 3].map(() => batal()));
    pastikan(hasilBatal.filter((h) => h.status === "rejected" && /sudah diubah|belum diterapkan/.test((h.reason as Error).message)).length === 2, "tiga pembatalan serentak: dua ditolak");
    pastikan((await db.barisAnggaranProyek.count({ where: syarat })) === 0 && JSON.stringify(await db.barisAnggaranProyek.findMany({ where: { proyekId }, orderBy: { id: "asc" } })) === lama, "baris rancangan hilang, baris lama proyek utuh");
    pastikan((await status()) === "DISETUJUI" && (await ambil()).diterapkanPada === null && (await grade()) === "C", "rancangan kembali disetujui, grade proyek kembali ke C");
    await db.gradeProyek.delete({ where: { proyekId } });
    await terap();
    await jalankan("batal lagi", batal);
    pastikan((await grade()) === null, "proyek yang tadinya tanpa grade kembali tanpa grade");
    await terap();
    await db.gradeProyek.update({ where: { proyekId }, data: { kode: "B" } });
    await jalankan("batal sesudah grade proyek diganti orang lain", batal);
    pastikan((await grade()) === "B", "grade yang sudah diubah lagi dibiarkan");

    console.log("=== 4. Revisi ===");
    await harusDitolak("Admin membuka revisi", async () => sebagai("admin", async () => revisiRancangan(id, await versi())), "hak");
    await sebagai("owner", () => jalankan("Pemilik membuka revisi", async () => revisiRancangan(id, await versi())));
    pastikan((await status()) === "DRAFT" && (await potret()).length === 1, "kembali ke draf, potret lama tetap ada");
    await harusDitolak("terapkan sesudah gugur", async () => sebagai("owner", async () => terapkanRancangan(id, await versi(), proyekId, true)), "belum disetujui");
    await harusDitolak("hapus rancangan yang pernah disetujui", async () => sebagai("admin", async () => hapusRancangan(id, await versi())), "pernah disetujui");
    await sebagai("owner", () => jalankan("Pemilik langsung menyetujui tanpa pengajuan", async () => setujuiRancangan(id, await versi(), await total())));
    const semua = await potret();
    pastikan(semua.length === 2 && D(semua[1].marginPersen).eq(25) && D(semua[0].marginPersen).eq(20) && D(semua[1].totalHarga).gt(semua[0].totalHarga), "potret kedua memakai margin baru, yang pertama tidak berubah");

    const terbaca = JSON.stringify([
      await db.logAktivitas.findMany({ where: { modul: "acuan-event", entitasId: id } }),
      await db.notifikasi.findMany({ where: { judul: { contains: AWALAN } } }),
    ]);
    const bocor = [...HARGA_RAHASIA, "89000", "89.000", "margin", "grade", "Grade", String(t2), t2.toLocaleString("id-ID")].filter((x) => terbaca.includes(x));
    pastikan(bocor.length === 0, `log dan notifikasi yang terbaca Admin tanpa harga, grade, dan margin${bocor.length ? `: ${bocor.join(", ")}` : ""}`);
    console.log("\n=== DONE, persetujuan rancangan acuan event lolos ===");
  } finally {
    await db.gradeEvent.update({ where: { kode: "A" }, data: { margin: marginAwal } });
    await bersihkanAcuanUji();
  }
}
/** Hitungan pembanding dengan bilangan bulat, tidak memakai hargaResmi yang sedang diuji. */
function hitungHarga(net: number, margin: number): number {
  const rupiah = Math.ceil((Math.round(net * 100) * (100 / (100 - margin))) / 100 - 1e-7);
  const langkah = 10 ** Math.max(0, String(rupiah).length - 2);
  return Math.ceil(rupiah / langkah) * langkah;
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; }).finally(() => db.$disconnect());
