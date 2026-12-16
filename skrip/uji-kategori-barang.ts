import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { randomBytes } from "node:crypto";
import { db } from "../src/lib/db";
import { aturAktifKategoriBarang, gabungKategoriBarang, tambahKategoriBarang } from "../src/lib/aksi/kategoriBarang";
import { formulir, harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";

/*
 * Kategori Barang & Jasa dalam satu daftar (BRIEF tahap 1 butir 4): tambah dengan status, aturan dua tingkat, nama
 * kembar, aktif dan nonaktif, gabung (barang, jasa, dan subkategori pindah lalu kategori asal hilang), dan Gudang
 * boleh menambah tetapi tidak boleh menggabung. Data uji dibuang di akhir, juga saat gagal.
 */

const K = `UJI-KAT-${randomBytes(3).toString("hex").toUpperCase()}`;
const kat = (nama: string) => db.kelompokBarang.findFirst({ where: { nama: `${K} ${nama}` } });

async function main() {
  try {
    console.log("=== 1. Tambah kategori ===");
    await sebagai("superadmin", async () => {
      await jalankan("Superadmin menambah kategori utama", () => tambahKategoriBarang(formulir({ nama: `${K} Induk`, aktif: "1" })));
      const induk = (await kat("Induk"))!;
      await jalankan("Superadmin menambah subkategori", () => tambahKategoriBarang(formulir({ nama: `${K} Anak`, indukId: induk.id })));
      await jalankan("Superadmin menambah kategori nonaktif", () => tambahKategoriBarang(formulir({ nama: `${K} Tujuan`, aktif: "0" })));
      const anak = (await kat("Anak"))!;
      await harusDitolak("subkategori dari subkategori", () => tambahKategoriBarang(formulir({ nama: `${K} Cucu`, indukId: anak.id })), "tidak bisa punya subkategori");
      await harusDitolak("nama kembar di tingkat yang sama", () => tambahKategoriBarang(formulir({ nama: `${K} induk` })), "sudah ada");
      await harusDitolak("nama kosong", () => tambahKategoriBarang(formulir({ nama: " " })), "Nama kategori");
    });
    pastikan((await kat("Tujuan"))?.aktif === false && (await kat("Anak"))?.indukId === (await kat("Induk"))?.id, "status nonaktif dan induk tersimpan");
    await sebagai("gudang", () => jalankan("Gudang menambah kategori", () => tambahKategoriBarang(formulir({ nama: `${K} Gudang` }))));

    console.log("=== 2. Aktif dan nonaktif ===");
    const tujuan = (await kat("Tujuan"))!;
    await sebagai("gudang", () => jalankan("Gudang mengaktifkan kategori", () => aturAktifKategoriBarang(tujuan.id, true)));
    pastikan((await kat("Tujuan"))?.aktif === true, "kategori aktif lagi");

    console.log("=== 3. Gabung ===");
    const induk = (await kat("Induk"))!;
    const anak = (await kat("Anak"))!;
    await db.barang.createMany({
      data: [
        { kode: `${K}-B`, nama: `${K} barang`, jenis: "BARANG", satuan: "pcs", perusahaanId: "utama", kelompokId: induk.id },
        { kode: `${K}-J`, nama: `${K} jasa`, jenis: "JASA", satuan: "pcs", kelompokId: anak.id },
      ],
    });
    await sebagai("gudang", () => harusDitolak("Gudang menggabung kategori", () => gabungKategoriBarang(induk.id, formulir({ tujuanId: tujuan.id })), "tidak bisa menggabung"));
    await sebagai("owner", async () => {
      await harusDitolak("gabung ke subkategorinya sendiri", () => gabungKategoriBarang(induk.id, formulir({ tujuanId: anak.id })), "subkategori");
      await harusDitolak("gabung ke dirinya sendiri", () => gabungKategoriBarang(induk.id, formulir({ tujuanId: induk.id })), "dirinya sendiri");
      await jalankan("Pemilik menggabung Induk ke Tujuan", () => gabungKategoriBarang(induk.id, formulir({ tujuanId: tujuan.id })));
    });
    pastikan((await kat("Induk")) === null, "kategori asal terhapus");
    pastikan((await db.barang.findUnique({ where: { kode: `${K}-B` } }))?.kelompokId === tujuan.id, "barang pindah ke tujuan");
    pastikan((await kat("Anak"))?.indukId === tujuan.id, "subkategori pindah ke tujuan");
    pastikan((await db.barang.findUnique({ where: { kode: `${K}-J` } }))?.kelompokId === anak.id, "jasa di subkategori tetap di subkategorinya");
    const log = await db.logAktivitas.findFirst({ where: { jenis: "Kategori Barang", aksi: "GABUNG", nomor: `${K} Induk` } });
    pastikan(Boolean(log?.keterangan?.includes("1 barang atau jasa dan 1 subkategori")), `log gabung tercatat: ${log?.keterangan}`);
    console.log("SEMUA LULUS");
  } finally {
    await db.barang.deleteMany({ where: { kode: { startsWith: K } } });
    await db.kelompokBarang.deleteMany({ where: { nama: { startsWith: K }, indukId: { not: null } } });
    await db.kelompokBarang.deleteMany({ where: { nama: { startsWith: K } } });
    await db.logAktivitas.deleteMany({ where: { nomor: { startsWith: K } } });
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
