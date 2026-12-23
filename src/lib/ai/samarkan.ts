/*
 * Menyamarkan data pribadi di pertanyaan sebelum keluar dari server: telepon, rekening, NPWP, NIK, email, dan kata sandi.
 * Lebih baik kebanyakan menyamarkan daripada kurang, karena panduan tidak pernah membutuhkan nilai aslinya.
 */
import { KATA_UMUM } from "@/lib/leoCari";

const RAHASIA = "(?:kata\\s*(?:sandi|kunci)|pass(?:word|wd|code)?|pwd|sandi|pin|otp|token|kunci|api[\\s_-]?key|secret)";
/** Kata yang wajar sesudah "sandi saya", jadi bukan sandinya. */
const BUKAN_SANDI = new Set("lupa hilang salah ganti diganti ubah diubah lama baru reset direset ditolak bocor ketahuan expired kedaluwarsa kadaluarsa error gagal terkunci akun login masuk karyawan admin owner user pengguna".split(" "));
const BARU_DISEBUT = new RegExp(`\\b${RAHASIA}(nya|ku|mu)?((?:\\s+[a-z]+){0,3})\\s+$`, "i");
const POLA: [RegExp, string][] = [
  [/[^\s@<>"',;:]+@[^\s@<>"',;:]+/g, "[email]"],
  // "password: abc def" dan "sandi saya adalah abc": semua sesudah tandanya sampai akhir baris
  [new RegExp(`\\b(${RAHASIA}(?:nya|ku|mu)?(?:\\s+(?!(?:adalah|yaitu|is|ialah)\\b)[a-z]+){0,3}?\\s*)(?::|=|\\b(?:adalah|yaitu|is|ialah)\\b)[^\\n]+`, "gi"), "$1[disamarkan]"],
  // tujuh angka atau lebih, boleh dipisah spasi, titik, garis, kurung, atau garis miring
  [/\+?\(?\d(?:[\s.()\/-]{0,3}\d){6,}/g, "[nomor]"],
  // token, base64, dan kata campuran huruf, angka, dan simbol
  [/[A-Za-z0-9+/_=-]{24,}/g, "[disamarkan]"],
  [/(?=\S*[A-Za-z])(?=\S*\d)(?=\S*[!@#$%^&*~])\S{6,}/g, "[disamarkan]"],
];

export function samarkan(teks: string): string {
  // NFKC menyamakan angka lebar penuh, dan karakter tak terlihat dibuang supaya tidak memecah nomor
  let s = teks.normalize("NFKC").replace(/[\p{Cf}]/gu, "").replace(/\p{Nd}/gu, angkaBiasa);
  for (const [pola, ganti] of POLA) s = s.replace(pola, ganti);
  // tanpa tanda pemisah: "sandi Rahasia123" dan "sandi saya kucinghitam"
  s = s.replace(/\S+/g, (kata, di: number) => (sandiPolos(s.slice(0, di), kata) ? "[disamarkan]" : kata));
  return s;
}

/** true bila kata ini kemungkinan sandinya: berbentuk campuran, atau kata asing tepat sesudah "sandi saya". */
function sandiPolos(depan: string, kata: string): boolean {
  const m = BARU_DISEBUT.exec(depan);
  if (!m || kata.startsWith("[")) return false;
  if (/\d|[!#$%^&*_~]|[a-z][A-Z]/.test(kata)) return true;
  const polos = kata.toLowerCase().replace(/[^a-z]/g, "");
  const punyaku = m[1] === "ku" ? !m[2] : /^\s+(saya|aku|gue|gw|gua)$/i.test(m[2]);
  return punyaku && polos.length > 3 && !KATA_UMUM.has(polos) && !BUKAN_SANDI.has(polos);
}

/** Angka dari aksara lain (misalnya Arab) menjadi 0 sampai 9. Tiap blok angka Unicode berisi sepuluh kode berurutan. */
function angkaBiasa(c: string): string {
  if (c >= "0" && c <= "9") return c;
  let kode = c.codePointAt(0)!, n = 0;
  while (n < 9 && /\p{Nd}/u.test(String.fromCodePoint(kode - 1))) {
    kode--;
    n++;
  }
  return String(n);
}
