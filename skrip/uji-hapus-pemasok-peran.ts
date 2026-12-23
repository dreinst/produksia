import "dotenv/config";
process.env.UJI_TANPA_SESI = "1";
import { db } from "../src/lib/db";
import { buatDataInduk, hapusDataInduk, hapusDataIndukFormulir, ubahDataInduk } from "../src/lib/aksi/dataInduk";
import { DAFTAR_PERAN, HAK_TERTINGGI_SAJA, hitungHak, hitungHakPengguna, peranTertinggi } from "../src/lib/hakAkses";
import { kotakMatriks } from "../src/lib/matriksHakAkses";
import { PILIH_PEMASOK, tandaPemasok } from "../src/lib/pemasok";
import type { PeranPengguna } from "../src/prisma-klien/enums";
import { formulir, harusDitolak, jalankan, pastikan, sebagai } from "./bantuan";
import { AWALAN, bersihkanPemasokUji } from "./data-uji-pemasok";

/*
 * Hapus pemasok hanya untuk Superadmin dan Pemilik, dengan baris HakAksesPeran yang ada di basis data (jadi bisa dijalankan
 * di salinan produksi) dan dengan baris izin nyasar. Tidak bergantung pada nama pengguna seed.
 *  1. Kunci hak.  2. Aksi hapus langsung oleh 10 peran.  3. Admin dan Kasir tetap bisa menambah dan mengubah, dan mengubah
 *     tidak bisa dipakai untuk menghapus pemasok atau barangnya.
 */
const HAK = "pemasok.hapus";
const muat = (id: string) => db.pemasok.findUniqueOrThrow({ where: { id }, select: { ...PILIH_PEMASOK, barang: { select: { id: true }, orderBy: { id: "asc" } } } });
const buat = async (nama: string) => {
  const { id } = await db.pemasok.create({ data: { kode: `${AWALAN}-${nama}`, nama: `${AWALAN} ${nama}`, alias: { create: [{ nama: `${AWALAN} ${nama} lain`, kunci: `${AWALAN.toLowerCase()} ${nama.toLowerCase()} lain` }] } } });
  await db.barangPemasok.createMany({ data: [1, 2].map((i) => ({ pemasokId: id, nama: `Barang ${i}`, kategori: "Produksi", namaAcara: "x", kunciSumber: `${AWALAN}|${nama}|${i}` })) });
  return id;
};
const isianHapus = async (id: string) => formulir({ tanda: tandaPemasok(await muat(id)), jumlahBarang: "2" });

