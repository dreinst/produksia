import { Prisma } from "@/prisma-klien/client";
import { D, uang, jumlahkan, type Desimal } from "@/lib/uang";

/*
 * Rumus payroll gabungan, murni (tanpa basis data). Tabel tarif masuk sebagai argumen (dibaca dari LapisanTarifPph,
 * ParameterPph21, dan TarifBpjs oleh src/lib/penggajianTarif.ts), jadi tes unit bisa memakai tabel yang sama dengan
 * produksi atau tabel buatan sendiri. Logika gaji mengikuti UAS SIA (src/lib/inti/penggajian.ts): potongan absen =
 * gaji pokok / hari kerja x alpa, bonus dan upah event ikut bruto, potongan manual mengurangi yang diterima tetapi
 * tidak mengurangi bruto. PPh 21 memakai aturan PP 58/2023 dan PMK 168/2023 (UAS masih metode disetahunkan lama):
 *  - pegawai tetap Januari sampai November (dan bukan bulan terakhir): TER bulanan kategori A, B, C x bruto;
 *  - bulan terakhir (Desember atau berhenti bekerja): PPh setahun Pasal 17 atas PKP, dikurangi PPh yang sudah dipotong;
 *  - pekerja lepas (honor event): rata-rata bruto sehari sampai ambang (Rp2.500.000) memakai TER harian, di atasnya
 *    tarif Pasal 17 x 50% bruto, dihitung per pembayaran tanpa akumulasi.
 * Tanpa NPWP dan tanpa NIK: PPh 20% lebih tinggi (pengali 120%). PPh dibulatkan ke bawah ke rupiah penuh, iuran BPJS
 * dan potongan absen dibulatkan ke rupiah terdekat.
 */

const NOL = D(0);
const seratus = D(100);

/** Satu lapisan tarif. batasAtas inklusif, null = lapisan terakhir. persen dalam persen (0,25 = 0,25%). */
export type Lapisan = { batasAtas: Desimal | null; persen: Desimal };

export const KUNCI_PARAMETER_PPH = [
  "PTKP_DIRI",
  "PTKP_KAWIN",
  "PTKP_TANGGUNGAN",
  "PTKP_ISTRI_DIGABUNG",
  "BIAYA_JABATAN_PERSEN",
  "BIAYA_JABATAN_MAKS_BULAN",
  "AMBANG_HARIAN_LEPAS",
  "DPP_LEPAS_PERSEN",
  "PENGALI_TANPA_NPWP_PERSEN",
] as const;
export type KunciParameterPph = (typeof KUNCI_PARAMETER_PPH)[number];

export type TabelPph = {
  terA: Lapisan[];
  terB: Lapisan[];
  terC: Lapisan[];
  terHarian: Lapisan[];
  pasal17: Lapisan[];
  param: Record<KunciParameterPph, Desimal>;
};

export const PROGRAM_BPJS = ["KESEHATAN", "JHT", "JP", "JKK", "JKM"] as const;
export type ProgramBpjs = (typeof PROGRAM_BPJS)[number];
export type TarifBpjsProgram = { persenKaryawan: Desimal; persenPerusahaan: Desimal; batasUpah: Desimal | null };
export type TabelBpjs = Record<ProgramBpjs, TarifBpjsProgram>;

const bulatBawah = (v: Desimal) => v.toDecimalPlaces(0, Prisma.Decimal.ROUND_DOWN);
const bulat = (v: Desimal) => v.toDecimalPlaces(0, Prisma.Decimal.ROUND_HALF_UP);
const persenDari = (nilai: Desimal, persen: Desimal) => nilai.mul(persen).div(seratus);

// ---------- PTKP dan kategori TER ----------

type Ptkp = { kawin: boolean; istriDigabung: boolean; tanggungan: number };

/** "TK/0", "K/2", "K/I/1". Kosong atau tidak dikenal dibaca TK/0 (paling tinggi pajaknya, aman bagi pemotong). */
export function bacaPtkp(status: string | null | undefined): Ptkp {
  const m = /^(TK|K|K\/I)\/([0-3])$/.exec((status ?? "").trim().toUpperCase());
  if (!m) return { kawin: false, istriDigabung: false, tanggungan: 0 };
  return { kawin: m[1] !== "TK", istriDigabung: m[1] === "K/I", tanggungan: Number(m[2]) };
}

