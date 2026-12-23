/*
 * Menyaring data pribadi sebelum keluar dari server. Lebih baik kebanyakan menyamarkan daripada kurang, karena panduan
 * tidak pernah membutuhkan nilai aslinya.
 * - Sandi, PIN, OTP, dan token: pesannya tidak dikirim sama sekali bila mungkin memuat nilainya (memuatRahasia). Yang
 *   dianggap aman hanya kalimat yang SEMUA katanya kata biasa ("lupa kata sandi gimana").
 * - Telepon, rekening, NIK, dan NPWP: deret lima angka atau lebih disamarkan, kecuali tanggal dan nominal uang yang jelas.
 */
import { KATA_UMUM } from "@/lib/leoCari";

const himpun = (s: string) => new Set(s.split(" "));

/* ---------- menyamakan tulisan ---------- */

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
const MIRIP: Record<string, string> = { а: "a", е: "e", о: "o", р: "p", с: "c", х: "x", у: "y", і: "i", ѕ: "s", ο: "o", α: "a", ι: "i", ν: "v", ρ: "p", τ: "t", ε: "e" };

/** NFKC menyamakan angka lebar penuh, aksen dan karakter tak terlihat dibuang, huruf Yunani dan Kiril yang mirip disamakan. */
const samakan = (teks: string) =>
  teks.normalize("NFKC").normalize("NFKD").replace(/[\p{Cf}\p{M}\p{Cc}\p{Co}]/gu, (c) => (c === "\n" || c === "\t" ? c : "")).replace(/\p{Nd}/gu, angkaBiasa).replace(/[а-яѕіα-ω]/gu, (c) => MIRIP[c] ?? c);

/* ---------- sandi, PIN, OTP, token ---------- */

const RAHASIA = /^(?:kata)?(?:sandi|sndi|sandhi|pa?s+wo*r*d|pas+wo*r+d?|pas+wrod|pas+word|pas+w?o?r?t|pas+wd|paswod|paswot|pas+kode|pas+code|pas+phrase|pwd|psw?d|psw|pw|pass|pin|otp|token|secret|kredensial|credential)s?(?:nya|ku|mu|ny|q)?$/;
/** Dua kata yang bersama-sama berarti rahasia, sesudah tulisan disamakan. */
const RAHASIA_FRASA = /\b(?:kata ?(?:kunci|sndi|sand[iy]|rahasia)|kunci (?:api|akses|rahasia|masuk|akun)|(?:kode|nomor|angka|no) (?:otp|verif\w*|akses|rahasia|aktivasi|keamanan|masuk|login|pemulihan|unik|cvv|atm)|api ?key|cvv|cvc|(?:frasa|frase) (?:sandi|pemulihan))(?:nya|ku|mu)?\b/;
/** Kata yang boleh berada di kalimat tentang sandi. Kata lain dianggap mungkin sandinya. */
const AMAN = himpun(
  "kata sandi password passwordnya sandinya pin pinnya otp token kode tautan link lupa lupain hilang salah keliru ganti gantiin mengganti diganti gantinya ubah mengubah diubah reset mereset direset atur ulang bikin buat baru lama gagal bisa gabisa ditolak nolak tolak terus mulu berkali login masuk log akun akunku " +
    "akunnya profil profilku profile karyawan pegawai staf kru admin owner pemilik superadmin user pengguna orang teman temen email dikirim kirim diminta minta mintanya bantu bantuin aplikasi produksia halaman menu tombol kolom isi diisi ketik ngetik keamanan aman wajib panjang minimal minimum karakter huruf angka besar kecil syarat aturan expired kedaluwarsa kadaluarsa kadaluwarsa terkunci kekunci dikunci error bocor ketahuan perlu berapa berubah punya milik cara caranya lewat hp laptop komputer browser simpan disimpan nyimpen tersimpan otomatis lihat liat ngeliat kelihatan tampil muncul keluar kenapa gimana gmn dimana dmn tolong pakai pake kak bang min leo makasih halo hai inget ingat ingetin lg blm sdh udh jgn jangan boleh dibuat dibikin susah sulit gampang mudah ribet bingung kasih dikasih tau tahu",
);
const TANPA_NILAI = new Set("lupa hilang salah ganti diganti baru lama reset gagal terkunci ditolak expired kedaluwarsa kadaluarsa bocor ketahuan apa berapa mana gimana bagaimana dimana kenapa terus".split(" "));
/** Kata umum di pencarian panduan, tetapi wajar juga dipakai sebagai sandi. */
const BISA_NILAI = himpun("hari bulan minggu kemarin besok lusa sekarang sebelah posisi daerah letak panduan fitur sistem langkah mas mbak bagian");
const biasa = (k: string) => AMAN.has(k) || (KATA_UMUM.has(k) && !BISA_NILAI.has(k));
/** Benda yang memakai kata yang sama tetapi bukan rahasia. */
const BUKAN_RAHASIA = /\b(?:token (?:listrik|pln)|(?:beli|bayar) token)\b/g;
const HURUF_ANGKA: Record<string, string> = { "4": "a", "@": "a", "1": "i", "!": "i", "|": "i", "0": "o", "3": "e", "5": "s", $: "s", "7": "t" };

