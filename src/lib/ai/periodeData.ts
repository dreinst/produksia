/*
 * Membaca periode dari pertanyaan ("bulan lalu", "November", "kuartal 3 2025") dengan aturan tetap, jadi batas
 * tanggalnya tidak bergantung pada hitungan model. Semua tanggal berbentuk YYYY-MM-DD menurut waktu Jakarta.
 */
export type PeriodeData = { dari: string; sampai: string; label: string };

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const SINGKAT = ["jan(?:uari)?", "feb(?:ruari)?", "mar(?:et)?", "apr(?:il)?", "mei", "jun(?:i)?", "jul(?:i)?", "agu(?:stus)?|ags", "sep(?:t|tember)?", "okt(?:ober)?", "nov(?:ember)?", "des(?:ember)?"];
const NAMA_BULAN = SINGKAT.map((s) => `(?:${s})`).join("|");
const dua = (n: number) => String(n).padStart(2, "0");
const isoUtc = (d: Date) => d.toISOString().slice(0, 10);
const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
const geserHari = (iso: string, n: number) => isoUtc(new Date(utc(iso).getTime() + n * 86_400_000));
const akhirBulan = (t: number, b: number) => new Date(Date.UTC(t, b, 0)).getUTCDate();
const pecah = (iso: string) => iso.split("-").map(Number) as [number, number, number];

export function labelTanggal(iso: string): string {
  const [t, b, h] = pecah(iso);
  return `${h} ${BULAN[b - 1]} ${t}`;
}

/** Rentang dengan label. Bila sedang berjalan, akhirnya hari ini, sama dengan bawaan halaman laporan. */
export function rentang(dari: string, sampai: string, kini: string): PeriodeData {
  const akhir = dari <= kini && kini < sampai ? kini : sampai;
  const [t, b, h] = pecah(dari), [t2, b2, h2] = pecah(akhir);
  let label = `${labelTanggal(dari)} sampai ${labelTanggal(akhir)}`;
  if (dari === akhir) label = labelTanggal(dari);
  else if (h === 1 && t === t2 && h2 === akhirBulan(t2, b2)) label = b === b2 ? `${BULAN[b - 1]} ${t}` : b === 1 && b2 === 12 ? `tahun ${t}` : `${BULAN[b - 1]} sampai ${BULAN[b2 - 1]} ${t}`;
  else if (t === t2) label = b === b2 ? `${h} sampai ${labelTanggal(akhir)}` : `${h} ${BULAN[b - 1]} sampai ${labelTanggal(akhir)}`;
  return { dari, sampai: akhir, label };
}
const bulanPenuh = (t: number, b: number, kini: string, sampaiB = b) => {
  const mulai = new Date(Date.UTC(t, b - 1, 1)), akhir = new Date(Date.UTC(t, sampaiB - 1, 1));
  return rentang(isoUtc(mulai), `${isoUtc(akhir).slice(0, 8)}${dua(akhirBulan(akhir.getUTCFullYear(), akhir.getUTCMonth() + 1))}`, kini);
};
export const tahunPenuh = (t: number, kini: string) => rentang(`${t}-01-01`, `${t}-12-31`, kini);

/** Rentang yang sama satu bulan atau satu tahun sebelumnya. Bulan utuh tetap bulan utuh. */
export function periodeSebelum(p: PeriodeData, cara: "sebelumnya" | "tahun_sebelumnya", kini: string): PeriodeData {
  const [t, b, h] = pecah(p.dari), [t2, b2, h2] = pecah(p.sampai);
  if (cara === "tahun_sebelumnya" || (b === 1 && h === 1 && (b2 - b > 2 || t2 > t))) return rentang(`${t - 1}-${dua(b)}-${dua(Math.min(h, akhirBulan(t - 1, b)))}`, `${t2 - 1}-${dua(b2)}-${dua(h2 === akhirBulan(t2, b2) ? akhirBulan(t2 - 1, b2) : Math.min(h2, akhirBulan(t2 - 1, b2)))}`, kini);
  if (h === 1) {
    const n = (t2 - t) * 12 + b2 - b + 1, awal = new Date(Date.UTC(t, b - 1 - n, 1)), ujung = new Date(Date.UTC(t2, b2 - 1 - n, 1)), habis = akhirBulan(ujung.getUTCFullYear(), ujung.getUTCMonth() + 1);
    return rentang(isoUtc(awal), `${isoUtc(ujung).slice(0, 8)}${dua(h2 === akhirBulan(t2, b2) ? habis : Math.min(h2, habis))}`, kini);
  }
  const lama = Math.round((utc(p.sampai).getTime() - utc(p.dari).getTime()) / 86_400_000) + 1;
  return rentang(geserHari(p.dari, -lama), geserHari(p.sampai, -lama), kini);
}

