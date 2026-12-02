import "dotenv/config";
import { db } from "../src/lib/db";
import { D } from "../src/lib/uang";
import { bacaTabelPph } from "../src/lib/penggajianTarif";
import {
  hitungGajiBulanan,
  hitungHonor,
  kategoriTer,
  nilaiPtkp,
  pajakProgresif,
  pph21Lepas,
  pph21Tahunan,
  pph21TerBulanan,
  type InputGajiBulanan,
} from "../src/lib/penggajianHitung";
import { pastikan } from "./bantuan";

/*
 * Tes unit rumus PPh 21 (tanpa BPJS: D'Production tidak memotong BPJS) dengan tabel tarif yang tersimpan di basis data (migrasi 20261126090000). Setiap
 * angka harapan dihitung tangan di komentarnya, supaya bisa dicek ulang tanpa menjalankan kode.
 */
const sama = (a: { toString(): string }, b: number) => Number(a.toString()) === b;

async function main() {
  const tabel = await bacaTabelPph(new Date("2026-11-30T12:00:00Z"));

  // Kategori dan PTKP
  pastikan(kategoriTer("TK/0") === "A" && kategoriTer("TK/1") === "A" && kategoriTer("K/0") === "A", "TK/0, TK/1, K/0 = TER A");
  pastikan(kategoriTer("TK/2") === "B" && kategoriTer("TK/3") === "B" && kategoriTer("K/1") === "B" && kategoriTer("K/2") === "B", "TK/2, TK/3, K/1, K/2 = TER B");
  pastikan(kategoriTer("K/3") === "C" && kategoriTer("K/I/3") === "C" && kategoriTer(null) === "A", "K/3 = TER C, kosong dibaca TK/0");
  // K/2 = 54 jt + 4,5 jt kawin + 2 x 4,5 jt = 67,5 jt; K/I/0 = 54 + 54 + 4,5 = 112,5 jt
  pastikan(sama(nilaiPtkp("K/2", tabel.param), 67_500_000) && sama(nilaiPtkp("K/I/0", tabel.param), 112_500_000), "PTKP K/2 = 67.500.000, K/I/0 = 112.500.000");

  // TER bulanan
  // TK/0 bruto 10.000.000: lapisan A 9.650.001 s.d. 10.050.000 = 2% -> 200.000
  pastikan(sama(pph21TerBulanan(D(10_000_000), "TK/0", tabel).pph21, 200_000), "TER A: 10.000.000 x 2% = 200.000");
  // K/1 bruto 12.000.000: lapisan B 11.600.001 s.d. 12.600.000 = 3% -> 360.000
  pastikan(sama(pph21TerBulanan(D(12_000_000), "K/1", tabel).pph21, 360_000), "TER B: 12.000.000 x 3% = 360.000");
  // K/3 bruto 7.000.000: lapisan C 6.950.001 s.d. 7.350.000 = 0,5% -> 35.000
  pastikan(sama(pph21TerBulanan(D(7_000_000), "K/3", tabel).pph21, 35_000), "TER C: 7.000.000 x 0,5% = 35.000");
  // Batas lapisan inklusif: 5.400.000 masih 0%; 5.400.001 x 0,25% = 13.500,0025 -> dibulatkan ke bawah 13.500
  pastikan(sama(pph21TerBulanan(D(5_400_000), "TK/0", tabel).pph21, 0) && sama(pph21TerBulanan(D(5_400_001), "TK/0", tabel).pph21, 13_500), "batas TER inklusif dan pembulatan ke bawah");
  // Lapisan teratas: 2 miliar kategori A = 34% -> 680.000.000
  pastikan(sama(pph21TerBulanan(D(2_000_000_000), "TK/0", tabel).pph21, 680_000_000), "TER A lapisan terakhir 34%");
  // Tanpa NPWP dan NIK: 120% x 200.000 = 240.000
  pastikan(sama(pph21TerBulanan(D(10_000_000), "TK/0", tabel, true).pph21, 240_000), "tanpa NPWP: 120% x 200.000 = 240.000");

  // Pasal 17 progresif: PKP 300 jt = 60 jt x 5% + 190 jt x 15% + 50 jt x 25% = 3 + 28,5 + 12,5 = 44 jt
  pastikan(sama(pajakProgresif(D(300_000_000), tabel.pasal17), 44_000_000), "Pasal 17: PKP 300 jt -> 44.000.000");
  // PKP 6 miliar = 3 + 28,5 + 62,5 + 1.350 (4,5 M x 30%) + 350 (1 M x 35%) jt = 1.794 jt
  pastikan(sama(pajakProgresif(D(6_000_000_000), tabel.pasal17), 1_794_000_000), "Pasal 17: PKP 6 M -> 1.794.000.000");

  // Masa terakhir (Desember), TK/0, gaji 10 jt sebulan tanpa BPJS selama 12 bulan:
  // bruto 120 jt, biaya jabatan 5% = 6 jt (batas 12 x 500 rb = 6 jt), neto 114 jt, PTKP 54 jt, PKP 60 jt, PPh 3 jt.
  // Januari sampai November sudah dipotong TER 2% x 10 jt x 11 = 2,2 jt, jadi Desember 800.000.
  const des = pph21Tahunan({ brutoSetahun: D(120_000_000), iuranPensiunSetahun: D(0), jumlahBulan: 12, status: "TK/0", sudahDipotong: D(2_200_000) }, tabel);
  pastikan(sama(des.biayaJabatan, 6_000_000) && sama(des.pkp, 60_000_000) && sama(des.pphSetahun, 3_000_000) && sama(des.pph21, 800_000), "Desember TK/0 10 jt: PPh setahun 3.000.000, Desember 800.000");
  // Lebih potong dikembalikan: sudah dipotong 3,5 jt, setahun 3 jt -> -500.000
  const lebih = pph21Tahunan({ brutoSetahun: D(120_000_000), iuranPensiunSetahun: D(0), jumlahBulan: 12, status: "TK/0", sudahDipotong: D(3_500_000) }, tabel);
  pastikan(sama(lebih.pph21, -500_000), "lebih potong Januari sampai November jadi PPh negatif -500.000 di bulan terakhir");
  // Berhenti di bulan ke-3 (gaji 10 jt): bruto 30 jt, biaya jabatan 5% = 1,5 jt (batas 3 x 500 rb = 1,5 jt), neto 28,5 jt < PTKP -> 0
  const berhenti = pph21Tahunan({ brutoSetahun: D(30_000_000), iuranPensiunSetahun: D(0), jumlahBulan: 3, status: "TK/0", sudahDipotong: D(400_000) }, tabel);
  pastikan(sama(berhenti.pkp, 0) && sama(berhenti.pph21, -400_000), "berhenti bulan ke-3: PKP 0, potongan TER 400.000 dikembalikan");

  // Gaji bulanan lengkap tanpa BPJS, TK/0, gaji pokok 10 jt, November:
  // bruto pajak = gaji pokok 10.000.000 (tanpa iuran BPJS) -> TER A 9.650.001 s.d. 10.050.000 = 2% -> 200.000
  // diterima = 10.000.000 - 200.000 = 9.800.000
  const dasar: InputGajiBulanan = {
    gajiPokok: D(10_000_000), tunjJabatan: D(0), tunjKeluarga: D(0), tunjLain: D(0), hariKerja: 22, alpa: 0, upahEvent: D(0), bonus: D(0), kasbon: D(0), potonganLain: D(0),
    statusPtkp: "TK/0", tanpaNpwp: false, bulanTerakhir: false, riwayat: { bruto: D(0), pph21: D(0), iuranPensiun: D(0), jumlahBulan: 0 },
  };
  const g = hitungGajiBulanan(dasar, tabel);
  pastikan(sama(g.brutoPajak, 10_000_000) && sama(g.pph21, 200_000) && g.metodePph === "TER_A" && sama(g.diterima, 9_800_000) && sama(g.potongan, 200_000), "gaji 10 jt tanpa BPJS: bruto 10.000.000, PPh 200.000 (TER A 2%), diterima 9.800.000");
  // Potongan absen 4.400.000 / 22 x 2 = 400.000; kasbon 250.000 dan denda 50.000 mengurangi diterima, bukan bruto.
  // bruto = 4.400.000 - 400.000 + tunjangan 600.000 = 4.600.000 (TER A 0%), diterima 4.600.000 - 300.000 = 4.300.000
  const g2 = hitungGajiBulanan({ ...dasar, gajiPokok: D(4_400_000), tunjJabatan: D(600_000), alpa: 2, kasbon: D(250_000), potonganLain: D(50_000) }, tabel);
  pastikan(sama(g2.potonganAbsen, 400_000) && sama(g2.brutoPajak, 4_600_000) && sama(g2.pph21, 0) && sama(g2.diterima, 4_300_000) && sama(g2.potongan, 300_000), "potongan absen 400.000, kasbon dan denda mengurangi diterima 4.300.000");
  // Upah event 2 jt dan bonus 1 jt ikut bruto: 10 jt + 3 jt = 13 jt -> TER A 12.500.001 s.d. 13.750.000 = 5% -> 650.000
  const g3 = hitungGajiBulanan({ ...dasar, upahEvent: D(2_000_000), bonus: D(1_000_000) }, tabel);
  pastikan(sama(g3.brutoPajak, 13_000_000) && sama(g3.pph21, 650_000), "upah event dan bonus ikut bruto TER: 13.000.000 x 5% = 650.000");
  // K/1 gaji pokok 8 jt + tunjangan keluarga 1 jt = bruto 9.000.000 -> TER B 7.300.001 s.d. 9.200.000 = 1% -> 90.000,
  // diterima 8.910.000
  const g5 = hitungGajiBulanan({ ...dasar, gajiPokok: D(8_000_000), tunjKeluarga: D(1_000_000), statusPtkp: "K/1" }, tabel);
  pastikan(g5.metodePph === "TER_B" && sama(g5.pph21, 90_000) && sama(g5.diterima, 8_910_000), "K/1 bruto 9.000.000: TER B 1% = 90.000, diterima 8.910.000");
  // Desember tanpa BPJS: 11 bulan riwayat bruto 10.000.000 dan PPh 200.000 sebulan.
  // Setahun: bruto 120.000.000, biaya jabatan 5% = 6.000.000 (batas 12 x 500.000), iuran pensiun 0, neto 114.000.000,
  // PTKP TK/0 54.000.000, PKP 60.000.000 -> 60 jt x 5% = 3.000.000. Sudah dipotong 11 x 200.000 = 2.200.000 -> Desember 800.000
  const g4 = hitungGajiBulanan({ ...dasar, bulanTerakhir: true, riwayat: { bruto: D(10_000_000 * 11), pph21: D(200_000 * 11), iuranPensiun: D(0), jumlahBulan: 11 } }, tabel);
  pastikan(
    sama(g4.tahunan!.biayaJabatan, 6_000_000) && sama(g4.tahunan!.neto, 114_000_000) && sama(g4.tahunan!.pkp, 60_000_000) && sama(g4.tahunan!.pphSetahun, 3_000_000) && sama(g4.pph21, 800_000) && sama(g4.diterima, 9_200_000) && g4.metodePph === "PASAL17_TAHUNAN",
    "Desember tanpa BPJS: neto 114.000.000, PKP 60.000.000, PPh setahun 3.000.000, Desember 800.000, diterima 9.200.000",
  );
  let ditolak = false;
  try {
    hitungGajiBulanan({ ...dasar, alpa: 23 }, tabel);
  } catch {
    ditolak = true;
  }
  pastikan(ditolak, "alpa melebihi hari kerja ditolak");

  // Pekerja lepas (PMK 168/2023)
  // 1.200.000 untuk 3 hari: rata 400.000 <= 450.000 -> TER harian 0%
  pastikan(sama(pph21Lepas(D(1_200_000), 3, tabel).pph21, 0), "lepas rata 400.000 sehari: 0%");
  // 3.000.000 untuk 2 hari: rata 1.500.000 -> TER harian 0,5% x 3.000.000 = 15.000; tanpa NPWP 18.000
  pastikan(sama(pph21Lepas(D(3_000_000), 2, tabel).pph21, 15_000) && sama(pph21Lepas(D(3_000_000), 2, tabel, true).pph21, 18_000), "lepas rata 1.500.000: 15.000, tanpa NPWP 18.000");
  // 2.500.000 untuk 1 hari: tepat di ambang, masih TER harian 0,5% = 12.500
  pastikan(pph21Lepas(D(2_500_000), 1, tabel).metode === "TER_HARIAN" && sama(pph21Lepas(D(2_500_000), 1, tabel).pph21, 12_500), "lepas tepat 2.500.000 sehari masih TER harian 12.500");
  // 6.000.000 untuk 1 hari: di atas ambang -> 50% x 6 jt = 3 jt x 5% = 150.000
  const atas = pph21Lepas(D(6_000_000), 1, tabel);
  pastikan(atas.metode === "PASAL17_50" && sama(atas.pph21, 150_000), "lepas 6.000.000 sehari: Pasal 17 x 50% = 150.000");
  // Honor crew: 3 jt / 2 hari, kasbon 100.000 -> PPh 15.000, diterima 2.885.000. Inhouse: PPh lewat gaji, diterima = upah
  const h = hitungHonor({ upah: D(3_000_000), hari: 2, jenis: "FREELANCE", tanpaNpwp: false, kasbon: D(100_000) }, tabel);
  pastikan(sama(h.pph21, 15_000) && sama(h.diterima, 2_885_000), "honor crew 3 jt: PPh 15.000, kasbon 100.000, diterima 2.885.000");
  const hi = hitungHonor({ upah: D(3_000_000), hari: 2, jenis: "INHOUSE", tanpaNpwp: false, kasbon: D(0) }, tabel);
  pastikan(sama(hi.pph21, 0) && hi.metodePph === "LEWAT_GAJI" && sama(hi.diterima, 3_000_000), "honor karyawan inhouse: PPh 0 di honor, dipajaki lewat gaji");

  console.log("=== DONE, semua cek PPh 21 lulus ===");
  await db.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await db.$disconnect();
  process.exit(1);
});