/** PP 58/2023 pasal 4: A = TK/0, TK/1, K/0; B = TK/2, TK/3, K/1, K/2; C = K/3. K/I/n mengikuti K/n. */
export function kategoriTer(status: string | null | undefined): "A" | "B" | "C" {
  const p = bacaPtkp(status);
  if (!p.kawin) return p.tanggungan <= 1 ? "A" : "B";
  if (p.tanggungan === 0) return "A";
  return p.tanggungan === 3 ? "C" : "B";
}

/** PTKP setahun. */
export function nilaiPtkp(status: string | null | undefined, param: TabelPph["param"]): Desimal {
  const p = bacaPtkp(status);
  let n = D(param.PTKP_DIRI).plus(D(param.PTKP_TANGGUNGAN).mul(p.tanggungan));
  if (p.kawin) n = n.plus(param.PTKP_KAWIN);
  if (p.istriDigabung) n = n.plus(param.PTKP_ISTRI_DIGABUNG);
  return n;
}

// ---------- tarif ----------

/** Persen lapisan pertama yang batas atasnya >= nilai. Galat bila nilai melewati lapisan terakhir yang berbatas. */
export function persenLapisan(lapisan: Lapisan[], nilai: Desimal): Desimal {
  for (const l of lapisan) if (l.batasAtas === null || nilai.lte(l.batasAtas)) return l.persen;
  throw new Error(`Nilai ${nilai.toFixed(0)} di luar tabel tarif`);
}

/** Tarif progresif Pasal 17 atas PKP (batasAtas kumulatif). */
export function pajakProgresif(pkp: Desimal, lapisan: Lapisan[]): Desimal {
  let pajak = NOL;
  let bawah = NOL;
  for (const l of lapisan) {
    if (pkp.lte(bawah)) break;
    const atas = l.batasAtas === null ? pkp : Prisma.Decimal.min(pkp, l.batasAtas);
    pajak = pajak.plus(persenDari(atas.minus(bawah), l.persen));
    if (l.batasAtas === null) break;
    bawah = l.batasAtas;
  }
  return pajak;
}

const pengali = (tanpaNpwp: boolean, tabel: TabelPph) => (tanpaNpwp ? D(tabel.param.PENGALI_TANPA_NPWP_PERSEN) : seratus);

export type HasilTer = { pph21: Desimal; persen: Desimal; kategori: "A" | "B" | "C" };

/** PPh 21 TER bulanan = tarif kategori x bruto sebulan. */
export function pph21TerBulanan(bruto: Desimal, status: string | null | undefined, tabel: TabelPph, tanpaNpwp = false): HasilTer {
  const kategori = kategoriTer(status);
  const lapisan = kategori === "A" ? tabel.terA : kategori === "B" ? tabel.terB : tabel.terC;
  const persen = bruto.lte(0) ? NOL : persenLapisan(lapisan, bruto);
  return { kategori, persen, pph21: bulatBawah(persenDari(persenDari(bruto, persen), pengali(tanpaNpwp, tabel))) };
}

export type InputTahunan = {
  /** Bruto Januari sampai bulan ini (termasuk bulan ini) */
  brutoSetahun: Desimal;
  /** Iuran JHT dan JP yang dibayar karyawan, Januari sampai bulan ini */
  iuranPensiunSetahun: Desimal;
  /** Jumlah bulan bekerja di tahun ini (untuk batas biaya jabatan) */
  jumlahBulan: number;
  status: string | null | undefined;
  /** PPh 21 yang sudah dipotong Januari sampai bulan sebelumnya */
  sudahDipotong: Desimal;
  tanpaNpwp?: boolean;
};

export type HasilTahunan = {
  biayaJabatan: Desimal;
  neto: Desimal;
  ptkp: Desimal;
  pkp: Desimal;
  pphSetahun: Desimal;
  /** PPh setahun dikurangi yang sudah dipotong; negatif = lebih potong yang dikembalikan */
  pph21: Desimal;
};

