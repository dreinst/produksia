import { Prisma } from "@/prisma-klien/client";
import { D, uang, type Desimal } from "@/lib/uang";

const NOL = D(0);
const seratus = D(100);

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

const bulatBawah = (v: Desimal) => v.toDecimalPlaces(0, Prisma.Decimal.ROUND_DOWN);
const bulat = (v: Desimal) => v.toDecimalPlaces(0, Prisma.Decimal.ROUND_HALF_UP);
const persenDari = (nilai: Desimal, persen: Desimal) => nilai.mul(persen).div(seratus);

type Ptkp = { kawin: boolean; istriDigabung: boolean; tanggungan: number };

export function bacaPtkp(status: string | null | undefined): Ptkp {
  const m = /^(TK|K|K\/I)\/([0-3])$/.exec((status ?? "").trim().toUpperCase());
  if (!m) return { kawin: false, istriDigabung: false, tanggungan: 0 };
  return { kawin: m[1] !== "TK", istriDigabung: m[1] === "K/I", tanggungan: Number(m[2]) };
}

export function kategoriTer(status: string | null | undefined): "A" | "B" | "C" {
  const p = bacaPtkp(status);
  if (!p.kawin) return p.tanggungan <= 1 ? "A" : "B";
  if (p.tanggungan === 0) return "A";
  return p.tanggungan === 3 ? "C" : "B";
}

export function nilaiPtkp(status: string | null | undefined, param: TabelPph["param"]): Desimal {
  const p = bacaPtkp(status);
  let n = D(param.PTKP_DIRI).plus(D(param.PTKP_TANGGUNGAN).mul(p.tanggungan));
  if (p.kawin) n = n.plus(param.PTKP_KAWIN);
  if (p.istriDigabung) n = n.plus(param.PTKP_ISTRI_DIGABUNG);
  return n;
}

export function persenLapisan(lapisan: Lapisan[], nilai: Desimal): Desimal {
  for (const l of lapisan) if (l.batasAtas === null || nilai.lte(l.batasAtas)) return l.persen;
  throw new Error(`Nilai ${nilai.toFixed(0)} di luar tabel tarif`);
}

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

export function pph21TerBulanan(bruto: Desimal, status: string | null | undefined, tabel: TabelPph, tanpaNpwp = false): HasilTer {
  const kategori = kategoriTer(status);
  const lapisan = kategori === "A" ? tabel.terA : kategori === "B" ? tabel.terB : tabel.terC;
  const persen = bruto.lte(0) ? NOL : persenLapisan(lapisan, bruto);
  return { kategori, persen, pph21: bulatBawah(persenDari(persenDari(bruto, persen), pengali(tanpaNpwp, tabel))) };
}

export type InputTahunan = {
  brutoSetahun: Desimal;
  iuranPensiunSetahun: Desimal;
  jumlahBulan: number;
  status: string | null | undefined;
  sudahDipotong: Desimal;
  tanpaNpwp?: boolean;
};

export type HasilTahunan = {
  biayaJabatan: Desimal;
  neto: Desimal;
  ptkp: Desimal;
  pkp: Desimal;
  pphSetahun: Desimal;
  pph21: Desimal;
};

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
  statusPtkp: string | null | undefined;
  tanpaNpwp: boolean;
  bulanTerakhir: boolean;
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
  brutoPajak: Desimal;
  pph21: Desimal;
  metodePph: string;
  persenTer: Desimal | null;
  tahunan: HasilTahunan | null;
  kasbon: Desimal;
  potonganLain: Desimal;
  potongan: Desimal;
  diterima: Desimal;
};

export function hitungGajiBulanan(input: InputGajiBulanan, tabel: TabelPph): HasilGajiBulanan {
  const hariKerja = Math.max(1, Math.trunc(input.hariKerja) || 22);
  const alpa = Math.max(0, Math.trunc(input.alpa) || 0);
  if (alpa > hariKerja) throw new Error(`Alpa ${alpa} hari melebihi ${hariKerja} hari kerja`);
  const gajiPokok = uang(input.gajiPokok);
  const tunjangan = uang(input.tunjJabatan).plus(input.tunjKeluarga).plus(input.tunjLain);
  const potonganAbsen = bulat(gajiPokok.div(hariKerja).mul(alpa));
  const penghasilanTunai = gajiPokok.minus(potonganAbsen).plus(tunjangan).plus(input.upahEvent).plus(input.bonus);
  const brutoPajak = penghasilanTunai;
  let pph21: Desimal;
  let metodePph: string;
  let persenTer: Desimal | null = null;
  let tahunan: HasilTahunan | null = null;
  if (input.bulanTerakhir) {
    tahunan = pph21Tahunan(
      {
        brutoSetahun: input.riwayat.bruto.plus(brutoPajak),
        iuranPensiunSetahun: input.riwayat.iuranPensiun,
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
  const potongan = pph21.plus(kasbon).plus(potonganLain);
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

export type InputHonor = { upah: Desimal; hari: number; jenis: "INHOUSE" | "FREELANCE"; tanpaNpwp: boolean; kasbon: Desimal };
export type HasilHonor = { bruto: Desimal; pph21: Desimal; metodePph: string; rataHarian: Desimal | null; kasbon: Desimal; diterima: Desimal };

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
