import type { Prisma } from "../src/prisma-klien/client";
import { db } from "../src/lib/db";
import { formulir } from "./bantuan";
import type { IsiAcuan } from "../src/lib/acuanEvent";
import type { IsiContohRab } from "../src/lib/tabelRab";

/*
 * Data buatan untuk uji acuan event (uji-acuan-event.ts, uji-persetujuan-acuan.ts, dan asap-acuan-event.ts). Semua angka karangan dan sengaja
 * ganjil supaya mudah dicari di respons mentah. Awalan UJAE; dibersihkan di awal dan akhir.
 */
export const AWALAN = "UJAE";
export const JENIS_UJI = "ujae-lari";

const sebaran = (terendah: number, median: number, tertinggi: number, jumlahData: number) => ({ terendah, median, tertinggi, jumlahData });
export const ACUAN_UJI: IsiAcuan = {
  jenis: JENIS_UJI, nama: `${AWALAN} Lari`, jumlahContoh: 2, contohDenganNet: ["a", "b"], kelayakan: "uji", peringatan: ["Peringatan uji Rp7.700.013 tidak boleh terkirim"],
  proyek: [
    { kunci: "a", nama: `${AWALAN} Acara A`, tanggal: "2026-01-01", skala: { peserta: 1000, hari: 2, titik: 10 }, totalNet: 77000171, tanda: null },
    { kunci: "b", nama: `${AWALAN} Acara B`, tanggal: null, skala: { peserta: null, hari: null, titik: null }, totalNet: null, tanda: null },
  ],
  kebutuhan: [
    { nama: "Barikade uji", kategori: `${AWALAN} Produksi`, satuan: "unit", cara: "per satuan", sifat: "wajib", frekuensi: { teks: "2 dari 2 acara" }, jumlah: { pendorong: "titik", nilai: 10 }, hargaNet: sebaran(70013, 71027, 72041, 2), biayaNet: { ...sebaran(1, 1, 1, 1), pendorong: "tetap", nilai: 1 }, vendor: [{ nama: `${AWALAN} Vendor Satu`, proyek: ["a"], internal: false }] },
    { nama: "Izin uji", kategori: `${AWALAN} Izin`, satuan: "paket", cara: "per acara", sifat: "sering", frekuensi: { teks: "1 dari 2 acara" }, biayaNet: { ...sebaran(500000, 1000000, 3000000, 2), pendorong: "hari", nilai: 700031 }, vendor: [] },
    { nama: "Medis uji", kategori: `${AWALAN} Izin`, satuan: null, cara: "per acara", sifat: "wajib", frekuensi: { teks: "2 dari 2 acara" }, vendor: [] },
    { nama: "Medali uji", kategori: `${AWALAN} Produksi`, satuan: "pcs", cara: "per acara", sifat: "sering", frekuensi: { teks: "1 dari 2 acara" }, jumlah: { pendorong: "peserta", nilai: 1 }, vendor: [] },
    { nama: "Balon uji", kategori: `${AWALAN} Produksi`, satuan: "unit", cara: "per satuan", sifat: "opsional", frekuensi: { teks: "1 dari 2 acara" }, jumlah: { pendorong: "tetap", nilai: 3 }, hargaNet: sebaran(90007, 90007, 90007, 1), vendor: [] },
  ],
  timeline: [
    { tahap: "Izin keramaian uji", hMulai: -30, hSelesai: -30, jam: null, penanggungJawab: null, dasar: "fakta", proyek: "a" },
    { tahap: "Bongkar uji", hMulai: 1, hSelesai: 2, jam: "08.00", penanggungJawab: "Kapten", dasar: "usulan", proyek: null },
  ],
  kru: [{ peran: "Kru uji", jumlah: { a: 12 } }],
  ceklis: [{ teks: "Ceklis uji", dasar: "usulan" }],
};
/** Teks harga yang tidak boleh muncul di respons peran tanpa NET (angka mentah dan yang sudah diformat). */
/** Id cuid bisa memuat deretan angka yang kebetulan sama dengan harga uji, jadi dibuang sebelum harga dicari di respons. */
export const tanpaId = (teks: string) => teks.replace(/\bc[a-z0-9]{24}\b/g, "[id]");
export const HARGA_RAHASIA = ["70013", "71027", "72041", "90007", "700031", "1400062", "2100093", "7700013", "77000171", "616161", "626262", "636363", "646464"].flatMap((a) => [a, Number(a).toLocaleString("id-ID"), Number(a).toLocaleString("en-US")]);