async function main() {
  await bersihkanPemasokUji();
  const izinAwal = await db.hakAksesPeran.findMany({ where: { hak: HAK } });
  try {
    const pengguna = {} as Record<PeranPengguna, string>;
    for (const peran of DAFTAR_PERAN) {
      const p = (await db.pengguna.findFirst({ where: { peran, aktif: true }, orderBy: { namaPengguna: "asc" } }))
        ?? (await db.pengguna.create({ data: { nama: `${AWALAN} ${peran}`, namaPengguna: `ujsp-${peran.toLowerCase()}`, kataSandiHash: "-", peran } }));
      pengguna[peran] = p.namaPengguna;
    }

    console.log("=== 1. Kunci hak ===");
    const izin = [{ hak: HAK, boleh: true }];
    pastikan(DAFTAR_PERAN.filter((p) => hitungHak(p, izin).includes(HAK)).join() === "SUPERADMIN,PEMILIK", "hanya Superadmin dan Pemilik, walau ada baris izin untuk peran lain");
    pastikan(HAK_TERTINGGI_SAJA.every((h) => !hitungHak("ADMIN", [{ hak: h, boleh: true }]).includes(h)), "baris izin untuk hak tertinggi mana pun tidak berlaku bagi Admin");
    pastikan(!hitungHakPengguna("KASIR", ["ADMIN", "PEMILIK", "SUPERADMIN"], []).includes(HAK), "tidak bisa didapat lewat peran tambahan");
    pastikan(!kotakMatriks().includes(HAK), "terkunci di matriks Hak Akses");

    for (const nyasar of [false, true]) {
      console.log(`=== 2. Aksi hapus langsung, ${nyasar ? "dengan baris izin nyasar" : "dengan hak akses yang tersimpan"} ===`);
      if (nyasar) for (const peran of DAFTAR_PERAN) await db.hakAksesPeran.upsert({ where: { peran_hak: { peran, hak: HAK } }, create: { peran, hak: HAK, boleh: true }, update: { boleh: true } });
      for (const peran of DAFTAR_PERAN) {
        const id = await buat(peran), data = await isianHapus(id);
        await sebagai(pengguna[peran], async () => {
          if (peranTertinggi(peran)) return jalankan(`${peran} menghapus`, () => hapusDataInduk("pemasok", id, data));
          await harusDitolak(`${peran} menghapus`, () => hapusDataInduk("pemasok", id, data), "tidak punya hak");
          const lewatFormulir = await hapusDataIndukFormulir("pemasok", id, undefined, data);
          pastikan(lewatFormulir.galat?.includes("tidak punya hak"), `${peran} lewat formulir ditolak`);
        });
        const sisa = await db.pemasok.count({ where: { id } }), barang = await db.barangPemasok.count({ where: { pemasokId: id } });
        pastikan(peranTertinggi(peran) ? sisa + barang === 0 : sisa === 1 && barang === 2, `${peran}: ${sisa} pemasok dan ${barang} barang tersisa`);
        await db.pemasok.deleteMany({ where: { id } });
      }
    }

    console.log("=== 3. Tambah dan ubah ===");
    for (const peran of ["ADMIN", "KASIR"] as const) await sebagai(pengguna[peran], async () => {
      await jalankan(`${peran} menambah`, () => buatDataInduk("pemasok", formulir({ nama: `${AWALAN} baru ${peran}` })));
      pastikan((await db.pemasok.count({ where: { nama: `${AWALAN} baru ${peran}` } })) === 1, `${peran}: pemasok baru tersimpan`);
      const id = await buat(`Ubah${peran}`), awal = await muat(id);
      const isian = (p: typeof awal, ganti: Record<string, string> = {}) => formulir({ kode: p.kode, nama: p.nama, usaha: "", bidang: "", kontak: "", telepon: "", alamat: "", mataUangId: "", tanda: tandaPemasok(p), ...ganti });
      await harusDitolak(`${peran} mengosongkan nama`, () => ubahDataInduk("pemasok", id, isian(awal, { nama: " " })), "Nama wajib diisi");
      // semua nama lain dilepas, nama diganti, dan isian hapus diselundupkan ke aksi ubah
      await jalankan(`${peran} mengubah dan melepas semua nama lain`, () => ubahDataInduk("pemasok", id, isian(awal, { nama: `${AWALAN} ganti ${peran}`, id: "x", jumlahBarang: "2", hapus: "1", barang: "" })));
      const p = await muat(id);
      pastikan(p.nama === `${AWALAN} ganti ${peran}` && p.alias.map((a) => a.nama).join() === awal.nama && JSON.stringify(p.barang) === JSON.stringify(awal.barang), `${peran}: pemasok dan 2 barangnya tetap ada, nama lama tercatat sebagai nama lain`);
      await jalankan(`${peran} melepas nama lama`, () => ubahDataInduk("pemasok", id, isian(p)));
      const akhir = await muat(id);
      pastikan(akhir.alias.length === 0 && JSON.stringify(akhir.barang) === JSON.stringify(awal.barang), `${peran}: sesudah nama lama dilepas pun pemasok dan barangnya tetap ada`);
      const log = await db.logAktivitas.findMany({ where: { modul: "pemasok", entitasId: id } });
      pastikan(log.length === 2 && log.every((l) => l.aksi === "UBAH") && log.some((l) => l.keterangan?.includes(`${awal.nama} menjadi`)), `${peran}: pergantian nama dan pelepasan tercatat di log`);
      await harusDitolak(`${peran} mengambil nama pemasok lain`, () => ubahDataInduk("pemasok", id, isian(akhir, { nama: `${AWALAN} baru ${peran}` })), "sudah dipakai pemasok");
    });
    console.log("\n=== DONE, hapus pemasok hanya Superadmin dan Pemilik ===");
  } finally {
    await db.hakAksesPeran.deleteMany({ where: { hak: HAK } });
    if (izinAwal.length) await db.hakAksesPeran.createMany({ data: izinAwal });
    await db.pengguna.deleteMany({ where: { namaPengguna: { startsWith: "ujsp-" } } });
    await bersihkanPemasokUji();
  }
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; }).finally(() => db.$disconnect());
