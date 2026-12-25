import { bacaWaktu, bulanDalam, labelTanggal, periodeSebelum, rentang, tahunPenuh, tanggalLengkap, type PeriodeData, type SatuWaktu, type Waktu } from "@/lib/ai/periodeData";
import type { Isi, Kalimat, Terbaca } from "@/lib/ai/bentukData";
import { SIFAT, type NamaAlat } from "@/lib/ai/alatData";
import type { Panggilan } from "@/lib/ai/data/isianData";

export const SEMUA_WAKTU = "semua waktu";

export const SEUMUR = new Set<NamaAlat>(["proyek", "laba_proyek"]);
export type Tolak = { alasan: string; calon: PeriodeData[]; bacaan?: PeriodeData[][] };
export type HasilPeriode = { xs: PeriodeData[]; asal: PeriodeData[]; bawaan: boolean } | Tolak;

const tidakYakin = (w: Waktu): Tolak => ({ alasan: w.calon?.length ? "Waktunya bisa dibaca lebih dari satu cara" : "Periodenya belum kubaca dengan pasti", calon: [], bacaan: w.calon ?? [] });

export function pilihPeriode(c: Panggilan, w: Waktu, kini: string): HasilPeriode {
  const sifat = SIFAT[c.alat], ramal = c.alat === "target_forecast" && c.fokus.startsWith("forecast"), tahunIni = tahunPenuh(Number(kini.slice(0, 4)), kini);
  let ws: SatuWaktu[] = w.periode;
  if (w.sisa.length) return tidakYakin(w);
  const bawaan = !ws.length;

  if (sifat.waktu === "kini") {
    const hariIni = ws.every((x) => x.dari === kini && x.sampai === kini) || (c.alat === "stok" && ws.every((x) => x.sampai === kini));
    if (!hariIni) return { alasan: `${sifat.halaman} hanya bisa kubaca untuk keadaan sekarang`, calon: [] };
    return { xs: [{ dari: tahunIni.dari, sampai: kini, label: `per ${labelTanggal(kini)}` }], asal: [], bawaan };
  }
  if (ramal) {
    if (ws.length > 1) return tidakYakin(w);
    return { xs: [bawaan ? { dari: kini, sampai: kini, label: "" } : ws[0]], asal: [], bawaan };
  }
  if (bawaan) ws = [{ ...(SEUMUR.has(c.alat) ? { dari: "2000-01-01", sampai: kini, label: SEMUA_WAKTU } : tahunIni), bentuk: "rentang", induk: tahunIni }];
  if (c.fokus === "akan_jatuh_tempo") {
    if (!bawaan && (ws.length > 1 || ws[0].bentuk !== "rentang")) return { ...tidakYakin(w), calon: ws.map((x) => x.induk) };
    const x = bawaan ? { dari: kini, sampai: "2099-12-31", label: `mulai ${labelTanggal(kini)}` } : { dari: ws[0].dari, sampai: ws[0].penuh ?? ws[0].sampai, label: "" };
    return { xs: [{ ...x, label: x.label || tanggalLengkap(x) }], asal: bawaan ? [] : [ws[0]], bawaan };
  }
  const mulaiNanti = c.alat === "proyek" && /^(jumlah|kontrak|anggaran|margin|margin_persen)$/.test(c.fokus);
  if (!mulaiNanti && ws.some((x) => x.dari > kini)) return { alasan: "Periode itu belum terjadi", calon: [], bacaan: [] };

  if (sifat.waktu === "tahun") {
    const utuh = ws.every((x) => x.dari.endsWith("-01-01") && (x.sampai.endsWith("-12-31") || x.sampai === kini) && x.dari.slice(0, 4) === x.sampai.slice(0, 4) && x.bentuk === "rentang");
    if (!utuh) return { alasan: "Target dan capaiannya hanya bisa kubaca untuk setahun penuh", calon: [...new Set(ws.map((x) => Number(x.sampai.slice(0, 4))))].map((t) => tahunPenuh(t, kini)) };
    const xs = ws.map((x) => ({ dari: x.dari, sampai: x.sampai, label: `tahun ${x.dari.slice(0, 4)}` }));
    return { xs, asal: xs, bawaan };
  }
  const panjang = (x: PeriodeData) => (Number(x.sampai.slice(0, 4)) - Number(x.dari.slice(0, 4))) * 12 + Number(x.sampai.slice(5, 7)) - Number(x.dari.slice(5, 7)) + 1;
  if (c.bagi === "bulan" && ws.length === 1 && panjang(ws[0]) > 12) return { alasan: "Rincian per bulan hanya bisa kubaca untuk paling banyak 12 bulan", calon: [], bacaan: [] };
  if (sifat.waktu === "titik") {
    if (ws.some((x) => x.bentuk === "dari" || x.sejak)) return { alasan: "Saldonya hanya bisa kubaca pada satu tanggal", calon: ws.map((x) => ({ dari: x.sampai, sampai: x.sampai, label: x.label })) };
    const xs = ws.map((x) => {
      const sampai = x.bentuk === "awal" ? new Date(Date.parse(`${x.dari}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10) : x.sampai;
      return { dari: `${sampai.slice(0, 4)}-01-01`, sampai, label: `per ${labelTanggal(sampai)}${x.bentuk === "awal" && !x.induk.label.includes("sampai") ? ` (awal ${x.induk.label})` : ""}` };
    });
    const asal = ws.map((x) => ({ dari: x.dari, sampai: x.sampai, label: x.label, penuh: x.penuh }));
    if (xs.length === 1 && !bawaan && c.banding !== "tidak") { const l = periodeSebelum(ws[0], c.banding, kini); return { xs: [{ dari: `${l.sampai.slice(0, 4)}-01-01`, sampai: l.sampai, label: `per ${labelTanggal(l.sampai)}` }, ...xs], asal, bawaan }; }
    if (c.bagi === "bulan" && xs.length === 1) return { xs: bulanDalam(ws[0], kini).map((m) => ({ dari: `${m.sampai.slice(0, 4)}-01-01`, sampai: m.sampai, label: `per ${labelTanggal(m.sampai)}` })), asal, bawaan };
    return { xs, asal, bawaan };
  }

  const ujungKas = c.alat === "arus_kas" && /^kas_/.test(c.fokus);
  if (ujungKas) ws = ws.map((x) => (x.bentuk === (c.fokus === "kas_awal" ? "awal" : "akhir") ? { ...x.induk, bentuk: "rentang", induk: x.induk } : x));
  const kabur = ws.find((x) => x.bentuk !== "rentang");
  if (kabur) {
    const hari = rentang(kabur.dari, kabur.sampai, kini), bulan = kabur.bentuk === "awal" || kabur.bentuk === "akhir" ? bacaWaktu(labelTanggal(kabur.dari).replace(/^\d+ /, ""), kini).periode : [];
    const calon = kabur.bentuk === "dari" ? [rentang(kabur.dari, kini, kini), kabur.induk] : kabur.bentuk === "sampai" ? [kabur, kabur.induk] : kabur.bentuk === "per" ? [rentang(`${kabur.dari.slice(0, 4)}-01-01`, kabur.sampai, kini), hari] : [kabur.induk, ...bulan, hari];
    return { alasan: "Periodenya bisa dibaca lebih dari satu cara", calon };
  }
  if (ws.length > 1 && (c.bagi === "perusahaan" || c.daftar)) return { alasan: "Rinciannya hanya bisa kutampilkan untuk satu periode", calon: ws };
  let xs: PeriodeData[] = ws.map((x) => ({ dari: x.dari, sampai: x.sampai, label: x.label, penuh: x.penuh }));
  const asal = xs, semua = xs[0].label === SEMUA_WAKTU;
  if (c.banding !== "tidak" && xs.length === 1 && !semua) xs = [periodeSebelum(xs[0], c.banding, kini), xs[0]];
  if (c.bagi === "bulan" && asal.length === 1) xs = bulanDalam(asal[0], kini);
  return { xs, asal, bawaan };
}

export function gabungTotal(w: Waktu, s: string, kini: string): Waktu {
  const xs = [...w.periode].sort((a, b) => a.dari.localeCompare(b.dari));
  if (xs.length < 2 || w.banding !== "tidak" || !/\b(total|totalnya|jumlah|jumlahnya|digabung)\b/.test(s) || xs.some((x) => x.bentuk !== "rentang")) return w;
  if (xs.some((x, i) => i > 0 && Date.parse(x.dari) - Date.parse(xs[i - 1].sampai) !== 86_400_000)) return w;
  const satu = rentang(xs[0].dari, xs.at(-1)!.sampai, kini);
  return { ...w, periode: [{ ...satu, bentuk: "rentang", induk: satu }], kata: w.kata.map((t, i) => (t.k === "dan" && w.kata[i - 1]?.pakai && w.kata[i + 1]?.pakai ? { ...t, pakai: true } : t)) };
}

export const waktuDari = (periode: PeriodeData[]): Waktu => ({ periode: periode.map((x) => ({ ...x, bentuk: "rentang", induk: x })), sisa: [], banding: "tidak", kata: [] });

export const waktuPas = (b: Terbaca, w: Waktu, x: Kalimat, warisan = false): boolean => {
  const n = w.periode.length, tulis = x.tok.filter((t) => t.k === "W").length;
  if (b.duaWaktu) return !w.sisa.length && (n > 1 || (n === 1 && w.banding !== "tidak")) && tulis > 0;
  if (n === 1 && b.isi.every((i) => !i.waktu && (SIFAT[i.alat].waktu === "titik" ? w.periode[0].bentuk === "rentang" && w.kata.some((t) => /^(sampai|hingga|sd)$/.test(t.k)) : SIFAT[i.alat].waktu === "rentang" && w.kata.some((t) => t.pakai && t.k === "per")))) return false;
  if (n === 1 && w.kata.some((t) => t.pakai && t.k === "atau")) return false;
  if (n === 1 && b.isi.some((i) => i.bagi === "bulan") && w.periode[0].dari.slice(0, 7) === w.periode[0].sampai.slice(0, 7)) return false;
  return w.banding === "tidak" && n <= 1 && (w.sisa.length > 0 || warisan || n === tulis);
};

export const ujung = (p: SatuWaktu): string => (p.bentuk === "sampai" ? [p.sampai, p.penuh ?? "", p.induk.penuh ?? p.induk.sampai].sort().at(-1)! : p.penuh ?? p.sampai);
const tambahTahun = (iso: string, n: number): string => {
  const [t, b, d] = iso.split("-").map(Number), akhir = (x: number) => new Date(Date.UTC(x, b, 0)).getUTCDate();
  return `${t + n}-${iso.slice(5, 7)}-${String(d === akhir(t) ? akhir(t + n) : Math.min(d, akhir(t + n))).padStart(2, "0")}`;
};
export function terdekat(w: Waktu, kini: string): Waktu[] {
  const [p] = w.periode;
  if (!p?.tanpaTahun || w.periode.length !== 1) return [w];
  const bulan = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)), jarak = (n: number) => Math.abs(bulan(tambahTahun(ujung(p), n)) - bulan(kini)), pilih = [-1, 0, 1, 2], dekat = Math.min(...pilih.map(jarak));
  const geser = (x: PeriodeData, n: number): PeriodeData => ({ ...x, dari: tambahTahun(x.dari, n), sampai: tambahTahun(x.penuh ?? x.sampai, n), penuh: undefined });
  return pilih.filter((n) => jarak(n) === dekat).map((n) => ({ ...w, periode: [{ ...p, ...(n ? geser(p, n) : {}), induk: n ? geser(p.induk, n) : p.induk, tanpaTahun: undefined, terdekat: true }] }));
}
export function waktuUntuk(i: Isi, w: Waktu, kini: string): Waktu | null {
  const [p] = w.periode;
  if (!p || !i.waktu) return w;
  if (i.waktu === "posisi") return p.dari === p.sampai || p.bentuk === "per" ? w : null;
  const akhir = ujung(p), dari = p.bentuk === "sampai" || (i.waktu === "mau" && p.dari < kini && !(p.terdekat && akhir < kini)) ? kini : p.dari;
  if (p.bentuk !== "rentang" && p.bentuk !== "sampai") return null;
  if (akhir < dari) return null;
  const satu = { dari, sampai: akhir, label: tanggalLengkap({ dari, sampai: akhir, label: "" }) };
  return { ...w, periode: [{ ...satu, bentuk: "rentang", induk: satu, terdekat: p.terdekat }] };
}

export const setahun = (p: PeriodeData) => p.dari.endsWith("-01-01") && p.sampai === `${p.dari.slice(0, 4)}-12-31`;