export const formRancangan = (nama = `${AWALAN} Rancangan`) => formulir({ jenis: JENIS_UJI, nama, peserta: 1000, hari: 2, titik: 5, tanggalAcara: "2027-05-09" });

/** RAB contoh karangan: empat barang, satu tanpa NET, satu ber-NET 0 yang sudah menjadi null, dan satu yang perlu dicek. */
export const KUNCI_CONTOH = "ujae-contoh";
const barang = (deskripsi: string, qty: number, satuan: string, freq: number, satuanFreq: string, netSatuan: number | null, jualLama: number | null, lain: Partial<IsiContohRab["bagian"][number]["barang"][number]> = {}) => ({ deskripsi, ukuran: "", qty, satuan, freq, satuanFreq, vendor: "", kategori: `${AWALAN} Produksi`, catatan: "", netSatuan, jualLama, cek: "", ...lain });
export const CONTOH_UJI: IsiContohRab = {
  bagian: [
    { judul: "Area start uji", barang: [barang("Gerbang rigging uji", 2, "Unit", 3, "Hari", 616161, 646464, { ukuran: "6*4 M", vendor: `${AWALAN} Vendor Satu`, cek: "NET sel uji 7700013 perlu dicek" }), barang("Medali finisher uji", 1000, "Pcs", 1, "Event", 70013, 90007)] },
    { judul: "Kru uji", barang: [barang("Marshal rute uji", 12, "Orang", 2.5, "Hari", 71027, null, { kategori: `${AWALAN} Kru`, catatan: "Isi: 10 rute, 2 cadangan" }), barang("Medis siaga uji", 1, "Paket", 1, "Event", null, null)] },
  ],
};
export async function isiContohUji() {
  const dasar = { jenis: JENIS_UJI, tanggal: "2026-03", peserta: 1000, hari: 3, titik: 10, sidik: "uji" };
  await db.contohRab.create({ data: { ...dasar, kunci: KUNCI_CONTOH, nama: `${AWALAN} RAB Contoh`, jumlahBarang: 4, barangBerNet: 3, tanda: "Tanda uji rahasia", isi: CONTOH_UJI } });
}
export const formTabel = (contoh: string, nama = `${AWALAN} Tabel`) => formulir({ jenis: JENIS_UJI, contoh, nama, peserta: 500, hari: 2, titik: 5, tanggalAcara: "2027-05-09" });

export async function bersihkanAcuanUji() {
  const proyek = (await db.proyek.findMany({ where: { kode: { startsWith: AWALAN } }, select: { id: true } })).map((p) => p.id);
  // potret persetujuan sengaja tidak bisa dihapus (trigger); hanya pembersih data uji ini yang mematikannya sebentar
  await db.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`ALTER TABLE "PersetujuanRancangan" DISABLE TRIGGER "persetujuan_rancangan_tetap"`);
    await tx.persetujuanRancangan.deleteMany({ where: { rancangan: { jenis: JENIS_UJI } } });
    await tx.$executeRawUnsafe(`ALTER TABLE "PersetujuanRancangan" ENABLE TRIGGER "persetujuan_rancangan_tetap"`);
  });
  await db.notifikasi.deleteMany({ where: { judul: { contains: AWALAN } } });
  await db.rancanganEvent.deleteMany({ where: { jenis: JENIS_UJI } });
  await db.contohRab.deleteMany({ where: { kunci: { startsWith: KUNCI_CONTOH } } });
  await db.acuanEvent.deleteMany({ where: { jenis: JENIS_UJI } });
  await db.pemasok.deleteMany({ where: { kode: { startsWith: AWALAN } } });
  await db.logAktivitas.deleteMany({ where: { OR: [{ nomor: { startsWith: AWALAN } }, { entitasId: { in: proyek } }] } });
  await db.barisAnggaranProyek.deleteMany({ where: { proyekId: { in: proyek } } });
  await db.proyek.deleteMany({ where: { id: { in: proyek } } });
  await db.kategoriAnggaran.deleteMany({ where: { namaKunci: { startsWith: AWALAN.toLowerCase() } } });
}

