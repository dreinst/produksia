/*
 * Menyaring data pribadi sebelum keluar dari server. Panduan tidak pernah membutuhkan nilai aslinya, jadi lebih baik
 * kebanyakan menyamarkan daripada kurang.
 * - Pesan yang menyentuh sandi, PIN, OTP, token, login, atau masuk akun tidak pernah dikirim (menyentuhSandi).
 * - Telepon, rekening, NIK, NPWP, dan email disamarkan, kecuali tanggal dan nominal uang yang jelas (samarkan).
 * Batas yang diterima: sandi berupa kata biasa tanpa petunjuk apa pun tidak bisa dikenali.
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

const RAHASIA = /^(?:kata)?(?:sandi|sndi|sandhi|pa?s+wo*r*d|pas+wo*r+d?|pas+wrod|pas+word|pas+w?o?r?t|pas+wd|paswod|paswot|pas+kode|pas+code|pas+phrase|pwd|psw?d|psw|pw|pass|pin|otp|token|secret|kredensial|credential)s?(?:nya|ku|mu|ny|ne|na|e|q)?$/;
/** Dua kata yang bersama-sama berarti rahasia, sesudah tulisan disamakan. */
const RAHASIA_FRASA = /\b(?:kata ?(?:kunci|sndi|sand[iy]|rahasia)|kunci (?:api|akses|rahasia|masuk|akun)|(?:kode|nomor|angka|no) (?:otp|verif\w*|akses|rahasia|aktivasi|keamanan|masuk|login|pemulihan|unik|cvv|atm)|api ?key|cvv|cvc|(?:frasa|frase) (?:sandi|pemulihan))(?:nya|ku|mu|ne|na|e)?\b/;
/** Kata yang boleh berada di kalimat tentang sandi. Kata lain dianggap mungkin sandinya. */
const AMAN = himpun(
  "kata sandi password passwordnya sandinya pin pinnya otp token kode tautan link lupa lupain hilang salah keliru ganti gantiin mengganti diganti gantinya ubah mengubah diubah reset mereset direset atur ulang bikin buat baru lama gagal bisa gabisa ditolak nolak tolak terus mulu berkali login masuk log akun akunku " +
    "akunnya profil profilku profile karyawan pegawai staf kru admin owner pemilik superadmin user pengguna orang teman temen email dikirim kirim diminta minta mintanya bantu bantuin aplikasi produksia halaman menu tombol kolom isi diisi ketik ngetik keamanan aman wajib panjang minimal minimum karakter huruf angka besar kecil syarat aturan expired kedaluwarsa kadaluarsa kadaluwarsa terkunci kekunci dikunci error bocor ketahuan perlu berapa berubah punya milik cara caranya lewat hp laptop komputer browser simpan disimpan nyimpen tersimpan otomatis lihat liat ngeliat kelihatan tampil muncul keluar kenapa gimana gmn dimana dmn tolong pakai pake kak bang min leo padahal tapi tetapi tp surel undangan unik berlaku habis kenapa mengapa diketik mengetik bener benar betul sesuai terakhir pertama kali tiap setiap hari sekali beda bedanya sama fungsinya gunanya maksudnya tanda mata disembunyikan ditampilkan kelihatan catat dicatat ditulis tertulis sebaiknya sering kuat lemah kuganti kulupa kelupaan ngganti nyoba coba dicoba percobaan verifikasi sms wa telepon nomor alamat website situs perusahaan kantor tim sendiri semua dipakai dipake pegang megang jaga bagi berbagi dibagi share makasih halo hai inget ingat ingetin lg blm sdh udh jgn jangan boleh dibuat dibikin susah sulit gampang mudah ribet bingung kasih dikasih tau tahu",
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

/** Dicari sebagai bagian kata, jadi akhiran daerah dan kata yang menempel ("sandine", "passwordnyasemangka") ikut kena. */
const BAGIAN_SANDI = /sandi(?!ng|wara)|sndi|sandhi|pas+ ?wo?r|pas+w|pas+ ?(?:kod|code|phrase)|psw|pwd|kredensial|credential|token|contrasen|wachtwoord|passwort|mot de passe|密码|密碼|パスワード|пароль/;
const KATA_SANDI = /\b(?:pass|pw|pin|otp|secret)(?:nya|ny|ku|mu|ne|na|e|q|s)?(?=\d|\b)/;
/** Salah ketik satu huruf dari "sandi": sansi, sandk, sandu. */
const HAMPIR_SANDI = /\b(?:s[a-z]ndi|sa[a-z]di|san[a-z]i|sand[a-z]|sanid|sadni|asndi)(?:nya|ku|mu|ne|na)?\b/g;
const BUKAN_SALAH_KETIK = /^(?:sendi|santi|sanji|sangi|sandy|sanksi|sandar)/;
const MASUK_AKUN = /log ?in|sign ?in|user ?name|nama pengguna|(?:masuk|mlebu|lebet)\w* (?:ke )?(?:akun|aplikasi|sistem|produksia|web)|akun\w* .{0,20}(?:masuk|mlebu)|(?:bisa|gagal|isa|susah|tiasa) (?:masuk|mlebu|lebet)(?! (?:barang|gudang|stok|kas|uang|laporan|faktur))|(?<!(?:uang|kas|barang|dana|stok|duit) )\bmasuk (?:pake|pakai|pk)\b|(?:buat|untuk|kunci|kode) (?:masuk|mlebu)\w*(?! (?:barang|gudang|stok|kas|uang|ke gudang))/;

/** "sandi" bila pesan menyebut rahasianya, "masuk" bila hanya soal masuk akun. Keduanya tidak pernah dikirim ke Kimi. */
export function menyentuhSandi(teks: string): "sandi" | "masuk" | null {
  const s = satukanEjaan(samakan(teks)).toLowerCase().replace(BUKAN_RAHASIA, " ");
  const rata = s.replace(/[^\p{L}\p{N}@$!|]+/gu, " "), huruf = rata.replace(/[@$!|\d]/g, (c) => HURUF_ANGKA[c] ?? c);
  const ketik = (rata.match(HAMPIR_SANDI) ?? []).some((k) => !BUKAN_SALAH_KETIK.test(k));
  if (ketik || [rata, huruf].some((x) => BAGIAN_SANDI.test(x)) || KATA_SANDI.test(rata) || kataPolos(s.replace(/[-_]/g, " ")).some(menyebutRahasia) || RAHASIA_FRASA.test(rata)) return "sandi";
  return MASUK_AKUN.test(rata) ? "masuk" : null;
}

/** true bila pesan yang menyentuh sandi mungkin memuat nilainya, jadi penulisnya perlu diingatkan. */
export function memuatRahasia(teks: string): boolean {
  const s = satukanEjaan(samakan(teks)).toLowerCase().replace(BUKAN_RAHASIA, " ");
  // akun yang ditulis bersama kata campuran: "login pake budi mawar99"
  if (/\b(log ?in|masuk|akun|user ?(name|id)?|username)\b/.test(s) && /(?<![\p{L}\p{N}])(?=\S*\p{L})(?=\S*\d)[^\s,]{5,}/u.test(s)) return true;
  if (!menyentuhSandi(teks)) return false;
  // satu kata campuran seperti "pin4821" atau "sandi:mawar" dibaca sebagai sebutan dan nilainya
  if (/\d/.test(s.replace(/\S+/g, (k) => (/^[^\d]*$/.test(k) || (menyebutRahasia(k) && /^[a-z@$!|0-9]+$/.test(k) && !/\d{2,}$/.test(k)) ? "" : k)))) return true;
  if (/(?:=|:(?!\s*$)|"|'|“|”|‘|’|`)/.test(s)) return true;
  const kata = kataPolos(s.replace(/[-_]/g, " "));
  // "sandinyasemangka": nilainya menempel di sebutannya
  if (kata.some((k) => !menyebutRahasia(k) && BAGIAN_SANDI.test(k))) return true;
  // "sandi mawar ditolak", "sandiku itu mawar": kata yang tidak lazim tepat sesudah sebutannya
  const SELIP = /^(saya|aku|ku|gue|gua|gw|kami|itu|tuh|ini|adalah|nya|yang)$/;
  if (kata.some((k, i) => {
    if (!menyebutRahasia(k)) return false;
    const berikut = kata.slice(i + 1).find((x) => !SELIP.test(x));
    return !!berikut && !menyebutRahasia(berikut) && !biasa(berikut);
  })) return true;
  // "sandinya admin", "sandiku adalah masuk", "ganti sandi jadi lama": nilainya kata biasa
  return kata.some((k, i) => {
    const berikut = kata[i + 1];
    if (/^(adalah|adl|yaitu|yakni|ialah|jadi|menjadi|is)$/.test(k) && i > 0 && berikut) return !/^(apa|berapa|gimana|mana|ga|gak|tidak)$/.test(berikut);
    const punya = /(nya|ku)$/.test(k) ? 1 : /^(saya|aku|gue|gw|gua)$/.test(berikut ?? "") ? 2 : 0, nilai = kata[i + punya];
    return menyebutRahasia(k) && punya > 0 && !!nilai && i + punya === kata.length - 1 && !TANPA_NILAI.has(nilai) && !KATA_UMUM.has(nilai);
  });
}

/* ---------- telepon, rekening, NIK, NPWP, email ---------- */

const SATUAN = "nol|kosong|sebelas|sepuluh|satu|dua|tiga|empat|lima|enam|tujuh|delapan|lapan|sembilan|semblan|siji|loro|telu|papat|limo|enem|pitu|wolu|songo|sanga|hiji|tilu|opat|genep|dalapan|salapan|ciek|duo|tigo|ampek|belas|puluh|zero|one|two|three|four|five|six|seven|eight|nine|double|dobel";
const UNIT = `(?:\\d|(?<![a-z])[oil](?=[^a-z]|$)|(?<=\\d)o+(?=\\d)|(?<![a-z])o+(?=\\d)|(?<=\\d)[oil]+(?![a-z])|${SATUAN})`;
/** Kata yang biasa diselipkan saat mengeja nomor. */
const SELA = "(?:strip|setrip|garis|min|minus|titik|spasi|dash|dot|koma|lalu|terus|trus|dan|per|plus|x)";
/** Pemisah apa pun, kecuali tanda pengganti tanggal dan nominal (area pakai pribadi Unicode, dibuang dari masukan). */
const LUAR_KATA = "[^a-z0-9\\ue000-\\uf8ff]";
const DERET = new RegExp(`(?<![a-z])[+(]*${UNIT}(?:(?:${LUAR_KATA}{0,8}|${LUAR_KATA}{0,4}${SELA}${LUAR_KATA}{0,4})${UNIT}){4,}(?![a-z])\\)?|\\d(?:${LUAR_KATA}{0,8}\\d){4,}`, "g");
const EMAIL = /[^\s@<>"',;:]+\s*(?:@|\((?:at|et)\)|\[(?:at|et|a)\]|\b(?:at|et|a t)\b)\s*[^\s@<>"',;:]+(?:\s*(?:\.|\bdot\b|\btitik\b)\s*[a-z]{2,})*|\S+\s*\b(?:gmail|yahoo|ymail|outlook|hotmail|icloud)\b(?:\s*(?:\.|dot|titik)?\s*(?:com|co\.id|co))?/gi;
const POLA: [RegExp, string][] = [
  [EMAIL, "[email]"],
  // awalan kunci layanan yang umum
  [/(?<![\p{L}\p{N}])(?:gh[opsu]|glpat|sk|pk|rk|xox[abp]|AKIA)[_-]?\w{6,}/gu, "[disamarkan]"],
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

/** Menyamarkan satu pesan. Pesan yang mungkin memuat sandi ditutup seluruhnya. */
export function samarkan(teks: string): string {
  if (menyentuhSandi(teks) || memuatRahasia(teks)) return "[disamarkan]";
  let s = samakan(teks);
  for (const [pola, ganti] of POLA) s = s.replace(pola, ganti);
  s = samarkanDeret(s).replace(NOMOR_PENDEK, "$1[nomor]").replace(KODE, "$1[nomor]");
  // "0812" saja sudah potongan nomor telepon, dan potongan di sebelah nomor yang sudah ditutup biasanya sambungannya
  s = s.replace(/(?<![\p{L}\p{N}.,/-])0\d{2,}(?![\p{L}\p{N}])/gu, "[nomor]");
  return sisaAngka(s) >= (s.includes("[nomor]") ? 3 : 8) ? tutupPotongan(s) : s;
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

/** Pesan yang tidak menyisakan pertanyaan: satu kata, atau hanya angka dan kata angka. Tidak ada gunanya dikirim. */
export function tanpaPertanyaan(teks: string): boolean {
  const kata = samarkan(teks).replace(/\[(nomor|email|disamarkan)\]/g, " ").toLowerCase().match(/\p{L}{2,}/gu) ?? [];
  return kata.filter((k) => !new RegExp(`^(?:${SATUAN})$`).test(k)).length < 2;
}
