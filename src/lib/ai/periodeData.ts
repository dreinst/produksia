/*
 * Membaca periode dari pertanyaan ("bulan lalu", "5 sampai 20 November", "sejak Oktober") dengan aturan tetap, jadi
 * batas tanggalnya tidak bergantung pada hitungan model. Semua tanggal berbentuk YYYY-MM-DD menurut waktu Jakarta.
 *
 * Kata yang terpakai ditandai di `kata`. Selebihnya diperiksa pahamData.ts: kata yang tidak dimengerti siapa pun
 * membuat jawabannya berupa pilihan, bukan angka. Penunjuk waktu yang terbaca setengah masuk `sisa`.
 */
export type PeriodeData = { dari: string; sampai: string; label: string; /** akhir yang sebenarnya bila `sampai` dipotong di hari ini, misalnya 31 Desember untuk "bulan ini" */ penuh?: string };

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const SINGKAT = ["jan(?:uari)?|januwari", "[fp]eb(?:ruari|uari)?", "mar(?:et)?|mrt", "apr(?:il)?", "mei|may", "jun[iy]?|june", "jul[iy]?", "ag(?:u|s|t|st|stus|ustus|ts)|aug|august", "sep(?:t|tember)?", "o[kc]t(?:ober)?", "no[vp](?:ember)?", "de[sc](?:ember)?"];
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

/** Rentang dengan tanggalnya ditulis lengkap, misalnya "1 sampai 30 November 2026". */
export function tanggalLengkap(p: PeriodeData): string {
  const [t, b, h] = pecah(p.dari), [t2, b2] = pecah(p.sampai), akhir = labelTanggal(p.sampai);
  if (p.dari === "2000-01-01") return `semua waktu sampai ${akhir}`;
  return p.dari === p.sampai ? akhir : t === t2 && b === b2 ? `${h} sampai ${akhir}` : t === t2 ? `${h} ${BULAN[b - 1]} sampai ${akhir}` : `${labelTanggal(p.dari)} sampai ${akhir}`;
}

/** Rentang dengan label. Bila sedang berjalan, akhirnya hari ini, sama dengan bawaan halaman laporan. */
export function rentang(dari: string, sampai: string, kini: string): PeriodeData {
  const akhir = dari <= kini && kini < sampai ? kini : sampai;
  const [t, b, h] = pecah(dari), [t2, b2, h2] = pecah(akhir);
  let label = `${labelTanggal(dari)} sampai ${labelTanggal(akhir)}`;
  if (dari === akhir) label = labelTanggal(dari);
  else if (h === 1 && t === t2 && h2 === akhirBulan(t2, b2)) label = b === b2 ? `${BULAN[b - 1]} ${t}` : b === 1 && b2 === 12 ? `tahun ${t}` : `${BULAN[b - 1]} sampai ${BULAN[b2 - 1]} ${t}`;
  else if (t === t2) label = b === b2 ? `${h} sampai ${labelTanggal(akhir)}` : `${h} ${BULAN[b - 1]} sampai ${labelTanggal(akhir)}`;
  return { dari, sampai: akhir, label, ...(akhir === sampai ? {} : { penuh: sampai }) };
}
const bulanPenuh = (t: number, b: number, kini: string, sampaiB = b) => {
  const mulai = new Date(Date.UTC(t, b - 1, 1)), akhir = new Date(Date.UTC(t, sampaiB - 1, 1));
  return rentang(isoUtc(mulai), `${isoUtc(akhir).slice(0, 8)}${dua(akhirBulan(akhir.getUTCFullYear(), akhir.getUTCMonth() + 1))}`, kini);
};
export const tahunPenuh = (t: number, kini: string) => rentang(`${t}-01-01`, `${t}-12-31`, kini);

const geserBulan = (iso: string, n: number) => {
  const [t, b, h] = pecah(iso), awal = new Date(Date.UTC(t, b - 1 + n, 1)), habis = akhirBulan(awal.getUTCFullYear(), awal.getUTCMonth() + 1);
  return `${isoUtc(awal).slice(0, 8)}${dua(h === akhirBulan(t, b) ? habis : Math.min(h, habis))}`;
};
const jarakHari = (a: string, b: string) => Math.round((utc(b).getTime() - utc(a).getTime()) / 86_400_000);

export function samaTanggal(lama: PeriodeData, baru: PeriodeData, kini: string): PeriodeData {
  if (!baru.penuh || lama.penuh || lama.dari >= baru.dari) return lama;
  const [t, b, h] = pecah(lama.dari), [t2, b2, h2] = pecah(baru.dari), n = (t2 - t) * 12 + b2 - b;
  const sampai = h === h2 && lama.sampai === geserBulan(baru.penuh, -n) ? geserBulan(baru.sampai, -n)
    : jarakHari(lama.dari, lama.sampai) === jarakHari(baru.dari, baru.penuh) ? geserHari(lama.dari, jarakHari(baru.dari, baru.sampai)) : lama.sampai;
  return sampai >= lama.sampai ? lama : { ...lama, ...rentang(lama.dari, sampai, kini) };
}
export const sandingkan = <T extends PeriodeData>(xs: T[], kini: string): T[] => {
  const baru = xs.find((x) => x.penuh);
  return baru ? xs.map((x) => ({ ...x, ...samaTanggal(x, baru, kini) })) : xs;
};

