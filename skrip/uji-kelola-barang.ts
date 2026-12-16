import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { randomBytes } from "node:crypto";
import { db } from "../src/lib/db";
import { D } from "../src/lib/uang";
import { PESAN_AKUN_BARANG_DITOLAK, PESAN_BARANG_HANYA_TAMBAH, PESAN_JASA_DITOLAK, hanyaTambahBarang } from "../src/lib/hakAkses";
import { buatDataInduk, hapusDataInduk, ubahDataInduk } from "../src/lib/aksi/dataInduk";
import { formulir, harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";

/*
 * Hak kelola Barang & Jasa (BRIEF tahap 1 butir 2):
 *  1. Gudang hanya MENAMBAH barang fisik: jenis BARANG dipaksa server, jasa dan akun khusus ditolak apa pun nilainya,
 *     barang barunya bertanda harga belum ditetapkan. Mengubah dan menghapus barang ditolak. Kategori Barang tetap boleh.
 *  2. Tanda harga belum ditetapkan hilang saat Superadmin atau Pemilik mengisi harga, tidak saat kolom lain disimpan.
 *  3. Admin tetap bisa mengubah barang (alurnya tidak berubah).
 *  4. Jenis Barang/Jasa tidak bisa diganti bila item punya stok atau dipakai dokumen, untuk semua peran.
 * Data uji dibuang di akhir, juga saat gagal.
 */

const akhiran = randomBytes(3).toString("hex").toUpperCase();
const K = `UJI-KB-${akhiran}`;
const dibuat = { gudangId: "", penyesuaianId: "", kelompokId: "", otomatisId: [] as string[] };

const isianUbah = (b: { kode: string; nama: string; jenis: string }, ubah: Record<string, string | number> = {}) =>
  formulir({ kode: b.kode, nama: b.nama, jenis: b.jenis, perusahaanId: "utama", satuan: "pcs", warna: "", hargaBeli: 0, hargaJual: 0, hargaMinimum: 0, stokMinimum: 0, ...ubah });
const baca = (kode: string) => db.barang.findUnique({ where: { kode } });

async function ujiGudang(akunId: string) {
  pastikan(hanyaTambahBarang({ peran: "GUDANG" }) && !hanyaTambahBarang({ peran: "ADMIN" }) && !hanyaTambahBarang({ peran: "PEMILIK" }), "hanyaTambahBarang: Gudang ya, Admin dan Pemilik tidak");
  await sebagai("gudang", async () => {
    await jalankan("Gudang menambah barang fisik tanpa harga", () => buatDataInduk("barang", formulir({ kode: `${K}-G1`, nama: `${K} Lakban`, jenis: "BARANG", satuan: "roll" })));
    const g1 = await baca(`${K}-G1`);
    pastikan(g1 && g1.jenis === "BARANG" && g1.hargaBelumDitetapkan && D(g1.hargaJual).isZero() && D(g1.hargaBeli).isZero(), "barang Gudang tersimpan, jenis BARANG, harga 0, bertanda harga belum ditetapkan");
    await jalankan("Gudang menambah barang tanpa isian jenis", () => buatDataInduk("barang", formulir({ kode: `${K}-G2`, nama: `${K} Tali`, satuan: "pcs" })));
    pastikan((await baca(`${K}-G2`))?.jenis === "BARANG", "tanpa isian jenis, server memakai BARANG");
    await harusDitolak("Gudang menambah jasa", () => buatDataInduk("barang", formulir({ kode: `${K}-G3`, nama: `${K} Jasa`, jenis: "JASA", satuan: "pcs" })), PESAN_JASA_DITOLAK);
    pastikan(!(await baca(`${K}-G3`)), "jasa dari Gudang tidak tersimpan");
    for (const kolom of ["akunPendapatanId", "akunPersediaanId", "akunHppId", "akunBebanId"]) {
      await harusDitolak(`Gudang mengirim ${kolom} berisi akun`, () => buatDataInduk("barang", formulir({ kode: `${K}-A`, nama: "x", jenis: "BARANG", [kolom]: akunId })), PESAN_AKUN_BARANG_DITOLAK);
      await harusDitolak(`Gudang mengirim ${kolom} kosong`, () => buatDataInduk("barang", formulir({ kode: `${K}-A`, nama: "x", jenis: "BARANG", [kolom]: "" })), PESAN_AKUN_BARANG_DITOLAK);
    }
    pastikan(!(await baca(`${K}-A`)), "barang berisian akun khusus tidak tersimpan");

    await harusDitolak("Gudang mengubah barang", () => ubahDataInduk("barang", g1.id, formulir({ kode: g1.kode, nama: `${K} Lakban diubah`, jenis: "BARANG", perusahaanId: "utama", satuan: "roll" })), PESAN_BARANG_HANYA_TAMBAH);
    pastikan((await baca(g1.kode))?.nama === `${K} Lakban`, "nama barang tidak berubah");
    await harusDitolak("Gudang menghapus barang", () => hapusDataInduk("barang", g1.id), PESAN_BARANG_HANYA_TAMBAH);
    pastikan(!!(await baca(g1.kode)), "barang masih ada");

    // Kategori Barang tetap urusan Gudang juga
    await jalankan("Gudang menambah kategori barang", () => buatDataInduk("kelompok-barang", formulir({ nama: `${K} Kategori` })));
    const kel = await db.kelompokBarang.findFirstOrThrow({ where: { nama: `${K} Kategori` } });
    dibuat.kelompokId = kel.id;
    await jalankan("Gudang mengubah kategori barang", () => ubahDataInduk("kelompok-barang", kel.id, formulir({ nama: `${K} Kategori 2` })));
    pastikan((await db.kelompokBarang.findUniqueOrThrow({ where: { id: kel.id } })).nama === `${K} Kategori 2`, "kategori barang berubah");
  });
}

async function ujiTandaHarga() {
  const g1 = (await baca(`${K}-G1`))!;
  await sebagai("superadmin", () => jalankan("Superadmin mengubah warna tanpa mengisi harga", () => ubahDataInduk("barang", g1.id, isianUbah(g1, { warna: "Coklat" }))));
  let b = (await baca(g1.kode))!;
  pastikan(b.warna === "Coklat" && b.hargaBelumDitetapkan, "warna tersimpan, tanda harga belum ditetapkan tetap");
  await sebagai("superadmin", () => jalankan("Superadmin menetapkan harga jual", () => ubahDataInduk("barang", g1.id, isianUbah(g1, { warna: "Coklat", hargaJual: 15000 }))));
  b = (await baca(g1.kode))!;
  pastikan(D(b.hargaJual).eq(15000) && !b.hargaBelumDitetapkan, "harga jual 15 rb tersimpan, tanda hilang");

  const g2 = (await baca(`${K}-G2`))!;
  await sebagai("owner", () => jalankan("Pemilik menetapkan harga beli", () => ubahDataInduk("barang", g2.id, isianUbah(g2, { hargaBeli: 4000 }))));
  b = (await baca(g2.kode))!;
  pastikan(D(b.hargaBeli).eq(4000) && !b.hargaBelumDitetapkan, "harga beli 4 rb tersimpan oleh Pemilik, tanda hilang");

  await sebagai("admin", () => jalankan("Admin mengubah barang (alur Admin tetap)", () => ubahDataInduk("barang", g2.id, isianUbah(g2, { nama: `${K} Tali diubah Admin`, hargaBeli: 4000 }))));
  pastikan((await baca(g2.kode))?.nama === `${K} Tali diubah Admin`, "Admin tetap bisa mengubah barang");
}

async function ujiGantiJenis(akunId: string) {
  const gudang = await db.gudang.create({ data: { kode: `${K}-GD`, nama: `Gudang ${K}` } });
  dibuat.gudangId = gudang.id;
  const [berstok, berdokumen, polos, jasaPolos] = await Promise.all([
    db.barang.create({ data: { kode: `${K}-S`, nama: `${K} Berstok`, jenis: "BARANG", satuan: "pcs", perusahaanId: "utama" } }),
    db.barang.create({ data: { kode: `${K}-D`, nama: `${K} Berdokumen`, jenis: "BARANG", satuan: "pcs", perusahaanId: "utama" } }),
    db.barang.create({ data: { kode: `${K}-P`, nama: `${K} Polos`, jenis: "BARANG", satuan: "pcs", perusahaanId: "utama" } }),
    db.barang.create({ data: { kode: `${K}-J`, nama: `${K} Jasa polos`, jenis: "JASA", satuan: "pcs", perusahaanId: "utama" } }),
  ]);
  await db.stokBarang.create({ data: { barangId: berstok.id, gudangId: gudang.id, jumlah: D(2) } });
  const ps = await db.penyesuaianPersediaan.create({
    data: { nomor: `PS-${K}`, gudangId: gudang.id, akunLawanId: akunId, keterangan: K, baris: { create: [{ barangId: berdokumen.id, jumlahSebelum: D(0), jumlahSesudah: D(0), hargaSatuan: D(0) }] } },
  });
  dibuat.penyesuaianId = ps.id;

  await sebagai("superadmin", async () => {
    await harusDitolak("Superadmin mengganti jenis barang berstok", () => ubahDataInduk("barang", berstok.id, isianUbah(berstok, { jenis: "JASA" })), "sudah dipakai (stok)");
    await harusDitolak("Superadmin mengganti jenis barang yang dipakai dokumen", () => ubahDataInduk("barang", berdokumen.id, isianUbah(berdokumen, { jenis: "JASA" })), "penyesuaian stok");
  });
  await sebagai("admin", () => harusDitolak("Admin mengganti jenis barang berstok", () => ubahDataInduk("barang", berstok.id, isianUbah(berstok, { jenis: "JASA" })), "tidak bisa diganti"));
  pastikan((await baca(berstok.kode))?.jenis === "BARANG" && (await baca(berdokumen.kode))?.jenis === "BARANG", "jenis kedua barang tetap BARANG");
  await sebagai("superadmin", async () => {
    await jalankan("Superadmin mengubah nama barang berstok tanpa ganti jenis", () => ubahDataInduk("barang", berstok.id, isianUbah(berstok, { nama: `${K} Berstok 2` })));
    await jalankan("Superadmin mengganti jenis barang yang belum dipakai", () => ubahDataInduk("barang", polos.id, isianUbah(polos, { jenis: "JASA" })));
    await jalankan("Superadmin mengganti jenis jasa yang belum dipakai", () => ubahDataInduk("barang", jasaPolos.id, isianUbah(jasaPolos, { jenis: "BARANG" })));
  });
  pastikan((await baca(berstok.kode))?.nama === `${K} Berstok 2`, "barang berstok tetap bisa diubah kolom lainnya");
  pastikan((await baca(polos.kode))?.jenis === "JASA" && (await baca(jasaPolos.kode))?.jenis === "BARANG", "item yang belum dipakai bisa ganti jenis");
}

// laci tambah barang tidak punya isian Kode: kode kosong diisi server (BRG-nnn untuk barang, JSA-nnn untuk jasa)
async function ujiKodeOtomatis() {
  const angkaTerbesar = async (awalan: string) => {
    const semua = await db.barang.findMany({ where: { kode: { startsWith: awalan } }, select: { kode: true } });
    return Math.max(0, ...semua.map((b) => b.kode.slice(awalan.length)).filter((a) => /^\d{1,9}$/.test(a)).map(Number));
  };
  for (const [peran, jenis, awalan] of [["superadmin", "BARANG", "BRG-"], ["owner", "JASA", "JSA-"], ["gudang", "BARANG", "BRG-"]] as const) {
    const sebelum = await angkaTerbesar(awalan);
    const nama = `${K} Otomatis ${peran}`;
    await sebagai(peran, () =>
      jalankan(`${peran} menambah ${jenis} tanpa kode`, () => buatDataInduk("barang", formulir({ kode: "", nama, jenis, satuan: "pcs", ...(peran === "gudang" ? {} : { perusahaanId: jenis === "JASA" ? "" : "utama" }) }))),
    );
    const b = await db.barang.findFirst({ where: { nama }, select: { id: true, kode: true } });
    pastikan(b?.kode === `${awalan}${String(sebelum + 1).padStart(3, "0")}`, `kode otomatis ${b?.kode} (sebelumnya terbesar ${awalan}${sebelum})`);
    if (b) dibuat.otomatisId.push(b.id);
  }
}

async function bersihkan() {
  await db.$transaction([
    db.barisPenyesuaianPersediaan.deleteMany({ where: { penyesuaianId: dibuat.penyesuaianId } }),
    db.penyesuaianPersediaan.deleteMany({ where: { id: dibuat.penyesuaianId } }),
    db.stokBarang.deleteMany({ where: { barang: { kode: { startsWith: K } } } }),
    db.riwayatHargaBarang.deleteMany({ where: { barang: { kode: { startsWith: K } } } }),
    db.pengajuanPerubahan.deleteMany({ where: { barang: { kode: { startsWith: K } } } }),
    db.riwayatHargaBarang.deleteMany({ where: { barangId: { in: dibuat.otomatisId } } }),
    db.barang.deleteMany({ where: { OR: [{ kode: { startsWith: K } }, { id: { in: dibuat.otomatisId } }] } }),
    db.gudang.deleteMany({ where: { kode: `${K}-GD` } }),
    db.kelompokBarang.deleteMany({ where: { nama: { startsWith: K } } }),
  ]);
}

async function main() {
  const akun = await db.akun.findFirstOrThrow({ where: { kelompok: false, jenis: "PENDAPATAN", perusahaanId: null } });
  const modal = await db.akun.findFirstOrThrow({ where: { kelompok: false, jenis: "MODAL" } });
  try {
    console.log("=== 1. Gudang hanya menambah barang fisik ===");
    await ujiGudang(akun.id);
    console.log("=== 2. Tanda harga belum ditetapkan ===");
    await ujiTandaHarga();
    console.log("=== 3. Ganti jenis Barang/Jasa ===");
    await ujiGantiJenis(modal.id);
    console.log("=== 4. Kode otomatis dari laci tambah ===");
    await ujiKodeOtomatis();
    console.log("SEMUA LULUS");
  } finally {
    await bersihkan();
    await db.$disconnect();
  }
}

main().catch(async (e) => {
  console.error(e);
  process.exit(1);
});
