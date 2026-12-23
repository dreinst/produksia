import { db } from "../src/lib/db";

/* Data karangan untuk uji-satukan-pemasok.ts dan asap-pemasok.ts. Awalan UJSP; dibersihkan di awal dan akhir. */
export const AWALAN = "UJSP";
/** NET karangan: tidak boleh muncul di daftar pemasok, log, atau respons peran selain Superadmin dan Pemilik. */
export const NET_RAHASIA = ["717171", "727272", "737373", "747474"].flatMap((a) => [a, Number(a).toLocaleString("id-ID"), Number(a).toLocaleString("en-US")]);

export async function bersihkanPemasokUji() {
  const awal = { startsWith: AWALAN };
  await db.pesananWaPemasok.deleteMany({ where: { chat: awal } });
  await db.pembayaranPembelian.deleteMany({ where: { nomor: awal } });
  await db.fakturPembelian.deleteMany({ where: { nomor: awal } });
  await db.pesananPembelian.deleteMany({ where: { nomor: awal } });
  await db.barisAnggaranProyek.deleteMany({ where: { proyek: { kode: awal } } });
  await db.proyek.deleteMany({ where: { kode: awal } });
  await db.kategoriAnggaran.deleteMany({ where: { namaKunci: { startsWith: AWALAN.toLowerCase() } } });
  await db.logAktivitas.deleteMany({ where: { modul: "pemasok", OR: [{ nomor: awal }, { keterangan: { contains: AWALAN } }] } });
  for (const p of await db.penyatuanPemasok.findMany()) if (JSON.stringify(p.isi).includes(AWALAN)) {
    await db.logAktivitas.deleteMany({ where: { meta: { path: ["penyatuanId"], equals: p.id } } });
    await db.penyatuanPemasok.delete({ where: { id: p.id } });
  }
  await db.pemasok.deleteMany({ where: { OR: [{ kode: awal }, { nama: awal }] } });
}

export async function isiPemasokUji() {
  const buat = (n: number, nama: string, telepon: string | null = null) => db.pemasok.create({ data: { kode: `${AWALAN}-${n}`, nama: `${AWALAN} ${nama}`, telepon } });
  // spasi ganda dan huruf besar disengaja: pencocokan nama memakai kunciNamaPemasok
  const trans = await buat(1, "OMEGA + Trans", "0811"), omega = await buat(2, "omega"), panel = await buat(3, "Panel Omega"), delta = await buat(4, "Delta");
  const proyek = await db.proyek.create({ data: { kode: `${AWALAN}-P`, nama: `${AWALAN} Proyek`, perusahaanId: "utama" } });
  const kategori = await db.kategoriAnggaran.create({ data: { nama: `${AWALAN} Produksi`, namaKunci: `${AWALAN.toLowerCase()} produksi`, urutan: 1000 } });
  await db.barisAnggaranProyek.create({ data: { proyekId: proyek.id, kategoriId: kategori.id, deskripsi: "Baris tim ujsp", vendor: panel.nama, rencana: 747474 } });
  const b = (pemasokId: string, kunci: string, nama: string, net: number, bersama = false) => ({ pemasokId, nama, kategori: "Produksi", jumlah: 1, net, netSatuan: net, namaAcara: `${AWALAN} Acara`, kunciSumber: `${AWALAN}|${kunci}`, bersama, tertulisDiRab: "UJSP asli" });
  await db.barangPemasok.createMany({ data: [
    b(omega.id, "1", "Megatron ujsp", 717171, true), b(trans.id, "1", "Megatron ujsp", 717171), // satu baris RAB, dua nama vendor yang sama
    b(omega.id, "2", "Rigging ujsp", 727272, true), b(panel.id, "2", "Rigging ujsp", 727272, true), b(delta.id, "2", "Rigging ujsp", 727272, true),
    b(panel.id, "3", "Kabel ujsp", 737373), b(delta.id, "4", "Pasang layarujsp", 737373),
  ] });
  const akun = await db.akun.findFirstOrThrow({ where: { kasBank: true, kelompok: false } });
  await db.pesananPembelian.create({ data: { nomor: `${AWALAN}-PO`, pemasokId: trans.id } });
  const faktur = await db.fakturPembelian.create({ data: { nomor: `${AWALAN}-FB`, pemasokId: panel.id } });
  await db.pembayaranPembelian.create({ data: { nomor: `${AWALAN}-BB`, pemasokId: panel.id, fakturId: faktur.id, akunId: akun.id, jumlah: 1 } });
  await db.pesananWaPemasok.create({ data: { periode: "UJSP-0", chat: `${AWALAN}h0`, urutan: 1, vendor: trans.nama, diSheet: true, pemasokId: trans.id, barang: "pesananrahasiaujsp" } });
  return { omega: omega.id, trans: trans.id, panel: panel.id, delta: delta.id };
}