/** Rentang yang sama satu bulan atau satu tahun sebelumnya. Bulan utuh tetap bulan utuh. */
export function periodeSebelum(p: PeriodeData, cara: "sebelumnya" | "tahun_sebelumnya", kini: string): PeriodeData {
  const [t, b, h] = pecah(p.dari), [t2, b2, h2] = pecah(p.sampai);
  if (p.penuh && cara === "sebelumnya") {
    const [t3, b3, h3] = pecah(p.penuh), n = (t3 - t) * 12 + b3 - b + 1, hari = jarakHari(p.dari, p.penuh) + 1;
    const mundur = h === 1 && h3 === akhirBulan(t3, b3) ? (b === 1 && n > 6 ? 12 : n) : 0;
    return samaTanggal(mundur ? rentang(geserBulan(p.dari, -mundur).slice(0, 8) + "01", geserBulan(p.penuh, -mundur), kini) : rentang(geserHari(p.dari, -hari), geserHari(p.dari, -1), kini), p, kini);
  }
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


/**
 * "rentang" bisa dipakai apa adanya. Selebihnya hanya jelas untuk saldo pada satu tanggal: "awal tahun 2026", "akhir
 * bulan lalu", "per 31 Oktober", dan "sampai Oktober" (tanpa awal). "dari" adalah "dari Januari" tanpa akhir, yang bisa
 * berarti sejak Januari atau Januari saja.
 */
export type SatuWaktu = PeriodeData & { bentuk: "rentang" | "awal" | "akhir" | "per" | "sampai" | "dari"; /** periode yang disebut utuh, misalnya tahun 2026 untuk "awal tahun 2026" */ induk: PeriodeData; /** ditulis dengan "sejak" atau "setelah", jadi bukan keadaan pada satu tanggal */ sejak?: true; /** nama bulan tanpa tahun; tahunnya dipilih menurut "terakhir terjadi" */ tanpaTahun?: true; /** tahun jatuh temponya dipilih yang paling dekat dengan hari ini */ terdekat?: true };
export type Waktu = {
  periode: SatuWaktu[];
  /** kata penunjuk waktu yang tidak dimengerti, atau yang punya lebih dari satu cara baca */
  sisa: string[];
  /** cara baca yang mungkin untuk `sisa`; satu isi bisa dua periode yang dibandingkan */
  calon?: PeriodeData[][];
  banding: "tidak" | "sebelumnya" | "tahun_sebelumnya";
  /** semua kata di pertanyaan; `pakai` berarti sudah dimengerti sebagai waktu */
  kata: { k: string; pakai: boolean }[];
};

const ANGKA: Record<string, number> = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11 };
const NAMA_BULAN = SINGKAT.map((x) => `(?:${x})`).join("|"), URUTAN: Record<string, string> = { pertama: "1", kesatu: "1", kedua: "2", ketiga: "3", keempat: "4" };
const RUTIN: [RegExp, string | ((...x: string[]) => string)][] = [
  // "Agustus-2025", "Q3/2025", "H1-2026", "3Q25": garisnya bagian dari satu periode, bukan rentang
  [new RegExp(`\\b(${NAMA_BULAN})\\b\\.? ?[-/.–] ?((?:19|20)\\d\\d)\\b(?![-/.]\\d)`, "g"), "$1 $2"], [/\b([1-4]) ?q ?(?:20)?(\d\d)\b/g, "q$1 20$2"], [/\b([12]) ?h ?(?:20)?(\d\d)\b/g, "h$1 20$2"],
  [/\b(q|h|tw|smt|sem|kuartal|kwartal|triwulan|semester)( ?-? ?)([1-4]|i{1,3}|iv) ?[-/.'’] ?((?:19|20)?\d\d)\b/g, (_, a: string, _j, n: string, t: string) => `${a} ${n} ${t.length === 2 ? `20${t}` : t}`],
  [new RegExp(`\\b(${NAMA_BULAN}) ?['’](\\d\\d)\\b`, "g"), "$1 20$2"], [/\bh ?([12])\b/g, " semester $1 "], [/\bparuh\b/g, "semester"], [/\btahun (buku|fiskal|anggaran)(?= (?:19|20)\d\d\b)/g, "tahun"], [/\b(mtd|month to date)\b/g, "bulan ini"],
  [new RegExp(`\\b(?:ytd|year to date) (?=(?:${NAMA_BULAN})\\b)`, "g"), "januari sampai "],
  // minggu di dalam bulan dihitung dari tanggal 1; rentangnya ditulis di jawaban
  [new RegExp(`\\bminggu (?:ke ?)?(pertama|kedua|ketiga|keempat|[1-4]) (?:di |bulan |pada )*(?=(?:${NAMA_BULAN})\\b)`, "g"), (_, n) => { const i = Number(URUTAN[n] ?? n); return `${i * 7 - 6} sampai ${i * 7} `; }],
  [new RegExp(`\\b(${NAMA_BULAN}|(?:19|20)\\d\\d|q[1-4]) ?, ?(?=(?:dan )?(?:${NAMA_BULAN}|(?:19|20)\\d\\d|q[1-4])\\b)(?:dan )?`, "g"), "$1 dan "],
  [/\bs ?[/.] ?d\b\.?|\bsd\b|\bsampe\b|\bsampek\b|\bsmp\b|\bhingga\b|\buntil\b/g, " sampai "], [/[–—]/g, "-"], [/\b(taun|thn|th)\b/g, "tahun"], [/\b(bln|wulan|sasi)\b/g, "bulan"], [/\b(tgl|tggl)\b/g, "tanggal"], [/\b(kemaren|kmrn|wingi)\b/g, "kemarin"],
  [/\b(kwartal|quarter|triwulan|tw)\b/g, "kuartal"], [/\bq ?-? ?([1-4])\b/g, " kuartal $1 "], [/\b(smt|sem)\b/g, "semester"], [/\bdua belas\b/g, "12"], [/\bsetengah tahun\b/g, "6 bulan"],
  [/\bse(hari|minggu|bulan|tahun)\b(?! (?:sekali|penuh))/g, "1 $1"], // "tiga bulan september" bukan tanggal 3 September, sedangkan "tanggal 3 bulan september" dan "1-15 bulan november" memang tanggal
  [new RegExp(`(?<!(?:tanggal|sampai|-) ?)\\b(\\d{1,2}|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas) bulan (?=(?:${NAMA_BULAN})\\b)`, "g"), "$1 buah bulan "],
  [/\b(satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas)\b(?= (?:hari|minggu|bulan|tahun|kuartal|triwulan|semester)\b)/g, "@$1"], [/\b(?<=(?:tanggal|tgl) )(satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas)\b/g, "@$1"],
  [/\b(last|previous) (month|year|week)\b/g, "$2 lalu"], [/\bthis (month|year|week)\b/g, "$1 ini"], [/\bnext (month|year|week)\b/g, "$1 depan"], [/\bmonth\b/g, "bulan"], [/\byear\b/g, "tahun"], [/\bweek\b/g, "minggu"], [/\btoday\b/g, "hari ini"], [/\byesterday\b/g, "kemarin"],
  [/\b(ytd|year to date|tahun berjalan)\b/g, "tahun ini"], [/\bbulan berjalan\b/g, "bulan ini"], [/\byang lalu\b|\byg lalu\b/g, "lalu"], [/\bbelakangan ini\b|\bbelakangan\b/g, "terakhir"],
];
const BULAN_KE = SINGKAT.map((p) => new RegExp(`^(?:${p})$`));
/** "kuartal ketiga" dan "semester kedua" */
const ORDINAL = /\b(kuartal|semester) (?:yang )?(pertama|kesatu|kedua|ketiga|keempat)\b/g;
const nomorBulan = (k: string | undefined) => (k ? BULAN_KE.findIndex((p) => p.test(k)) + 1 : 0);
const angka = (k: string | undefined, maks = 99) => (k && /^\d{1,2}$/.test(k) && Number(k) >= 1 && Number(k) <= maks ? Number(k) : 0);
const romawi = (k: string | undefined, maks: number) => angka(k, maks) || (k && ["i", "ii", "iii", "iv"].slice(0, maks).indexOf(k) + 1) || 0;
const tahunnya = (k: string | undefined) => (k && /^(?:19|20)\d\d$/.test(k) ? Number(k) : 0);
const sahTanggal = (t: number, b: number, h: number) => b >= 1 && b <= 12 && h >= 1 && h <= akhirBulan(t, b);
const iso = (t: number, b: number, h: number) => `${t}-${dua(b)}-${dua(h)}`;

/** Potongan kalimat menjadi kata. Tanggal bergaris tetap satu kata, rentang seperti "jan-mar" dipecah. */
function kataWaktu(teks: string): string[] {
  let s = ` ${teks.normalize("NFKC").toLowerCase()} `;
  for (const [p, g] of RUTIN) s = s.replace(p, g as string);
  s = s.replace(ORDINAL, (_, a: string, n: string) => `${a} ${URUTAN[n]}`);
  s = s.replace(/@(\p{L}+)/gu, (_, k: string) => String(ANGKA[k]));
  s = s.replace(new RegExp(`\\b(${SINGKAT.map((x) => `(?:${x})`).join("|")})((?:19|20)\\d\\d)\\b`, "g"), "$1 $2");
  // tahun-bulan-tanggal, tanggal/bulan/tahun, bulan/tahun, tanggal/bulan
  s = s.replace(/\b((?:19|20)\d\d)[-/.](\d{1,2})[-/.](\d{1,2})\b/g, " #$3/$2/$1 ").replace(/(?<![#\d/])\b(\d{1,2}) ?[-/.] ?(\d{1,2}) ?[-/.] ?((?:19|20)?\d\d)\b(?![/\d])/g, " #$1/$2/$3 ").replace(/(?<![#\d/-])\b((?:19|20)\d\d)[-/](\d{1,2})\b(?![-/\d])/g, " #$2/$1 ").replace(/(?<![#\d/.-])\b(\d{1,2})[-/]((?:19|20)\d\d)\b/g, " #$1/$2 ").replace(/(?<![#\d/])\b(\d{1,2})\/(\d{1,2})\b(?![/\d])/g, " #$1/$2 ");
  return s.replace(/-/g, " - ").replace(/[^\p{L}\p{N}#/%-]+/gu, " ").trim().split(/\s+/).filter(Boolean);
}

type Jenis = "hari" | "bulan" | "kuartal" | "semester" | "tahun" | "lain";
/** Satu penunjuk waktu. `tahun` 0 berarti tidak ditulis, `bulan` 0 berarti baru tanggalnya ("5" pada "5 sampai 20 November"). */
type Atom = { jenis: Jenis; tahun: number; bulan: number; hari: number; tetap?: PeriodeData; depan?: boolean; relatif?: "bulan" | "tahun" | "lain"; sejajar?: boolean; lanjut: number };

/** Kata yang membandingkan dua periode atau menanyakan perubahannya. */
const MEMBANDINGKAN = /^(naik\w*|turun\w*|kenaikan|penurunan|membaik|memburuk|beda|bedanya|perbedaan|selisih|selisihnya|lebih|berubah|perubahan\w*|pertumbuhan|tumbuh|bertumbuh|growth|gedean|besaran|\w*banding\w*|vs|versus|lawan|daripada)$/;
const SAMBUNG = /^(dan|vs|versus|lawan|dibanding|dibandingkan|banding|dengan|sama|atau|terhadap|serta|sm|ama|&)$/;
const HARI_KE = /^(senin|selasa|rabu|kamis|jumat|sabtu|ahad)$/;
/** Kata yang menunjuk waktu. Bila tidak terpakai, periodenya belum jelas. */
const PENANDA = /^(?:#.*|(?:19|20)\d\d|sejak|semenjak|semester|kuartal|tanggal|terakhir|kemarin|besok|lusa|minggu|mingguan|harian|tahunan|lalu|depan|awal|akhir|pertengahan|tengah|pertama|dulu|kapan|sampai|sebelumnya|sesudahnya|berikutnya|mendatang|natal|lebaran|ramadan|ramadhan|puasa|idul|imlek|nyepi|liburan|weekend|season|musim|pagi|sore|malam|bulan|tahun|hari|month|year|week|day)$/;

/** Semua penunjuk waktu di pertanyaan, dari yang paling lama. `dasar` adalah periode pertanyaan sebelumnya. */
export function bacaWaktu(teks: string, kini: string, dasar?: PeriodeData, dalam = 0): Waktu {
  const k = kataWaktu(teks), [t, b] = pecah(kini), pakai = new Set<number>(), sisa: string[] = [];
  // bacaan di dalam bacaan hanya untuk potongan pendek yang disusun sendiri, dan tidak pernah lebih dari dua lapis
  if (dalam > 2) return { periode: [], sisa: [teks], kata: k.map((x) => ({ k: x, pakai: false })), banding: "tidak" };
  const tandai = (a: number, z: number) => { for (let i = a; i < z; i++) pakai.add(i); };
  const kuartalKini = Math.floor((b - 1) / 3) + 1, semesterKini = b > 6 ? 2 : 1;

  /** "2025", "tahun 2025", "tahun 25", "tahun lalu" sesudah nama bulan atau kuartal */
  const bacaTahun = (i: number): [number, number] => {
    let n = i;
    if (/^(di|pada|tahun|dari)$/.test(k[n] ?? "") && k[n] !== "tahun" && (k[n + 1] === "tahun" || tahunnya(k[n + 1]))) n++;
    if (tahunnya(k[n])) return [tahunnya(k[n]), n + 1];
    if (k[n] !== "tahun") return [0, i];
    if (tahunnya(k[n + 1])) return [tahunnya(k[n + 1]), n + 2];
    if (/^\d\d$/.test(k[n + 1] ?? "") && !/^(tahun|bulan|hari|minggu)$/.test(k[n + 2] ?? "")) return [2000 + Number(k[n + 1]), n + 2];
    if (/^(ini|sekarang)$/.test(k[n + 1] ?? "")) return [t, n + 2];
    if (/^(lalu|kemarin)$/.test(k[n + 1] ?? "")) return [t - 1, n + 2];
    if (k[n + 1] === "depan") return [t + 1, n + 2];
    return [0, i];
  };
  const atom = (jenis: Jenis, tahun: number, bulan: number, hari: number, lanjut: number, lain: Partial<Atom> = {}): Atom => ({ jenis, tahun, bulan, hari, lanjut, ...lain });
  const pasti = (p: PeriodeData, lanjut: number, lain: Partial<Atom> = {}): Atom => atom("lain", 0, 0, 0, lanjut, { tetap: p, ...lain });
  const rentangMaju = (n: number, satuan: string): PeriodeData => {
    const [, , hh] = pecah(kini), sampai = satuan === "bulan" ? isoUtc(new Date(Math.min(Date.UTC(t, b - 1 + n, hh), Date.UTC(t, b + n, 0)))) : geserHari(kini, satuan === "minggu" ? 7 * n : n);
    return { dari: kini, sampai, label: `${labelTanggal(kini)} sampai ${labelTanggal(sampai)}` };
  };
  const mundur = (x: string | undefined) => (x === "ini" || x === "sekarang" ? 0 : x === "lalu" || x === "kemarin" ? -1 : x === "depan" ? 1 : null);

  /** `bertanggal`: angkanya sudah ditulis sebagai tanggal, jadi "10 bulan lalu" berarti tanggal 10 di bulan lalu */
  const bacaAtom = (i: number, bolehHari = false, bertanggal = false): Atom | null => {
    const x = k[i], y = k[i + 1], z = k[i + 2];
    if (!x) return null;
    if (x.startsWith("#")) {
      const n = x.slice(1).split("/").map(Number);
      if (n.length === 3) { const th = n[2] < 100 ? 2000 + n[2] : n[2]; return sahTanggal(th, n[1], n[0]) ? atom("hari", th, n[1], n[0], i + 1) : null; }
      if (n[1] > 100) return n[0] >= 1 && n[0] <= 12 ? atom("bulan", n[1], n[0], 0, i + 1) : null;
      return null; // "10/11" bisa tanggal, bisa pecahan
    }
    if (x === "tanggal") { const a = bacaAtom(i + 1, true, true); return a?.jenis === "hari" ? a : null; }
    // "5 November 2026"
    if (angka(x, 31)) {
      const m = k[i + 1] === "bulan" ? i + 2 : i + 1, bln = nomorBulan(k[m]) || (m === i + 2 ? angka(k[m], 12) : 0);
      if (bln) { const [th, n] = bacaTahun(m + 1); return atom("hari", th, bln, Number(x), n); }
    }
    if (bertanggal && angka(x, 31) && y === "bulan" && mundur(z) !== null) { const [tt, bb] = pecah(isoUtc(new Date(Date.UTC(t, b - 1 + mundur(z)!, 1)))); return atom("hari", tt, bb, Number(x), i + 3); }
    const jumlah = angka(x);
    // "7 hari ke depan" mulai hari ini
    if (jumlah && /^(hari|minggu|bulan)$/.test(y ?? "") && (z === "depan" || (z === "ke" && k[i + 3] === "depan"))) return pasti(rentangMaju(jumlah, y!), i + (z === "ke" ? 4 : 3), { depan: true });
    if (jumlah && /^(hari|minggu|bulan|tahun)$/.test(y ?? "")) {
      const mulaiBulan = (n: number, tt = t, bb = b) => isoUtc(new Date(Date.UTC(tt, bb - 1 - n, 1)));
      if (z === "terakhir") {
        const [th, n] = bacaTahun(i + 3);
        if (th && th < t && y === "bulan") return pasti(rentang(mulaiBulan(jumlah - 1, th, 12), `${th}-12-31`, kini), n);
        const dari = y === "hari" ? geserHari(kini, 1 - jumlah) : y === "minggu" ? geserHari(kini, 1 - 7 * jumlah) : y === "tahun" ? `${t - jumlah + 1}-01-01` : mulaiBulan(jumlah - 1);
        // "sebulan terakhir" dan "setahun terakhir" dihitung mundur dari hari ini, bukan dari awal bulannya
        if (jumlah === 1 && y === "bulan") return pasti(rentang(geserHari(isoUtc(new Date(Math.min(Date.UTC(t, b - 2, pecah(kini)[2]), Date.UTC(t, b - 1, 0)))), 1), kini, kini), i + 3);
        if (jumlah === 1 && y === "tahun") return pasti(rentang(mulaiBulan(11), kini, kini), i + 3);
        return pasti(rentang(dari, kini, kini), i + 3);
      }
      if (/^(pertama|awal)$/.test(z ?? "") && y === "bulan" && jumlah < 12) {
        const [th, n] = bacaTahun(i + 3);
        return th ? pasti(bulanPenuh(th, 1, kini, jumlah), n) : null;
      }
      if (z === "lalu") {
        if (y === "bulan") { const [tt, bb] = pecah(mulaiBulan(jumlah)); return atom("bulan", tt, bb, 0, i + 3); }
        if (y === "tahun") return atom("tahun", t - jumlah, 0, 0, i + 3);
        if (y === "minggu") { const senin = geserHari(kini, -((utc(kini).getUTCDay() + 6) % 7) - 7 * jumlah); return pasti(rentang(senin, geserHari(senin, 6), kini), i + 3); }
        if (y === "hari") { const [tt, bb, hh] = pecah(geserHari(kini, -jumlah)); return atom("hari", tt, bb, hh, i + 3); }
      }
      return null;
    }
    if (bolehHari && angka(x, 31) && !/^(hari|minggu|bulan|tahun)$/.test(y ?? "")) return atom("hari", 0, 0, Number(x), i + 1);
    const bulanAwal = x === "bulan" ? i + 1 : i, bln = nomorBulan(k[bulanAwal]) || (x === "bulan" ? angka(k[bulanAwal], 12) : 0);
    if (bln && !(x === "bulan" && angka(k[bulanAwal]) && k[bulanAwal + 1] === "terakhir")) {
      const [th, n] = bacaTahun(bulanAwal + 1), arah = k[n];
      if (!th && arah === "depan") return atom("bulan", bln > b ? t : t + 1, bln, 0, n + 1);
      if (!th && /^(ini|lalu|kemarin)$/.test(arah ?? "")) return atom("bulan", arah !== "ini" && bln === b ? t - 1 : bln > b ? t - 1 : t, bln, 0, n + 1);
      return atom("bulan", th, bln, 0, n);
    }
    if (x === "kuartal" || x === "semester") {
      const n = y === "ke" ? i + 2 : y === "-" ? i + 2 : i + 1, maks = x === "kuartal" ? 4 : 2, ke = romawi(k[n], maks), geser = mundur(y), per = 12 / maks;
      if (ke) { const [th, m] = bacaTahun(n + 1); return atom(x, th, (ke - 1) * per + 1, 0, m); }
      if (geser !== null) return pasti(bulanPenuh(t, ((x === "kuartal" ? kuartalKini : semesterKini) - 1 + geser) * per + 1, kini, ((x === "kuartal" ? kuartalKini : semesterKini) - 1 + geser) * per + per), i + 2);
      return null;
    }
    if (tahunnya(x) || x === "tahun") { const [th, n] = bacaTahun(i); if (th) return atom("tahun", th, 0, 0, n); }
    if (/^(bulan|tahun|minggu|kuartal|periode)$/.test(x) && y === "sebelumnya") return atom("lain", 0, 0, 0, i + 2, { relatif: x === "tahun" ? "tahun" : x === "bulan" ? "bulan" : "lain" });
    if (x === "bulan" && mundur(y) !== null) { const [tt, bb] = pecah(isoUtc(new Date(Date.UTC(t, b - 1 + mundur(y)!, 1)))); return atom("bulan", tt, bb, 0, i + 2); }
    if (x === "minggu" && mundur(y) !== null) { const senin = geserHari(kini, -((utc(kini).getUTCDay() + 6) % 7) + 7 * mundur(y)!); return pasti(rentang(senin, geserHari(senin, 6), kini), i + 2); }
    if ((x === "hari" && y === "ini") || (x === "kemarin" && y !== "lusa")) { const [tt, bb, hh] = pecah(x === "hari" ? kini : geserHari(kini, -1)); return atom("hari", tt, bb, hh, x === "hari" ? i + 2 : i + 1); }
    if ((x === "kemarin" && y === "lusa") || (x === "lusa" && y === "kemarin")) { const [tt, bb, hh] = pecah(geserHari(kini, -2)); return atom("hari", tt, bb, hh, i + 2); }
    if (x === "besok") return pasti(rentang(geserHari(kini, 1), geserHari(kini, 1), kini), i + 1);
    return null;
  };

  /** Bulan tanpa tahun berarti yang terakhir terjadi. */
  const jadi = (a: Atom, tahunLain = 0): PeriodeData | null => {
    if (a.tetap) return a.tetap;
    if (a.jenis === "tahun") return tahunPenuh(a.tahun, kini);
    if (!a.bulan) return null;
    const th = a.tahun || tahunLain || (a.bulan > b || (a.bulan === b && a.jenis === "hari" && a.hari > pecah(kini)[2]) ? t - 1 : t);
    if (a.jenis === "hari") return sahTanggal(th, a.bulan, a.hari) ? { ...rentang(iso(th, a.bulan, a.hari), iso(th, a.bulan, a.hari), kini) } : null;
    return bulanPenuh(th, a.bulan, kini, a.bulan + (a.jenis === "kuartal" ? 2 : a.jenis === "semester" ? 5 : 0));
  };

  const hasil: { w: SatuWaktu; atom?: Atom; ujung: number; mulai: number; tahunPinjam: boolean }[] = [];
  let banding: Waktu["banding"] = "tidak";
  const tanpaTahun = (a?: Atom) => !!a && !a.tahun && !a.tetap && a.bulan > 0;
  const simpan = (p: PeriodeData, mulai: number, ujung: number, lain: Partial<SatuWaktu> = {}, a?: Atom, tahunPinjam = false) => {
    tandai(mulai, ujung);
    hasil.push({ w: { ...p, bentuk: "rentang", induk: p, ...lain, ...(tanpaTahun(a) ? { tanpaTahun: true as const } : {}) }, atom: a, mulai, ujung, tahunPinjam });
  };

  // "2025 naik berapa dari 2024": dua periode yang dibandingkan, bukan awal rentang
  const dibandingkan = k.some((x, i) => MEMBANDINGKAN.test(x) || (x === "kurang" && k[i + 1] === "dari"));
  const calon: PeriodeData[][] = [], ragu = (a: number, z: number, xs: (PeriodeData | null)[][]) => {
    sisa.push(k.slice(a, z).join(" "));
    tandai(a, z);
    calon.push(...xs.filter((x): x is PeriodeData[] => x.every((p) => p && p.dari <= p.sampai)));
  };
  const berurut = (x: PeriodeData, y: PeriodeData) => (x.dari <= y.dari ? [x, y] : [y, x]);
  for (let i = 0; i < k.length; ) {
    // "periode yang sama tahun lalu" adalah pembanding
    const sama = k.slice(i, i + 6).join(" ").match(/^(?:(?:periode|bulan|rentang|waktu|tanggal) )?(?:(?:yang|yg) )?sama (?:(?:di|pada) )?tahun (?:lalu|kemarin|sebelumnya)/);
    if (sama) { const n = sama[0].split(" ").length; tandai(i, i + n); banding = "tahun_sebelumnya"; i += n; continue; }
    const semua = k.slice(i, i + 3).join(" ").match(/^(?:selama ini|sepanjang (?:waktu|masa)|semua waktu|(?:sejak|dari) awal(?! (?:bulan|tahun|kuartal|semester|\d|#)))/);
    if (semua && !nomorBulan(k[i + 2])) { const n = semua[0].split(" ").length; simpan({ dari: "2000-01-01", sampai: kini, label: "semua waktu" }, i, i + n); i += n; continue; }

    // "setahun ini" bisa tahun berjalan, bisa dua belas bulan terakhir
    if (k[i] === "1" && /^(minggu|bulan|tahun)$/.test(k[i + 1] ?? "") && k[i + 2] === "ini") {
      const [x, y] = [`${k[i + 1]} ini`, `1 ${k[i + 1]} terakhir`].map((c) => bacaWaktu(c, kini, undefined, dalam + 1).periode[0]);
      if (x.dari === y.dari) simpan(x, i, i + 3); else ragu(i, i + 3, [[x], [y]]);
      i += 3;
      continue;
    }

    let n = i, awalan = "";
    if (/^(sejak|semenjak|mulai|dari|antara|sampai|per|sebelum|setelah|sesudah|selepas)$/.test(k[n])) awalan = k[n++];
    if (awalan === "dari" && dibandingkan && hasil.length) { tandai(i, n); i = n; awalan = ""; }
    // "naik berapa dari Oktober ke November": dua periode yang dibandingkan, bukan rentang
    if (awalan === "dari" && dibandingkan) {
      const x = bacaAtom(n), z = x && !x.relatif && /^(ke|jadi|menjadi)$/.test(k[x.lanjut] ?? "") ? bacaAtom(x.lanjut + 1) : null;
      if (z && !z.relatif && z.jenis !== "hari") { tandai(i, n); i = n; awalan = ""; }
    }
    while (/^(pada|di|dalam|selama|sepanjang)$/.test(k[n] ?? "") && awalan) n++;
    let tepi = "";
    if (/^(awal|akhir)$/.test(k[n] ?? "")) tepi = k[n++];
    let a = bacaAtom(n);
    if (!a && tepi && /^(bulan|tahun)$/.test(k[n] ?? "")) a = k[n] === "tahun" ? atom("tahun", t, 0, 0, n + 1) : atom("bulan", t, b, 0, n + 1);
    if (!a) a = tepi ? null : bacaAtom(n, awalan === "dari" || awalan === "antara" || awalan === "sejak" || awalan === "sampai" || awalan === "sebelum" || awalan === "setelah" || awalan === "sesudah" || /^(-|sampai)$/.test(k[n + 1] ?? "") || (k[n] === "tanggal"));
    if (!a) { i++; continue; }

    // "tahun 2025 bulan Mei" dan "2025 Januari sampai Maret": tahunnya ditulis lebih dulu
    const terdepan = hasil.at(-1);
    if (terdepan?.atom?.jenis === "tahun" && terdepan.ujung === i && !awalan && a.bulan && !a.tahun) { a = { ...a, tahun: terdepan.atom.tahun }; hasil.pop(); }

    // rentang: awal sampai akhir
    const penghubung = k[a.lanjut] === "sampai" || k[a.lanjut] === "-" || (awalan === "antara" && k[a.lanjut] === "dan") || (awalan === "dari" && k[a.lanjut] === "ke");
    // "3-6 bulan terakhir" dan "1 sampai 10 bulan lalu" punya lebih dari satu cara baca
    if (penghubung && a.jenis === "hari" && !a.bulan) {
      const m = k[a.lanjut + 1] === "dengan" ? a.lanjut + 2 : a.lanjut + 1, satuan = k[m + 1] ?? "", ekor = k[m + 2] ?? "", dariN = a.hari, sampaiN = angka(k[m]);
      if (sampaiN && !(k[n] === "tanggal" && satuan === "bulan") && /^(hari|minggu|bulan|tahun)$/.test(satuan) && /^(lalu|ini|terakhir|kemarin|depan|ke)$/.test(ekor)) {
        const baca = (x: string) => bacaWaktu(x, kini, undefined, dalam + 1).periode[0] ?? null, tua = baca(`${sampaiN} ${satuan} ${ekor}`), muda = baca(`${dariN} ${satuan} ${ekor}`);
        ragu(i, m + (ekor === "ke" ? 4 : 3), [
          ...(satuan === "bulan" && mundur(ekor) !== null ? [bacaWaktu(`tanggal ${dariN} sampai ${sampaiN} bulan ${ekor}`, kini, undefined, dalam + 1).periode] : k[n] === "tanggal" && satuan === "minggu" && ekor === "ini" ? [bacaWaktu(`tanggal ${dariN} sampai ${sampaiN} bulan ini`, kini, undefined, dalam + 1).periode] : []),
          ...(ekor === "lalu" && tua && muda ? [[rentang(tua.dari, muda.sampai, kini)]] : ekor === "terakhir" ? [[muda], [tua]] : []),
        ].filter((x) => x.length));
        i = m + (ekor === "ke" ? 4 : 3);
        continue;
      }
    }
    if (penghubung && !/^(sampai|sebelum|setelah|sesudah|selepas)$/.test(awalan)) {
      let m = a.lanjut + 1, tepi2 = "";
      if (k[m] === "dengan") m++;
      const kiniAkhir = /^(sekarang|kini|saat|hari)$/.test(k[m] ?? "") && (!/^(saat|hari)$/.test(k[m]) || k[m + 1] === "ini");
      if (/^(awal|akhir)$/.test(k[m] ?? "")) tepi2 = k[m++];
      let z = kiniAkhir ? null : bacaAtom(m, true, a.jenis === "hari" && !a.bulan && k[n] === "tanggal");
      if (!z && tepi2 === "akhir" && k[m] === "tahun") z = atom("tahun", a.tahun || t, 0, 0, m + 1);
      if (kiniAkhir || (z && !z.relatif && tepi2 !== "awal")) {
        const ujung = kiniAkhir ? m + (/^(saat|hari)$/.test(k[m]) ? 2 : 1) : z!.lanjut;
        // "Jan-25" bisa tanggal 25, bisa tahun 2025
        if (z && !z.bulan && z.jenis === "hari") z = a.jenis !== "hari" ? null : a.bulan ? { ...z, bulan: a.bulan, tahun: a.tahun } : z;
        let q = z && jadi(z, z.jenis === "tahun" ? 0 : a.tahun);
        const akhirnya = kiniAkhir ? kini : q?.sampai;
        if (akhirnya) {
          const [ta, ba] = pecah(q?.dari ?? kini), c = { ...a };
          if (c.jenis === "hari" && !c.bulan) { c.bulan = ba; c.tahun = ta; }
          let p = c.tahun || c.tetap || c.jenis === "tahun" ? jadi(c) : jadi(c, kiniAkhir ? 0 : ta);
          // "25 Desember sampai 5 Januari 2026": awalnya di tahun sebelumnya
          if (p && p.dari > akhirnya && !c.tahun && !c.tetap) p = jadi(c, ta - 1);
          // "naik berapa dari Oktober sampai November" bisa satu rentang, bisa dua periode yang dibandingkan
          if (p && p.dari <= akhirnya && dibandingkan && !hasil.length && a.jenis !== "hari" && q && !k.slice(ujung).some((x) => SAMBUNG.test(x))) { ragu(i, ujung, [berurut(p, q), [rentang(p.dari, akhirnya, kini)]]); i = ujung; continue; }
          if (p && p.dari <= akhirnya) { simpan(rentang(tepi === "akhir" ? p.sampai : p.dari, q?.penuh ?? akhirnya, kini), i, ujung, !a.tahun && !a.tetap && z && tanpaTahun(z) ? { tanpaTahun: true } : {}); i = ujung; continue; }
        }
        q = null;
      }
      sisa.push(k.slice(i, m + 1).join(" "));
      tandai(i, m + 1);
      i = m + 1;
      continue;
    }

    // "dibanding bulan sebelumnya" memakai periode sebelum ini, atau periode pertanyaan sebelumnya
    const lalu = hasil.at(-1), jarak = lalu ? k.slice(lalu.ujung, i) : [], bersambung = !!lalu && jarak.length > 0 && jarak.length <= 3 && jarak.some((x) => SAMBUNG.test(x) || (dibandingkan && /^(ke|jadi|menjadi)$/.test(x))) && jarak.every((x) => SAMBUNG.test(x) || /^(di|pada|bulan|yang|nya|ke|jadi|menjadi)$/.test(x));
    if (a.relatif) {
      const acuan = lalu?.w ?? dasar, cara = a.relatif === "tahun" ? "tahun_sebelumnya" as const : "sebelumnya" as const;
      if (lalu) { banding = cara; tandai(i, a.lanjut); }
      else if (dasar && acuan) {
        // bulan atau tahun kalender sebelum periode tadi, utuh walau periode tadi masih berjalan
        const [ta, ba] = pecah(acuan.dari), utuh = a.relatif === "bulan" ? bulanPenuh(ta, ba - 1, kini) : acuan.dari.endsWith("-01-01") && acuan.dari.slice(0, 4) === acuan.sampai.slice(0, 4) && Number(acuan.sampai.slice(5, 7)) > 3 ? tahunPenuh(ta - 1, kini) : periodeSebelum(acuan, cara, kini);
        simpan(utuh, i, a.lanjut);
      }
      else if (a.relatif === "lain") sisa.push(k.slice(i, a.lanjut).join(" "));
      else simpan(a.relatif === "tahun" ? tahunPenuh(t - 1, kini) : bulanPenuh(t, b - 1, kini), i, a.lanjut);
      i = a.lanjut;
      continue;
    }
    if (bersambung && lalu.atom && lalu.w.bentuk === "rentang" && !awalan && !tepi) {
      // "November 2025 dan 2026" berarti November di dua tahun
      if (a.jenis === "tahun" && lalu.atom.bulan) { const p = jadi({ ...lalu.atom, tahun: a.tahun }); if (p) { simpan(p, i, a.lanjut, {}, { ...lalu.atom, tahun: a.tahun }); i = a.lanjut; continue; } }
      // "Oktober dan November 2025": tahunnya ditulis sekali
      if (a.tahun && lalu.tahunPinjam) { const p = jadi(lalu.atom, a.tahun); if (p) { lalu.w = { ...p, bentuk: "rentang", induk: p }; } }
    }
    if (a.jenis === "hari" && !a.bulan) { sisa.push(k.slice(i, a.lanjut).join(" ")); tandai(i, a.lanjut); i = a.lanjut; continue; }
    const p = jadi(a, bersambung && lalu?.atom?.tahun && !a.tahun ? lalu.atom.tahun : 0);
    if (!p) { sisa.push(k.slice(i, a.lanjut).join(" ")); tandai(i, a.lanjut); i = a.lanjut; continue; }
    // "proyek yang mulai Oktober" adalah tanggal mulainya, sedangkan "laba mulai Oktober" berarti sejak
    const mulaiProyek = awalan === "mulai" && k.slice(Math.max(0, i - 4), i).some((x) => /^(proyek|event|acara)$/.test(x)) && !k.slice(0, i).some((x) => /^(laba|untung|rugi|biaya|pengeluaran|beban|omzet|omset|pendapatan)$/.test(x));
    const hariSaja = tepi === "akhir" ? { dari: p.sampai, sampai: p.sampai } : { dari: p.dari, sampai: p.dari };
    const lepas: Partial<SatuWaktu> = tanpaTahun(a) ? { tanpaTahun: true } : {};
    if (/^(sebelum|setelah|sesudah|selepas)$/.test(awalan)) {
      // batasnya sendiri tidak ikut: "setelah Agustus" mulai 1 September
      const batas = tepi ? { dari: hariSaja.dari, sampai: hariSaja.sampai } : p, sesudah = geserHari(batas.sampai, 1), sebelum = geserHari(batas.dari, -1);
      if (awalan === "sebelum") { const q = rentang(`${sebelum.slice(0, 4)}-01-01`, sebelum, kini); simpan(q, i, a.lanjut, { bentuk: "sampai", induk: q }); }
      else if (sesudah <= kini) simpan(rentang(sesudah, kini, kini), i, a.lanjut, { sejak: true });
      else { sisa.push(k.slice(i, a.lanjut).join(" ")); tandai(i, a.lanjut); }
    }
    else if (tepi && awalan === "sejak") simpan(rentang(hariSaja.dari, kini, kini), i, a.lanjut, { sejak: true });
    else if (tepi === "akhir" && awalan === "sampai") simpan(rentang(`${p.sampai.slice(0, 4)}-01-01`, p.sampai, kini), i, a.lanjut, { bentuk: "sampai", induk: p, ...lepas });
    else if (tepi) simpan(rentang(hariSaja.dari, hariSaja.sampai, kini), i, a.lanjut, { bentuk: tepi as "awal", induk: p, ...lepas });
    else if (/^(sejak|semenjak|mulai)$/.test(awalan) && !mulaiProyek && p.dari <= kini) simpan(rentang(p.dari, kini, kini), i, a.lanjut, { sejak: true });
    // "sampai hari ini" sama dengan tahun berjalan
    else if (awalan === "sampai" && p.dari === kini) simpan(rentang(`${kini.slice(0, 4)}-01-01`, kini, kini), i, a.lanjut);
    else if (awalan === "sampai") simpan(rentang(`${p.sampai.slice(0, 4)}-01-01`, p.sampai, kini), i, a.lanjut, { bentuk: "sampai", induk: p, ...lepas });
    else if (awalan === "per" && a.jenis === "hari") simpan(p, i, a.lanjut, { bentuk: "per" });
    else if (awalan === "dari" && a.jenis !== "tahun" && p.sampai < kini) simpan(p, i, a.lanjut, { bentuk: "dari" });
    // angka dua digit sesudah nama bulan bisa berarti tanggal atau tahun
    else if (a.jenis === "bulan" && !a.tahun && /^\d\d$/.test(k[a.lanjut] ?? "")) { sisa.push(k.slice(i, a.lanjut + 1).join(" ")); tandai(i, a.lanjut + 1); }
    else simpan(p, awalan && !mulaiProyek ? i : n, a.lanjut, {}, a, !a.tahun && !a.tetap);
    i = a.lanjut;
  }

  // penanda yang tersisa, kecuali "per bulan", "bulan apa", dan semacamnya
  k.forEach((x, i) => {
    if (pakai.has(i)) return;
    const sebelum = k[i - 1] ?? "", sesudah = k[i + 1] ?? "";
    const tahan = /^(bulan|tahun)$/.test(x)
      ? !(x === "bulan" && (/^(per|tiap|setiap|masing|antar|berapa)$/.test(sebelum) || /^(mana|apa|berapa|per|paling|dengan|ter(?:besar|kecil|tinggi|rendah|banyak|untung|laba|rugi))$/.test(sesudah)))
      : x === "hari" ? /^\d+$/.test(sebelum) || /^(per|tiap|setiap)$/.test(sebelum)
      : x === "lalu" ? i > 0 && !SAMBUNG.test(sesudah)
      : x === "depan" ? sebelum !== "di"
      : x === "terakhir" || x === "pertama" ? !/^(faktur|proyek|event|acara|transaksi|vendor|klien|rancangan|dokumen)$/.test(sebelum)
      : /^(akhir|awal)$/.test(x) ? !/^(saldo|kas|hasil|tugas)$/.test(sebelum)
      : x === "dulu" || (x === "sampai" && /^(target|tercapai|capai)/.test(sesudah)) ? false
      : PENANDA.test(x) || HARI_KE.test(x) || nomorBulan(x) > 0 && x.length > 3;
    // "1 dan 2 November": tanggal pertama tidak ikut terbaca
    const tanggalLepas = angka(x, 31) > 0 && sesudah === "dan" && hasil.some((r) => r.atom?.jenis === "hari" && r.mulai === i + 2);
    if (tahan || tanggalLepas) { sisa.push(x); pakai.add(i); }
  });
  // dua periode tanpa kata penghubung ("laba 2025 untuk acara November") tidak jelas mana yang dimaksud
  // "tanggal 1 sampai 10" tanpa bulan, dan "10/11" yang bisa 10 November atau 11 Oktober
  if (!dalam && sisa.length === 1 && !calon.length && !hasil.length) {
    const s = teks.toLowerCase(), m = s.match(/(?<![\d/.-])(\d{1,2})\/(\d{1,2})(?![\d/])/), r = s.match(/\b(?:tanggal|tgl) (\d{1,2})(?: ?(?:sampai|-|sd|s\/d) ?(?:tanggal |tgl )?(\d{1,2}))?(?![\d/]| ?\p{L}{3,} ?\d| (?:di |pada )?bulan )/u);
    const baca = (x: string) => { const w = bacaWaktu(x, kini, undefined, dalam + 1); return w.sisa.length || w.periode.length !== 1 ? null : [w.periode[0]]; };
    const xs = m ? [`${m[1]}/${m[2]}/${kini.slice(0, 4)}`, `${m[2]}/${m[1]}/${kini.slice(0, 4)}`] : r ? ["bulan ini", "bulan lalu"].map((x) => `tanggal ${r[1]}${r[2] ? ` sampai ${r[2]}` : ""} ${x}`) : [];
    for (const x of xs.map(baca)) if (x && x[0].dari <= kini) calon.push(x);
  }
  // "naik berapa dari bulan lalu": yang satu lagi adalah waktu berjalan, atau periode pertanyaan sebelumnya
  if (dibandingkan && hasil.length === 1 && banding === "tidak" && !sisa.length) {
    const { w: r, atom: a, mulai } = hasil[0], depan = k.slice(Math.max(0, mulai - 3), mulai);
    const acuan = k[mulai] === "dari" || /^(dari|daripada|dibanding|dibandingkan|dibandingin|banding|vs|versus|lawan)$/.test(depan.at(-1) ?? "") || (/^(dengan|sama|ke)$/.test(depan.at(-1) ?? "") && depan.some((x) => /banding|beda|selisih/.test(x)));
    if (acuan) {
      const [tr, br] = pecah(r.dari), setahun = r.dari.endsWith("-01-01") && r.sampai.endsWith("-12-31"), sebulan = a?.jenis === "bulan" || (r.bentuk === "dari" && r.label === bulanPenuh(tr, br, kini).label);
      const kiniNya = setahun ? tahunPenuh(t, kini) : sebulan ? bulanPenuh(t, b, kini) : a?.jenis === "kuartal" ? bulanPenuh(t, (kuartalKini - 1) * 3 + 1, kini, kuartalKini * 3) : /^\d+ \w+ sampai|^\d+ sampai/.test(r.label) && k.slice(mulai, hasil[0].ujung).includes("minggu") ? bacaWaktu("minggu ini", kini, undefined, dalam + 1).periode[0] : null;
      const lawan = dasar ?? kiniNya, tahunSaja = !!dasar && setahun && !(dasar.dari.endsWith("-01-01") && dasar.sampai.slice(5) >= "12-31");
      if (lawan && lawan.dari > r.dari && !tahunSaja && !/^(vs|versus|lawan|banding)$/.test(depan.at(-1) ?? "")) { hasil[0].w = { dari: r.dari, sampai: r.sampai, label: r.label, bentuk: "rentang", induk: r.induk }; hasil.push({ w: { ...lawan, bentuk: "rentang", induk: lawan }, ujung: k.length, mulai: k.length, tahunPinjam: false }); }
      else { sisa.push(r.label); if (lawan) calon.push(tahunSaja ? [periodeSebelum(lawan, "tahun_sebelumnya", kini), lawan] : berurut(r, lawan)); }
    }
  }
  // "November naik dari tahun lalu": sebulan dibanding setahun penuh jarang yang dimaksud
  if (dibandingkan && hasil.length === 2 && !sisa.length) {
    const hari = (p: PeriodeData) => (Date.parse(p.penuh ?? p.sampai) - Date.parse(p.dari)) / 86_400_000 + 1, [x, y] = hasil.map((r) => r.w).sort((p, q) => hari(p) - hari(q));
    if (hari(y) > 1.5 * hari(x) && x.bentuk === "rentang" && y.bentuk === "rentang") {
      sisa.push(`${x.label} dan ${y.label}`);
      if (y.dari.endsWith("-01-01") && Number(y.dari.slice(0, 4)) === Number(x.dari.slice(0, 4)) - 1) calon.push([periodeSebelum(x, "tahun_sebelumnya", kini), x]);
      calon.push(berurut(x, y));
    }
  }
  // "November naik berapa dari bulan lalu": dua sebutan untuk bulan yang sama
  if (dibandingkan && hasil.length > 1 && hasil.every((r) => r.w.dari === hasil[0].w.dari && r.w.sampai === hasil[0].w.sampai)) { const p = hasil[0].w; sisa.push(p.label); calon.push([periodeSebelum(p, "sebelumnya", kini), p]); }
  hasil.forEach((r, i) => { if (i && !dibandingkan && !k.slice(hasil[i - 1].ujung, r.mulai).some((x) => SAMBUNG.test(x))) sisa.push(r.w.label); });
  const unik = hasil.map((r) => r.w).filter((p, i, xs) => xs.findIndex((y) => y.dari === p.dari && y.sampai === p.sampai) === i).sort((x, y) => (x.dari < y.dari ? -1 : x.dari > y.dari ? 1 : x.sampai < y.sampai ? -1 : 1));
  const pasang = <T extends PeriodeData>(xs: T[]) => (dibandingkan ? sandingkan(xs, kini) : xs);
  return { periode: pasang(unik), sisa, banding, ...(calon.length ? { calon: calon.map(pasang) } : {}), kata: k.map((x, i) => ({ k: x, pakai: pakai.has(i) })) };
}

/** Semua periode yang disebut, dari yang paling lama. Kosong bila tidak ada yang disebut. */
/** "31 bulan lalu" atau "30 Februari": kalimat yang menyebut tanggalnya tidak ada, atau null. */
export function tanggalTakAda(teks: string, kini: string): string | null {
  const [t, b] = pecah(kini);
  for (const m of teks.toLowerCase().matchAll(/(?<![\d/])(\d{1,2}) (?:di |pada )?(?:bulan )?(?:(ini|lalu|kemarin|depan)|([a-z]+)(?: (?:tahun )?((?:19|20)\d\d|lalu|depan))?)(?![a-z])/g)) {
    const hari = Number(m[1]), nomor = m[2] ? (/bulan (ini|lalu|kemarin|depan)$/.test(m[0]) ? b + (m[2] === "ini" ? 0 : m[2] === "depan" ? 1 : -1) : 0) : nomorBulan(m[3]);
    if (!hari || hari > 31 || (!m[2] && !nomor) || (m[2] && !/bulan/.test(m[0]))) continue;
    const tahun = t + (nomor < 1 ? -1 : nomor > 12 ? 1 : 0) + (m[4] === "lalu" ? -1 : m[4] === "depan" ? 1 : 0), th = Number(m[4]) || tahun, bl = ((nomor + 11) % 12) + 1;
    if (hari > akhirBulan(th, bl)) return `Tanggal ${hari} tidak ada di ${BULAN[bl - 1]} ${th}`;
  }
  return null;
}