/** Masa pajak terakhir: PPh setahun Pasal 17 atas PKP (dibulatkan ke bawah ribuan), dikurangi yang sudah dipotong. */
export function pph21Tahunan(input: InputTahunan, tabel: TabelPph): HasilTahunan {
  const { param } = tabel;
  const maksBj = D(param.BIAYA_JABATAN_MAKS_BULAN).mul(Math.max(1, input.jumlahBulan));
  const biayaJabatan = bulat(Prisma.Decimal.min(persenDari(input.brutoSetahun, param.BIAYA_JABATAN_PERSEN), maksBj));
  const neto = input.brutoSetahun.minus(biayaJabatan).minus(input.iuranPensiunSetahun);
  const ptkp = nilaiPtkp(input.status, param);
  const sisa = neto.minus(ptkp);
  const pkp = sisa.lte(0) ? NOL : sisa.div(1000).toDecimalPlaces(0, Prisma.Decimal.ROUND_DOWN).mul(1000);
  const pphSetahun = bulatBawah(persenDari(pajakProgresif(pkp, tabel.pasal17), pengali(Boolean(input.tanpaNpwp), tabel)));
  return { biayaJabatan, neto, ptkp, pkp, pphSetahun, pph21: pphSetahun.minus(input.sudahDipotong) };
}

export type HasilLepas = { pph21: Desimal; metode: "TER_HARIAN" | "PASAL17_50"; rataHarian: Desimal; persen: Desimal | null };

/**
 * Pekerja lepas (PMK 168/2023 pasal 16): rata-rata bruto sehari = bruto / hari. Sampai ambang: TER harian x bruto.
 * Di atas ambang: tarif Pasal 17 atas 50% bruto pembayaran ini (tanpa akumulasi).
 */
export function pph21Lepas(bruto: Desimal, hari: number, tabel: TabelPph, tanpaNpwp = false): HasilLepas {
  const h = Math.max(1, Math.trunc(hari) || 1);
  const rataHarian = bruto.div(h);
  const kali100 = pengali(tanpaNpwp, tabel);
  if (rataHarian.lte(tabel.param.AMBANG_HARIAN_LEPAS)) {
    const persen = bruto.lte(0) ? NOL : persenLapisan(tabel.terHarian, rataHarian);
    return { metode: "TER_HARIAN", rataHarian, persen, pph21: bulatBawah(persenDari(persenDari(bruto, persen), kali100)) };
  }
  const dpp = persenDari(bruto, tabel.param.DPP_LEPAS_PERSEN);
  return { metode: "PASAL17_50", rataHarian, persen: null, pph21: bulatBawah(persenDari(pajakProgresif(dpp, tabel.pasal17), kali100)) };
}

// ---------- BPJS ----------

export type HasilBpjs = {
  kesKaryawan: Desimal;
  jhtKaryawan: Desimal;
  jpKaryawan: Desimal;
  kesPerusahaan: Desimal;
  jhtPerusahaan: Desimal;
  jpPerusahaan: Desimal;
  jkkPerusahaan: Desimal;
  jkmPerusahaan: Desimal;
};

export const BPJS_NOL: HasilBpjs = {
  kesKaryawan: NOL, jhtKaryawan: NOL, jpKaryawan: NOL, kesPerusahaan: NOL, jhtPerusahaan: NOL, jpPerusahaan: NOL, jkkPerusahaan: NOL, jkmPerusahaan: NOL,
};

