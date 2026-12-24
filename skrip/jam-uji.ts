/**
 * Jam untuk uji Leo data, dipasang sebelum modul lain dimuat. Acuan uji ditulis terhadap 24 Desember 2026, jadi tanpa jam
 * tersurat hasilnya berubah sendiri saat tanggal berganti. JAM_UJI menggantinya, misalnya JAM_UJI=2027-01-01 untuk
 * memeriksa pergantian tahun. Jamnya tetap berjalan supaya pengukuran lama waktu tidak rusak.
 */
const Asli = Date, tulis = process.env.JAM_UJI || "2026-12-24", mulai = Asli.parse(tulis.length > 10 ? tulis : `${tulis}T10:00:00+07:00`);
if (!Number.isFinite(mulai)) throw new Error(`JAM_UJI tidak terbaca: ${tulis}`);
const geser = mulai - Asli.now();
globalThis.Date = class extends Asli {
  constructor(...a: unknown[]) {
    if (a.length) super(...(a as [number]));
    else super(Asli.now() + geser);
  }
  static now() {
    return Asli.now() + geser;
  }
} as DateConstructor;

/** Tanggal acuan yang dihitung sendiri dari hari uji, tidak lewat pembaca waktu yang sedang diuji. */
const iso = (t: number, b: number, h: number) => new Asli(Asli.UTC(t, b, h)).toISOString().slice(0, 10);
export const HARI_UJI = new Asli(mulai + 7 * 3600e3).toISOString().slice(0, 10);
const [t, b, h] = HARI_UJI.split("-").map(Number), senin = h - ((new Asli(Asli.UTC(t, b - 1, h)).getUTCDay() + 6) % 7);
/** Bulan, kuartal, dan minggu ke-n dari sekarang (0 sekarang, -1 yang lalu), utuh sampai hari terakhirnya. */
export const hariUji = (n: number) => iso(t, b - 1, h + n);
export const bulanUji = (n: number): [string, string] => [iso(t, b - 1 + n, 1), iso(t, b + n, 0)];
export const mingguUji = (n: number): [string, string] => [iso(t, b - 1, senin + 7 * n), iso(t, b - 1, senin + 7 * n + 6)];
export const kuartalUji = (n: number): [string, string] => { const k = Math.floor((b - 1) / 3) + n; return [iso(t, k * 3, 1), iso(t, k * 3 + 3, 0)]; };
export const tahunUji = (n: number): [string, string] => [`${t + n}-01-01`, `${t + n}-12-31`];