/** Bulan demi bulan di dalam periode, paling banyak dua belas yang terakhir. */
export function bulanDalam(p: PeriodeData, kini: string): PeriodeData[] {
  const [t, b] = pecah(p.dari), [t2, b2] = pecah(p.sampai), n = (t2 - t) * 12 + b2 - b + 1;
  return Array.from({ length: n }, (_, i) => bulanPenuh(t, b + i, kini)).slice(-12);
}

/** Semua periode yang disebut, dari yang paling lama. Kosong bila tidak ada yang disebut. */
export function bacaPeriodeTanya(teks: string, kini: string): PeriodeData[] {
  let s = ` ${teks.toLowerCase().replace(/[^\p{L}\p{N}/-]+/gu, " ")} `;
  const [t, b, h] = pecah(kini), hasil: PeriodeData[] = [];
  const ambil = (pola: RegExp, buat: (m: RegExpMatchArray) => PeriodeData | null) => {
    s = s.replace(pola, (...a) => {
      const p = buat(a.slice(0, -2) as unknown as RegExpMatchArray);
      if (p && !hasil.some((x) => x.dari === p.dari && x.sampai === p.sampai)) hasil.push(p);
      return " | ";
    });
  };
  const LALU = "(ini|lalu|kemarin|kemaren|sebelumnya|berjalan|sekarang)", mundur = (x: string) => (/ini|berjalan|sekarang/.test(x) ? 0 : 1);
  const nomorBulan = (x: string) => SINGKAT.findIndex((p) => new RegExp(`^(?:${p})$`).test(x)) + 1;
  const tahunBulan = (bln: number, thn?: string) => (thn ? Number(thn) : bln > b ? t - 1 : t);

  // "periode yang sama tahun lalu" adalah pembanding, ditangani lewat isian banding
  s = s.replace(/ (periode |bulan |rentang )?(yang |yg )?sama (di |pada )?tahun (lalu|kemarin|sebelumnya) /g, " | ");
  const tahunLain = s.match(/ (20\d\d) /g)?.map(Number) ?? [], satuTahun = new Set(tahunLain).size === 1 ? String(tahunLain[0]) : undefined;

  ambil(/ (20\d\d-\d\d-\d\d) (?:sampai|hingga|sd|s\/d|-) (20\d\d-\d\d-\d\d)(?= )/g, (m) => (isNaN(utc(m[1]).getTime()) || isNaN(utc(m[2]).getTime()) || m[1] > m[2] ? null : rentang(m[1], m[2], kini)));
  ambil(new RegExp(` (\\d{1,2}) (${NAMA_BULAN})(?: (20\\d\\d))?(?= )`, "g"), (m) => {
    const bln = nomorBulan(m[2]), thn = tahunBulan(bln, m[3] ?? satuTahun), hr = Number(m[1]);
    return hr >= 1 && hr <= akhirBulan(thn, bln) ? rentang(`${thn}-${dua(bln)}-${dua(hr)}`, `${thn}-${dua(bln)}-${dua(hr)}`, kini) : null;
  });
  ambil(new RegExp(` (${NAMA_BULAN})(?: (20\\d\\d))? (?:sampai|hingga|sd|s\\/d|-) (${NAMA_BULAN})(?: (20\\d\\d))?(?= )`, "g"), (m) => {
    const a = nomorBulan(m[1]), z = nomorBulan(m[3]), tz = tahunBulan(z, m[4] ?? m[2]), ta = m[2] ? Number(m[2]) : a > z ? tz - 1 : tz;
    return tz < ta ? null : bulanPenuh(ta, a, kini, z + (tz - ta) * 12);
  });
  ambil(new RegExp(` (?:bulan )?(${NAMA_BULAN}) tahun lalu(?= )`, "g"), (m) => bulanPenuh(t - 1, nomorBulan(m[1]), kini));
  ambil(new RegExp(` (${NAMA_BULAN})(?: tahun)?(?: (20\\d\\d))?(?= )`, "g"), (m) => bulanPenuh(tahunBulan(nomorBulan(m[1]), m[2] ?? satuTahun), nomorBulan(m[1]), kini));
  ambil(/ (?:kuartal|triwulan|q|tw)(?: ke)?[ -]?([1-4]|i{1,3}|iv)(?: tahun)?(?: (20\d\d|ini|lalu))?(?= )/g, (m) => {
    const q = /\d/.test(m[1]) ? Number(m[1]) : m[1] === "iv" ? 4 : m[1].length, awal = (q - 1) * 3 + 1;
    const thn = m[2] === "lalu" ? t - 1 : m[2] && m[2] !== "ini" ? Number(m[2]) : satuTahun ? Number(satuTahun) : awal > b ? t - 1 : t;
    return bulanPenuh(thn, awal, kini, awal + 2);
  });
  ambil(new RegExp(` (?:kuartal|triwulan) ${LALU}(?= )`, "g"), (m) => {
    const awal = Math.floor((b - 1) / 3) * 3 + 1 - 3 * mundur(m[1]);
    return bulanPenuh(t, awal, kini, awal + 2);
  });
  ambil(/ semester(?: ke)? ([12]|i{1,2})(?: tahun)?(?: (20\d\d))?(?= )/g, (m) => {
    const ke = m[1] === "2" || m[1] === "ii" ? 2 : 1, awal = ke === 2 ? 7 : 1;
    return bulanPenuh(m[2] ? Number(m[2]) : awal > b ? t - 1 : t, awal, kini, awal + 5);
  });
  ambil(/ (\d{1,2}) (hari|minggu|bulan|tahun) (?:terakhir|belakangan)(?: ini)?(?= )/g, (m) => {
    const n = Number(m[1]);
    if (!n) return null;
    if (m[2] === "hari" || m[2] === "minggu") return rentang(geserHari(kini, 1 - n * (m[2] === "hari" ? 1 : 7)), kini, kini);
    return bulanPenuh(m[2] === "bulan" ? t : t - n + 1, m[2] === "bulan" ? b - n + 1 : 1, kini, m[2] === "bulan" ? b : 12 * n);
  });
  ambil(new RegExp(` bulan ${LALU}(?= )`, "g"), (m) => bulanPenuh(t, b - mundur(m[1]), kini));
  ambil(new RegExp(` tahun ${LALU}(?= )`, "g"), (m) => tahunPenuh(t - mundur(m[1]), kini));
  ambil(new RegExp(` minggu ${LALU}(?= )`, "g"), (m) => {
    const senin = geserHari(kini, -((new Date(Date.UTC(t, b - 1, h)).getUTCDay() + 6) % 7) - 7 * mundur(m[1]));
    return rentang(senin, geserHari(senin, 6), kini);
  });
  ambil(/ (?:tahun )?(20\d\d)(?: (?:sampai|hingga|sd|s\/d) | ?- ?)(20\d\d)(?= )/g, (m) => (m[1] > m[2] ? null : rentang(`${m[1]}-01-01`, `${m[2]}-12-31`, kini)));
  ambil(/ (?:tahun )?(20\d\d)(?= )/g, (m) => tahunPenuh(Number(m[1]), kini));
  ambil(/ (?:hari ini|today)(?= )/g, () => rentang(kini, kini, kini));
  ambil(/ (?:kemarin|kemaren)(?= )/g, () => rentang(geserHari(kini, -1), geserHari(kini, -1), kini));
  return hasil.sort((x, y) => (x.dari < y.dari ? -1 : x.dari > y.dari ? 1 : 0)).slice(-4);
}