/** Iuran BPJS dari upah dasar (gaji pokok + tunjangan tetap), dengan batas upah per program bila ada. */
export function hitungBpjs(upahDasar: Desimal, tarif: TabelBpjs, ikut: { kesehatan: boolean; ketenagakerjaan: boolean }): HasilBpjs {
  const dasar = (p: ProgramBpjs) => {
    const b = tarif[p].batasUpah;
    return b === null ? upahDasar : Prisma.Decimal.min(upahDasar, b);
  };
  const iuran = (p: ProgramBpjs, pihak: "persenKaryawan" | "persenPerusahaan", ya: boolean) => (ya ? bulat(persenDari(dasar(p), tarif[p][pihak])) : NOL);
  const k = ikut.kesehatan;
  const t = ikut.ketenagakerjaan;
  return {
    kesKaryawan: iuran("KESEHATAN", "persenKaryawan", k),
    kesPerusahaan: iuran("KESEHATAN", "persenPerusahaan", k),
    jhtKaryawan: iuran("JHT", "persenKaryawan", t),
    jhtPerusahaan: iuran("JHT", "persenPerusahaan", t),
    jpKaryawan: iuran("JP", "persenKaryawan", t),
    jpPerusahaan: iuran("JP", "persenPerusahaan", t),
    jkkPerusahaan: iuran("JKK", "persenPerusahaan", t),
    jkmPerusahaan: iuran("JKM", "persenPerusahaan", t),
  };
}

export const totalBpjsKaryawan = (b: HasilBpjs) => b.kesKaryawan.plus(b.jhtKaryawan).plus(b.jpKaryawan);
export const totalBpjsPerusahaan = (b: HasilBpjs) => jumlahkan([b.kesPerusahaan, b.jhtPerusahaan, b.jpPerusahaan, b.jkkPerusahaan, b.jkmPerusahaan]);
/** Iuran perusahaan yang menjadi penghasilan bruto PPh 21 (JKK, JKM, Kesehatan). JHT dan JP perusahaan tidak. */
export const bpjsPerusahaanKenaPajak = (b: HasilBpjs) => b.kesPerusahaan.plus(b.jkkPerusahaan).plus(b.jkmPerusahaan);

// ---------- gaji bulanan ----------

export type RiwayatTahunIni = { bruto: Desimal; pph21: Desimal; iuranPensiun: Desimal; jumlahBulan: number };

export type InputGajiBulanan = {
  gajiPokok: Desimal;
  tunjJabatan: Desimal;
  tunjKeluarga: Desimal;
  tunjLain: Desimal;
  hariKerja: number;
  alpa: number;
  upahEvent: Desimal;
  bonus: Desimal;
  kasbon: Desimal;
  potonganLain: Desimal;
  ikutBpjsKesehatan: boolean;
  ikutBpjsTk: boolean;
  statusPtkp: string | null | undefined;
  tanpaNpwp: boolean;
  /** Desember atau bulan terakhir bekerja: PPh dihitung setahun */
  bulanTerakhir: boolean;
  /** Gaji Januari sampai bulan sebelumnya di tahun yang sama (dokumen disetujui dan tidak dibatalkan) */
  riwayat: RiwayatTahunIni;
};

export type HasilGajiBulanan = {
  gajiPokok: Desimal;
  tunjJabatan: Desimal;
  tunjKeluarga: Desimal;
  tunjLain: Desimal;
  tunjangan: Desimal;
  hariKerja: number;
  alpa: number;
  potonganAbsen: Desimal;
  upahEvent: Desimal;
  bonus: Desimal;
  bpjs: HasilBpjs;
  brutoPajak: Desimal;
  pph21: Desimal;
  metodePph: string;
  persenTer: Desimal | null;
  tahunan: HasilTahunan | null;
  kasbon: Desimal;
  potonganLain: Desimal;
  /** pph21 + BPJS karyawan + kasbon + potongan lain */
  potongan: Desimal;
  diterima: Desimal;
};