/** Huruf yang dieja terpisah ("p i n", "s.a.n.d.i") disatukan. */
const satukanEjaan = (s: string) => s.replace(/(?<![\p{L}\p{N}])\p{L}(?:[\s._*-]{1,3}\p{L}(?![\p{L}\p{N}])){2,}/gu, (x) => x.replace(/[^\p{L}]/gu, ""));
const kataPolos = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}@$!|]+/u).filter(Boolean);
const menyebutRahasia = (kata: string) => RAHASIA.test(kata.replace(/[^a-z]/g, "")) || RAHASIA.test(kata.replace(/[@$!|\d]/g, (c) => HURUF_ANGKA[c] ?? c).replace(/[^a-z]/g, ""));

/** true bila pesan menyebut sandi, PIN, OTP, atau token. */
export function menyebutSandi(teks: string): boolean {
  const s = satukanEjaan(samakan(teks)).toLowerCase().replace(BUKAN_RAHASIA, " ");
  return kataPolos(s.replace(/[-_]/g, " ")).some(menyebutRahasia) || RAHASIA_FRASA.test(s.replace(/[^a-z0-9]+/g, " "));
}

/** true bila pesan mungkin memuat nilai sandi, PIN, OTP, atau token, jadi tidak boleh dikirim sama sekali. */
export function memuatRahasia(teks: string): boolean {
  const s = satukanEjaan(samakan(teks)).toLowerCase().replace(BUKAN_RAHASIA, " ");
  // akun yang ditulis bersama kata campuran: "login pake budi mawar99"
  if (/\b(log ?in|masuk|akun|user ?(name|id)?|username)\b/.test(s) && /(?<![\p{L}\p{N}])(?=\S*\p{L})(?=\S*\d)[^\s,]{5,}/u.test(s)) return true;
  if (!menyebutSandi(teks)) return false;
  // satu kata campuran seperti "pin4821" atau "sandi:mawar" dibaca sebagai sebutan dan nilainya
  if (/\d/.test(s.replace(/\S+/g, (k) => (/^[^\d]*$/.test(k) || (menyebutRahasia(k) && /^[a-z@$!|0-9]+$/.test(k) && !/\d{2,}$/.test(k)) ? "" : k)))) return true;
  if (/(?:=|:(?!\s*$)|"|'|“|”|‘|’|`)/.test(s)) return true;
  const kata = kataPolos(s.replace(/[-_]/g, " "));
  if (kata.some((k) => !menyebutRahasia(k) && !biasa(k))) return true;
  // "sandinya admin", "sandiku adalah masuk", "ganti sandi jadi lama": nilainya kata biasa
  return kata.some((k, i) => {
    const berikut = kata[i + 1];
    if (/^(adalah|adl|yaitu|yakni|ialah|jadi|menjadi|is)$/.test(k) && i > 0 && berikut) return !/^(apa|berapa|gimana|mana|ga|gak|tidak)$/.test(berikut);
    const punya = /(nya|ku)$/.test(k) ? 1 : /^(saya|aku|gue|gw|gua)$/.test(berikut ?? "") ? 2 : 0, nilai = kata[i + punya];
    return menyebutRahasia(k) && punya > 0 && !!nilai && i + punya === kata.length - 1 && !TANPA_NILAI.has(nilai) && !KATA_UMUM.has(nilai);
  });
}

/* ---------- telepon, rekening, NIK, NPWP, email ---------- */

const SATUAN = "nol|kosong|sebelas|sepuluh|satu|dua|tiga|empat|lima|enam|tujuh|delapan|lapan|sembilan|semblan|belas|puluh|zero|one|two|three|four|five|six|seven|eight|nine|double|dobel";
const UNIT = `(?:\\d|(?<![a-z])[oil](?=[^a-z]|$)|(?<=\\d)o+(?=\\d)|(?<![a-z])o+(?=\\d)|(?<=\\d)[oil]+(?![a-z])|${SATUAN})`;
/** Kata yang biasa diselipkan saat mengeja nomor. */
const SELA = "(?:strip|setrip|garis|min|minus|titik|spasi|dash|dot|koma|lalu|terus|trus|dan|per|plus|x)";
/** Pemisah apa pun, kecuali tanda pengganti tanggal dan nominal (area pakai pribadi Unicode, dibuang dari masukan). */
const LUAR_KATA = "[^a-z0-9\\ue000-\\uf8ff]";
const DERET = new RegExp(`(?<![a-z])[+(]*${UNIT}(?:(?:${LUAR_KATA}{0,8}|${LUAR_KATA}{0,4}${SELA}${LUAR_KATA}{0,4})${UNIT}){4,}(?![a-z])\\)?|\\d(?:${LUAR_KATA}{0,8}\\d){4,}`, "g");
const EMAIL = /[^\s@<>"',;:]+\s*(?:@|\((?:at|et)\)|\[(?:at|et)\]|\b(?:at|et|a t)\b)\s*[^\s@<>"',;:]+(?:\s*(?:\.|\bdot\b|\btitik\b)\s*[a-z]{2,})*|\S+\s*\b(?:gmail|yahoo|ymail|outlook|hotmail|icloud)\b(?:\s*(?:\.|dot|titik)?\s*(?:com|co\.id|co))?/gi;
const POLA: [RegExp, string][] = [
  [EMAIL, "[email]"],
  // token, base64, dan kata campuran huruf, angka, dan simbol
  [/[A-Za-z0-9+/_=-]{24,}/g, "[disamarkan]"],
  [/(?=\S*[A-Za-z])(?=\S*\d)(?=\S*[!@#$%^&*~])\S{6,}/g, "[disamarkan]"],
  [/(?<![\p{L}\p{N}])\p{L}{4,}[._-]?\d{2,}(?![\p{L}\p{N}])/gu, "[disamarkan]"],
];
const BULAN = "jan|feb|mar|apr|mei|may|jun|jul|agu|ags|aug|sep|okt|oct|nov|des|dec";
const HARI = "(?:0?[1-9]|[12]\\d|3[01])", BLN = "(?:0?[1-9]|1[0-2])", TAHUN = "(?:19|20)\\d{2}";
const TEPI_KIRI = "(?<![\\d][^a-z0-9]{0,3})(?<![a-z0-9])", TEPI_KANAN = "(?![^a-z0-9]{0,3}\\d)(?![a-z0-9])";
const BOLEH = new RegExp(
  [
    `${TEPI_KIRI}(?:${HARI}([/.-])${BLN}\\1(?:${TAHUN}|\\d{2})|${TAHUN}([/.-])${BLN}\\2${HARI}|${TAHUN}\\s?[-/]\\s?${TAHUN}|${HARI}\\s(?:${BULAN})[a-z]*\\s${TAHUN})${TEPI_KANAN}`,
    // Rp di depan: berkelompok tiga angka, atau paling banyak sembilan angka dan tidak diawali nol
    `(?<![a-z0-9])rp\\.?\\s?(?:[1-9]\\d{0,2}(?:[.,]\\d{3}){1,4}|[1-9]\\d{0,8})(?:,\\d{2}|,-)?${TEPI_KANAN}`,
    `${TEPI_KIRI}(?:[1-9]\\d{0,2}(?:[.,]\\d{3}){0,3}|[1-9]\\d{0,5})(?:[.,]\\d{1,2})?\\s?(?:ribu|rb|juta|jt|miliar|milyar)(?![a-z0-9])`,
    `(?<=\\b(?:harga|harganya|seharga|senilai|nominal|total|sebesar)\\s)[1-9]\\d{0,2}(?:\\.\\d{3}){0,2}\\.\\d00${TEPI_KANAN}`,
  ].join("|"),
  "g",
);
/** Angka sesudah kata ini tidak pernah dianggap tanggal atau nominal. */
const NOMOR = /\b(?:no|nomor|nomer|nmr|norek|rek|rekening|telp|telpon|telepon|tlp|hp|wa|whatsapp|nik|ktp|npwp|kk|sim|kartu|va|bca|bri|bni|mandiri|bsi|cimb|kontak|hubungi|call)(?:nya|ku)?\b[^\d\n]{0,25}$/;
/** "kode sms 5521" dan "kode akun 5101" sama bentuknya, jadi angkanya ditutup dan sisanya tetap terkirim. */
const KODE = /(\bkode(?:nya)?\b(?:[^\p{L}\p{N}\n]+(?:\p{L}+|\d{1,2})){0,3}[^\p{L}\p{N}\n]+)\d{3,}/giu;
const NOMOR_PENDEK = /((?:norek|rek|rekening|telp|telpon|telepon|tlp|hp|wa|whatsapp|nik|ktp|npwp|va|kartu)(?:nya|ku)?\b(?:[^\p{L}\p{N}\n]+(?:\p{L}+|\d{1,2})){0,5}?[^\p{L}\p{N}\n]+)\d{3,}/giu;

/** Menyamarkan satu pesan. Pesan yang mungkin memuat sandi ditutup seluruhnya. `sisaAngka` menemukan nomor yang dicicil. */
export function samarkan(teks: string): string {
  if (memuatRahasia(teks)) return "[disamarkan]";
  let s = samakan(teks);
  for (const [pola, ganti] of POLA) s = s.replace(pola, ganti);
  s = samarkanDeret(s).replace(NOMOR_PENDEK, "$1[nomor]").replace(KODE, "$1[nomor]");
  return sisaAngka(s) >= 8 ? tutupPotongan(s) : s;
}

/** Rentang tanggal dan nominal yang boleh tetap terbaca. */
function rentangBoleh(kecil: string): [number, number][] {
  return [...kecil.matchAll(BOLEH)].filter((m) => !NOMOR.test(kecil.slice(Math.max(0, m.index - 40), m.index))).map((m) => [m.index, m.index + m[0].length]);
}

function samarkanDeret(s: string): string {
  // tanggal dan nominal ditutup dulu dengan tanda yang bukan huruf atau angka, supaya tidak menyambung dengan deret di sebelahnya
  const simpan: string[] = [], kecil = s.toLowerCase();
  // huruf yang berubah panjang saat dikecilkan membuat posisi tidak cocok, jadi tanpa pengecualian
  const boleh = kecil.length === s.length ? rentangBoleh(kecil) : [];
  let x = "", akhir = 0;
  for (const [a, b] of boleh) {
    x += `${s.slice(akhir, a)}\n\u0001${String.fromCharCode(0xe000 + simpan.push(s.slice(a, b)) - 1)}\n`;
    akhir = b;
  }
  x += s.slice(akhir);
  // pencarian memakai huruf kecil; panjangnya sama sehingga posisinya bisa dipakai di teks asli
  const rendah = x.toLowerCase().length === x.length ? x.toLowerCase() : x;
  let hasil = "", dari = 0;
  for (const m of rendah.matchAll(DERET)) {
    hasil += `${x.slice(dari, m.index)}[nomor]`;
    dari = m.index + m[0].length;
  }
  return (hasil + x.slice(dari)).replace(/\n\u0001([\ue000-\uf8ff])\n/g, (_, c: string) => simpan[c.charCodeAt(0) - 0xe000]);
}

const tanpaBoleh = (s: string, isi: (x: string) => string) => {
  const kecil = s.toLowerCase(), boleh = kecil.length === s.length ? rentangBoleh(kecil) : [];
  let hasil = "", akhir = 0;
  for (const [a, b] of boleh) {
    hasil += isi(s.slice(akhir, a)) + s.slice(a, b);
    akhir = b;
  }
  return hasil + isi(s.slice(akhir));
};
/** Banyaknya angka dari potongan tiga angka atau lebih, di luar tanggal, nominal, dan tahun. */
function sisaAngka(s: string): number {
  let n = 0;
  tanpaBoleh(s, (x) => {
    for (const [k] of x.matchAll(/\d{3,}/g)) if (!/^20[12]\d$/.test(k)) n += k.length;
    return x;
  });
  return n;
}
const tutupPotongan = (s: string) => tanpaBoleh(s, (x) => x.replace(/\d{3,}/g, "[nomor]"));

/**
 * Menyaring seluruh percakapan, urut dari yang lama. `null` berarti pesannya tidak boleh dikirim. Jawaban pendek sesudah
 * pesan yang menyebut sandi ("pinku apa ya", lalu "4821") ikut ditahan, dan nomor yang dicicil di beberapa pesan ditutup.
 */
export function saringPercakapan(pesan: string[]): (string | null)[] {
  const aman = pesan.map((p, i) => {
    if (memuatRahasia(p)) return null;
    const pendek = p.trim().split(/\s+/).length <= 3, sebelum = i > 0 && menyebutSandi(pesan[i - 1]);
    return sebelum && pendek && (/\d/.test(samakan(p)) || kataPolos(samakan(p)).some((k) => !biasa(k))) ? null : samarkan(p);
  });
  const total = aman.reduce((n, p) => n + (p ? sisaAngka(p) : 0), 0);
  return total >= 8 ? aman.map((p) => p && tutupPotongan(p)) : aman;
}