export async function isiAcuanUji() {
  await db.acuanEvent.create({ data: { jenis: JENIS_UJI, nama: ACUAN_UJI.nama, jumlahContoh: 2, contohDenganNet: 1, isi: ACUAN_UJI as unknown as Prisma.InputJsonValue, sidik: "uji" } });
  const proyek = await db.proyek.create({ data: { kode: `${AWALAN}-01`, nama: `${AWALAN} Proyek`, perusahaanId: "utama" } });
  const batal = await db.proyek.create({ data: { kode: `${AWALAN}-02`, nama: `${AWALAN} Proyek Batal`, perusahaanId: "utama", status: "BATAL" } });
  const lain = await db.proyek.create({ data: { kode: `${AWALAN}-03`, nama: `${AWALAN} Proyek Lain`, perusahaanId: "tapussa" } });
  const [satu, dua] = await Promise.all([1, 2].map((n) => db.pemasok.create({ data: { kode: `${AWALAN}-V${n}`, nama: `${AWALAN} Vendor ${n === 1 ? "Satu" : "Dua"}` } })));
  const kategori = await db.kategoriAnggaran.create({ data: { nama: `${AWALAN} Produksi`, namaKunci: `${AWALAN.toLowerCase()} produksi`, urutan: 1000 } });
  // satu baris anggaran hasil impor (tertaut ke BarangPemasok) dan satu yang diisi tim di aplikasi
  const impor = await db.barisAnggaranProyek.create({ data: { proyekId: proyek.id, kategoriId: kategori.id, deskripsi: "Layar ledujae impor", vendor: satu.nama, rencana: 616161, kunciSumber: `uji:${AWALAN}|S!1` } });
  await db.barisAnggaranProyek.create({ data: { proyekId: proyek.id, kategoriId: kategori.id, deskripsi: "Layar ledujae isian tim", vendor: satu.nama.toUpperCase(), rencana: 626262, catatan: "NET satuan Rp 626.262" } });
  const dasar = { kategori: "Produksi", satuan: "unit", jumlah: 2, namaAcara: `${AWALAN} Acara A` };
  await db.barangPemasok.createMany({
    data: [
      { ...dasar, pemasokId: satu.id, nama: "Layar ledujae impor", netSatuan: 616161, net: 616161, kunciSumber: `${AWALAN}|S!1`, barisAnggaranId: impor.id, proyekId: proyek.id },
      { ...dasar, pemasokId: satu.id, nama: "Tenda uji", net: 636363, kunciSumber: `${AWALAN}|S!2`, bersama: true },
      { ...dasar, pemasokId: dua.id, nama: "Tenda uji", net: 636363, kunciSumber: `${AWALAN}|S!2`, bersama: true },
      { ...dasar, pemasokId: dua.id, nama: "Tiang ledujae 100%", net: 646464, kunciSumber: `${AWALAN}|S!3`, perluDicek: true },
    ],
  });
  return { proyekId: proyek.id, proyekBatalId: batal.id, proyekLainId: lain.id, vendorSatu: satu.id, vendorDua: dua.id };
}
