process.env.UJI_TANPA_SESI = "1";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { db } from "../src/lib/db";
import { aturPersetujuan, formulir, harusDitolak, jalankan, pastikan } from "./bantuan";
import { PESAN_HANYA_RUPIAH } from "../src/lib/mataUang";
import { buatFaktur, buatPengiriman } from "../src/lib/aksi/penjualan/pengirimanFaktur";
import { buatPenawaran, buatPesanan } from "../src/lib/aksi/penjualan/penawaranPesanan";
import { buatPenerimaan, buatUangMuka } from "../src/lib/aksi/penjualan/penerimaanUangMuka";
import { buatRetur } from "../src/lib/aksi/penjualan/retur";
import { buatFakturPembelian, buatPembayaranPembelian, buatPenerimaanBarang, buatPesananPembelian, buatReturPembelian } from "../src/lib/aksi/pembelian";
import { buatJurnalManual, buatKasKeluar, buatKasMasuk } from "../src/lib/aksi/jurnal";
import { buatPrive } from "../src/lib/aksi/prive";
import { buatSetoranPph21 } from "../src/lib/aksi/setoranPph21";
import { buatDataInduk, ubahDataInduk } from "../src/lib/aksi/dataInduk";
import { konversiLeadKePelanggan } from "../src/lib/aksi/crm";
import { ajukanDokumen, setujuiDokumen } from "../src/lib/aksi/persetujuan";
import { hapusDokumen } from "../src/lib/aksi/hapusDokumen";
import { periksaSinkron } from "../src/lib/sinkron";
import { TAUTAN_PENGATURAN } from "../src/lib/menu";
import { ambilKonfigurasiEntitas } from "../src/lib/konfigurasiDataInduk";

const KODE = "UJIRP";
const berkasSumber = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.name === "prisma-klien" ? [] : e.isDirectory() ? berkasSumber(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []));

async function bersihkan() {
  aturPersetujuan(false);
  const pelanggan = { pelanggan: { kode: { startsWith: KODE } } }, pemasok = { pemasok: { nama: { startsWith: KODE } } };
  for (const d of await db.penerimaanPenjualan.findMany({ where: pelanggan })) await jalankan("bersih", () => hapusDokumen("penerimaan", d.id));
  for (const d of await db.fakturPenjualan.findMany({ where: pelanggan })) await jalankan("bersih", () => hapusDokumen("faktur", d.id));
  for (const d of await db.pesananPenjualan.findMany({ where: pelanggan })) await jalankan("bersih", () => hapusDokumen("pesanan", d.id));
  for (const d of await db.pembayaranPembelian.findMany({ where: pemasok })) await jalankan("bersih", () => hapusDokumen("pembayaran", d.id));
  for (const d of await db.fakturPembelian.findMany({ where: pemasok })) await jalankan("bersih", () => hapusDokumen("fakturPembelian", d.id));
  for (const d of await db.pesananPembelian.findMany({ where: pemasok })) await jalankan("bersih", () => hapusDokumen("pesananPembelian", d.id));
  await db.barisJurnal.deleteMany({ where: { jurnal: { nomor: { startsWith: KODE } } } });
  await db.jurnal.deleteMany({ where: { nomor: { startsWith: KODE } } });
  await db.pelanggan.deleteMany({ where: { kode: { startsWith: KODE } } });
  await db.pemasok.deleteMany({ where: { nama: { startsWith: KODE } } });
  await db.barang.deleteMany({ where: { kode: { startsWith: KODE } } });
  await db.kursMataUang.deleteMany({ where: { mataUang: { kode: "XUR" } } });
  await db.mataUang.deleteMany({ where: { kode: "XUR" } });
}