export function hitungGajiBulanan(input: InputGajiBulanan, tabel: TabelPph, tarifBpjs: TabelBpjs): HasilGajiBulanan {
  const hariKerja = Math.max(1, Math.trunc(input.hariKerja) || 22);
  const alpa = Math.max(0, Math.trunc(input.alpa) || 0);
  if (alpa > hariKerja) throw new Error(`Alpa ${alpa} hari melebihi ${hariKerja} hari kerja`);
  const gajiPokok = uang(input.gajiPokok);
  const tunjangan = uang(input.tunjJabatan).plus(input.tunjKeluarga).plus(input.tunjLain);
  const potonganAbsen = bulat(gajiPokok.div(hariKerja).mul(alpa));
  const bpjs = hitungBpjs(gajiPokok.plus(tunjangan), tarifBpjs, { kesehatan: input.ikutBpjsKesehatan, ketenagakerjaan: input.ikutBpjsTk });
  const penghasilanTunai = gajiPokok.minus(potonganAbsen).plus(tunjangan).plus(input.upahEvent).plus(input.bonus);
  const brutoPajak = penghasilanTunai.plus(bpjsPerusahaanKenaPajak(bpjs));
  let pph21: Desimal;
  let metodePph: string;
  let persenTer: Desimal | null = null;
  let tahunan: HasilTahunan | null = null;
  if (input.bulanTerakhir) {
    tahunan = pph21Tahunan(
      {
        brutoSetahun: input.riwayat.bruto.plus(brutoPajak),
        iuranPensiunSetahun: input.riwayat.iuranPensiun.plus(bpjs.jhtKaryawan).plus(bpjs.jpKaryawan),
        jumlahBulan: input.riwayat.jumlahBulan + 1,
        status: input.statusPtkp,
        sudahDipotong: input.riwayat.pph21,
        tanpaNpwp: input.tanpaNpwp,
      },
      tabel,
    );
    pph21 = tahunan.pph21;
    metodePph = "PASAL17_TAHUNAN";
  } else {
    const ter = pph21TerBulanan(brutoPajak, input.statusPtkp, tabel, input.tanpaNpwp);
    pph21 = ter.pph21;
    persenTer = ter.persen;
    metodePph = `TER_${ter.kategori}`;
  }
  const kasbon = uang(input.kasbon);
  const potonganLain = uang(input.potonganLain);
  if (kasbon.isNegative() || potonganLain.isNegative() || D(input.bonus).isNegative() || D(input.upahEvent).isNegative()) {
    throw new Error("Bonus, upah event, kasbon, dan potongan lain tidak boleh negatif");
  }
  const potongan = pph21.plus(totalBpjsKaryawan(bpjs)).plus(kasbon).plus(potonganLain);
  return {
    gajiPokok,
    tunjJabatan: uang(input.tunjJabatan),
    tunjKeluarga: uang(input.tunjKeluarga),
    tunjLain: uang(input.tunjLain),
    tunjangan,
    hariKerja,
    alpa,
    potonganAbsen,
    upahEvent: uang(input.upahEvent),
    bonus: uang(input.bonus),
    bpjs,
    brutoPajak,
    pph21,
    metodePph,
    persenTer,
    tahunan,
    kasbon,
    potonganLain,
    potongan,
    diterima: penghasilanTunai.minus(potongan),
  };
}

// ---------- honor event ----------

export type InputHonor = { upah: Desimal; hari: number; jenis: "INHOUSE" | "FREELANCE"; tanpaNpwp: boolean; kasbon: Desimal };
export type HasilHonor = { bruto: Desimal; pph21: Desimal; metodePph: string; rataHarian: Desimal | null; kasbon: Desimal; diterima: Desimal };

/**
 * Honor satu orang di satu dokumen Honor Event. Crew lepas: PPh 21 pekerja lepas dipotong di sini. Karyawan INHOUSE:
 * PPh 0 di sini, karena upah eventnya dibayar dan dipajaki bersama gaji bulanan (penghasilan tidak teratur).
 */
export function hitungHonor(input: InputHonor, tabel: TabelPph): HasilHonor {
  const bruto = uang(input.upah);
  const kasbon = uang(input.kasbon);
  if (bruto.isNegative() || kasbon.isNegative()) throw new Error("Upah dan kasbon tidak boleh negatif");
  if (input.jenis === "INHOUSE") {
    if (kasbon.gt(0)) throw new Error("Kasbon karyawan inhouse dipotong lewat gaji bulanan, bukan Honor Event");
    return { bruto, pph21: NOL, metodePph: "LEWAT_GAJI", rataHarian: null, kasbon: NOL, diterima: bruto };
  }
  const h = pph21Lepas(bruto, input.hari, tabel, input.tanpaNpwp);
  const diterima = bruto.minus(h.pph21).minus(kasbon);
  if (diterima.isNegative()) throw new Error("Kasbon melebihi honor setelah pajak");
  return { bruto, pph21: h.pph21, metodePph: h.metode, rataHarian: h.rataHarian, kasbon, diterima };
}