async function main() {
  await bersihkan();
  const idr = await db.mataUang.upsert({ where: { kode: "IDR" }, create: { kode: "IDR", nama: "Rupiah Indonesia", simbol: "Rp", desimal: 0, fungsional: true }, update: {} });
  const asing = await db.mataUang.create({ data: { kode: "XUR", nama: "Uji Asing", simbol: "X", desimal: 2, fungsional: false } });
  await db.kursMataUang.create({ data: { mataUangId: asing.id, tanggal: new Date(Date.UTC(2020, 0, 1)), kurs: 15_000 } });

  console.log("=== 1. Setiap jalur masuk menolak mata uang atau kurs lain ===");
  const jalur: Record<string, (f: FormData) => Promise<unknown>> = {
    penawaran: buatPenawaran, pesanan: buatPesanan, "surat jalan": buatPengiriman, "faktur penjualan": buatFaktur, penerimaan: buatPenerimaan, "retur penjualan": buatRetur, "uang muka": buatUangMuka,
    "pesanan pembelian": buatPesananPembelian, "terima barang": buatPenerimaanBarang, "faktur pembelian": buatFakturPembelian, "pembayaran pembelian": buatPembayaranPembelian, "retur pembelian": buatReturPembelian,
    "jurnal umum": buatJurnalManual, "kas masuk": buatKasMasuk, "kas keluar": buatKasKeluar, prive: buatPrive, "setoran PPh 21": buatSetoranPph21,
    "pelanggan baru": (f) => buatDataInduk("pelanggan", f), "pelanggan diubah": (f) => ubahDataInduk("pelanggan", "x", f), "pemasok baru": (f) => buatDataInduk("pemasok", f), "pemasok diubah": (f) => ubahDataInduk("pemasok", "x", f),
    "lead menjadi pelanggan": (f) => konversiLeadKePelanggan("x", f),
  };
  for (const [nama, aksi] of Object.entries(jalur)) {
    for (const [ket, isian] of [["id mata uang asing", { mataUangId: asing.id }], ["kode USD", { mataUang: "USD" }], ["kurs 15.000", { kurs: 15_000 }], ["kurs 0", { mataUangId: idr.id, kurs: 0 }], ["kurs bukan angka", { kurs: "abc" }]] as const) {
      await harusDitolak(`${nama}, ${ket}`, () => aksi(formulir(isian)), PESAN_HANYA_RUPIAH);
    }
  }

  console.log("=== 2. Rekanan lama bermata uang asing tetap ditagih dalam rupiah ===");
  await jalankan("pelanggan tanpa mata uang", () => buatDataInduk("pelanggan", formulir({ kode: `${KODE}-P`, nama: `${KODE} Pelanggan` })));
  await jalankan("pemasok tanpa mata uang", () => buatDataInduk("pemasok", formulir({ nama: `${KODE} Pemasok` })));
  const pelanggan = await db.pelanggan.update({ where: { kode: `${KODE}-P` }, data: { mataUangId: asing.id } });
  const pemasok = await db.pemasok.findFirstOrThrow({ where: { nama: `${KODE} Pemasok` } });
  await db.pemasok.update({ where: { id: pemasok.id }, data: { mataUangId: asing.id } });
  const jasa = await db.barang.create({ data: { kode: `${KODE}-J`, nama: `${KODE} Jasa`, jenis: "JASA", hargaJual: 1_000_000, hargaBeli: 0 } });
  const kas = await db.akun.findFirstOrThrow({ where: { kasBank: true, kelompok: false, perusahaanId: null } });
  const baris = [{ barangId: jasa.id, jumlah: 1, harga: 1_000_000 }];
  const faktur = async (tambahan: object) => {
    await jalankan("pesanan", () => buatPesanan(formulir({ pelangganId: pelanggan.id, baris })));
    const p = await db.pesananPenjualan.findFirstOrThrow({ where: { pelangganId: pelanggan.id }, orderBy: { nomor: "desc" } });
    await jalankan("faktur", () => buatFaktur(formulir({ pesananId: p.id, ppnPersen: 0, baris, ...tambahan })));
    return db.fakturPenjualan.findFirstOrThrow({ where: { pesananId: p.id }, include: { jurnal: { include: { baris: true } } } });
  };
  const f = await faktur({ mataUangId: idr.id, kurs: 1 });
  pastikan(f.mataUangId === null && Number(f.kurs) === 1 && f.nilaiAsli === null && Number(f.total) === 1_000_000, "faktur penjualan tersimpan dalam rupiah, kurs 1");
  pastikan(!!f.jurnal && f.jurnal.baris.length > 0 && f.jurnal.baris.every((b) => b.mataUangAsliId === null && b.kursAsli === null && b.nilaiAsli === null), "jurnal faktur tanpa jejak mata uang asing");
  await jalankan("penerimaan dengan kurs 1", () => buatPenerimaan(formulir({ fakturId: f.id, akunId: kas.id, jumlah: 1_000_000, kurs: "1.000000" })));
  await jalankan("pesanan pembelian", () => buatPesananPembelian(formulir({ pemasokId: pemasok.id, baris })));
  const po = await db.pesananPembelian.findFirstOrThrow({ where: { pemasokId: pemasok.id } });
  await jalankan("faktur pembelian", () => buatFakturPembelian(formulir({ pesananId: po.id, ppnPersen: 0, baris })));
  const fb = await db.fakturPembelian.findFirstOrThrow({ where: { pesananId: po.id } });
  pastikan(fb.mataUangId === null && Number(fb.kurs) === 1 && fb.nilaiAsli === null, "faktur pembelian tersimpan dalam rupiah, kurs 1");
  await jalankan("pembayaran pembelian", () => buatPembayaranPembelian(formulir({ fakturId: fb.id, akunId: kas.id, jumlah: 1_000_000 })));

  console.log("=== 3. Draf lama bermata uang asing tidak bisa disetujui ===");
  aturPersetujuan(true);
  const draf = await faktur({});
  await db.fakturPenjualan.update({ where: { id: draf.id }, data: { mataUangId: asing.id, kurs: 15_000, nilaiAsli: 66.67 } });
  await jalankan("ajukan", () => ajukanDokumen("faktur", draf.id));
  await harusDitolak("menyetujui faktur valas", () => setujuiDokumen("faktur", draf.id), "selain rupiah");
  await db.fakturPenjualan.update({ where: { id: draf.id }, data: { mataUangId: idr.id, kurs: 1, nilaiAsli: null } });
  await jalankan("menyetujui faktur yang sudah rupiah", () => setujuiDokumen("faktur", draf.id));
  aturPersetujuan(false);

  console.log("=== 4. Baris jurnal lama yang menyimpan mata uang asing tetap terbaca ===");
  const awal = await periksaSinkron(db);
  await db.jurnal.create({
    data: {
      nomor: `${KODE}-JU`, sumber: "SELISIH_KURS", keterangan: "Jurnal lama", perusahaanId: "utama",
      baris: { create: [{ akunId: kas.id, debit: 15_000, kredit: 0, mataUangAsliId: asing.id, kursAsli: 15_000, nilaiAsli: 1 }, { akunId: kas.id, debit: 0, kredit: 15_000, mataUangAsliId: asing.id, kursAsli: 15_000, nilaiAsli: 1 }] },
    },
  });
  const akhir = await periksaSinkron(db);
  pastikan(akhir.seimbang === awal.seimbang && Number(akhir.piutang.bukuBesar) === Number(awal.piutang.bukuBesar), "buku besar tetap seimbang dengan baris jurnal lama");

  console.log("=== 5. Tidak ada pilihan mata uang di layar ===");
  const sumber = berkasSumber(join(process.cwd(), "src"));
  const bocor = sumber.filter((b) => /name=(\{?["'`])(mataUangId|kurs)|nama: "(mataUangId|kurs|selisihKursId)"/.test(readFileSync(b, "utf8")));
  pastikan(bocor.length === 0, `tidak ada isian mata uang atau kurs di layar${bocor.length ? `: ${bocor.join(", ")}` : ""}`);
  pastikan(!existsSync("src/lib/aksi/mataUang.ts") && !existsSync("src/lib/selisihKurs.ts"), "aksi server mata uang dan penilaian kurs sudah tidak ada");
  pastikan(!TAUTAN_PENGATURAN.some((t) => /mata-uang/.test(t.href)), "menu Mata Uang hilang");
  pastikan(["pelanggan", "pemasok"].every((s) => !JSON.stringify(ambilKonfigurasiEntitas(s)).includes("mataUang")), "data induk pelanggan dan pemasok tanpa mata uang");
  const { default: halamanLama } = await import("../src/app/(aplikasi)/pengaturan/mata-uang/page");
  const alih = await halamanLama().then(() => "", (e: { digest?: string }) => e.digest ?? "");
  pastikan(alih.includes("NEXT_REDIRECT") && alih.includes("/pengaturan/perusahaan"), "alamat lama halaman mata uang dialihkan ke Perusahaan & Pajak");
}

main()
  .catch((e) => {
    if (!process.exitCode) console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await bersihkan();
    } catch (e) {
      console.error(e);
      process.exitCode = 1;
    }
    await db.$disconnect();
  });
