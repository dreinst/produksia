/*
 * Memeriksa daftar bentuk Leo data satu per satu:
 *   katalog   tiap bentuk punya arti, SQL acuan, tiga kalimat yang cocok, dan dua kalimat mirip yang ditolak
 *   ganda     kalimat acak dari pola bentuk; yang cocok dengan dua arti tidak boleh dijawab langsung
 *   netral    kata sapaan dan basa-basi disisipkan di tiap tempat; jawabannya sama, atau tidak ada angka
 *   kalimat   susulan, arah utang, jumlah, nama bertumpuk, dan alias perusahaan (masing-masing sedikitnya 60)
 * Nama yang memuat nama perusahaan dibuat sementara di basis data contoh, lalu dihapus lagi.
 *   npx tsx skrip/uji-daftar-leo-data.ts [katalog|ganda|netral|kalimat] [perusahaan aktif] [benih]
 */
import "./jam-uji";
import "dotenv/config";
import { db } from "@/lib/db";
import { bacaBentuk, daftarBentuk, KOSAKATA, NETRAL, seragamkan } from "@/lib/ai/bentukData";
import { bacaWaktu } from "@/lib/ai/periodeData";
import { jawabBentuk, jawabIsian, type JawabanData, type SumberSesi } from "@/lib/ai/leoData";
import { katalog } from "./leo-bentuk-katalog";
import { KINI } from "./leo-data-pertanyaan";
import { bertumpuk, kumpulan, type Soal } from "./leo-daftar-kalimat";
import { penggunaUji } from "./ukur-leo-ai";

const [bagian = "", aktif = "utama", benih = "1"] = process.argv.slice(2), salah: string[] = [];
let nomor = 0;
const sesi = (kunci = `daftar-${nomor++}`): SumberSesi => ({ pengguna: async () => penggunaUji("PEMILIK"), aktif: async () => aktif, kunci: async () => kunci });
const jenis = (j: JawabanData | null) => (!j ? "luar" : j.jalan ? "angka" : j.pilihan ? "tombol" : "tolak");
const angkaDi = (j: JawabanData | null) => [...[j?.teks ?? "", ...(j?.tabel?.baris.flat() ?? [])].join(" ").matchAll(/\d[\d.]*(?:,\d+)?/g)].map((m) => Number(m[0].replace(/\.$/, "").replace(/\./g, "").replace(",", ".")));
const hitung = async (sql: string): Promise<number | null> => { const [x] = await db.$queryRawUnsafe<{ nilai: unknown }[]>(sql).catch((e: Error) => { throw new Error(`${e.message.slice(-200)}\n${sql}`); }); return x?.nilai === null || x?.nilai === undefined ? null : Number(x.nilai); };
/** Semua angka acuan terbaca di jawaban. Kosong dan nol boleh dijawab "belum ada". */
async function cocokSql(j: JawabanData | null, sql: string | string[]): Promise<string> {
  const ada = angkaDi(j);
  for (const q of [sql].flat()) {
    const n = await hitung(q);
    if (n === null || n === 0 ? !ada.includes(0) && !/[Bb]elum|[Tt]idak ada|tidak punya|kosong/.test(JSON.stringify([j?.teks, j?.tabel])) : !ada.some((x) => Math.abs(x - Math.abs(n)) < 0.02)) return `acuan ${n}`;
  }
  return "";
}
async function sejajar<T>(xs: T[], kerja: (x: T, i: number) => Promise<void>) { let i = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (i < xs.length) { const n = i++; await kerja(xs[n], n); } })); }
const catat = (apa: string, kalimat: string, j: JawabanData | null) => salah.push(`${apa} | ${kalimat} => ${(j?.teks ?? "").slice(0, 420)}${j?.pilihan ? ` # ${j.pilihan.map((p) => p.label.slice(0, 60)).join(" # ")}` : ""}`);
/** "kas awal november" dibaca "saldo kas, awal november", dan "paling untung" sama dengan laba terbesar; artinya satu. */
const SETARA: Record<string, string> = { "kasAwal: berapa": "saldo: berapa", "kasAkhir: berapa": "saldo: berapa", "laba: perusahaan paling untung atau rugi": "laba: perusahaan terbesar atau terkecil", "pembayaran: ke vendor": "dibayar: berapa" };
const SEBUTAN: Record<string, string> = { smara: "smara", tapussa: "tapussa" };
const baca = (kalimat: string) => { const w = bacaWaktu(kalimat, KINI), pt = new Map<number, string>(); w.kata.forEach((k, i) => { if (SEBUTAN[k.k]) pt.set(i, SEBUTAN[k.k]); }); return bacaBentuk(seragamkan(w, pt)); };

async function ujiKatalog() {
  const isi = katalog(aktif), ada = new Set(isi.map((c) => c.id)), terdaftar = new Set(daftarBentuk.map((b) => b.id));
  for (const id of terdaftar) if (!ada.has(id)) salah.push(`bentuk tanpa catatan: ${id}`);
  for (const id of ada) if (!terdaftar.has(id)) salah.push(`catatan tanpa bentuk: ${id}`);
  let cocok = 0, mirip = 0;
  await sejajar(isi, async (c) => {
    for (const [i, kalimat] of c.cocok.entries()) {
      const j = await jawabBentuk(sesi(), kalimat, KINI), harap = c.tombol ? "tombol" : "angka";
      if (!baca(kalimat).some((b) => b.id === c.id || SETARA[c.id] === b.id)) salah.push(`[${c.id}] kalimatnya terbaca sebagai bentuk lain | ${kalimat} => ${baca(kalimat).map((b) => b.id).join(", ")}`);
      const beda = c.tombol ? "" : await cocokSql(j, c.sql[i]);
      if (jenis(j) !== harap || beda) catat(`[${c.id}] harusnya ${harap} ${beda}`, kalimat, j); else cocok++;
    }
    for (const kalimat of c.mirip) { const j = await jawabBentuk(sesi(), kalimat, KINI); if (jenis(j) === "angka") catat(`[${c.id}] mirip, harus ditolak`, kalimat, j); else mirip++; }
  });
  console.log(`${isi.length} bentuk: ${cocok} kalimat cocok benar, ${mirip} kalimat mirip ditolak`);
}

/** Pembangkit acak dengan benih, supaya kegagalan bisa diulang. */
let keadaan = Number(benih) * 7919 + 17;
const acak = (n: number) => { keadaan = (keadaan * 1103515245 + 12345) % 2147483648; return Math.floor((keadaan / 2147483648) * n); };
const NAMA = ["kirana expo", "kala cemara", "rotan timur", "kursi futura", "listrik"];
/** Satu kalimat acak yang cocok dengan sebuah pola. Hanya mengenal tanda yang memang dipakai di bentukData.ts. */
function dariPola(pola: RegExp): string {
  let s = pola.source.replace(/\(\?<nama>[^]*?\{0,6\}\?\)/g, "@"), i = 0;
  s = s.slice(1, -1);
  const pilihan = (): string => {
    const xs: string[] = [];
    let kini = "";
    while (i < s.length && s[i] !== ")") {
      if (s[i] === "|") { xs.push(kini); kini = ""; i++; continue; }
      let satu = "";
      const awal = i;
      if (s[i] === "(") { i += s.startsWith("(?<", i) ? s.indexOf(">", i) + 1 - i : 3; satu = pilihan(); i++; }
      else if (s[i] === "[") { const z = s.indexOf("]", i), isi = s.slice(i + 1, z).replace("1-9", "3").replace("0-2", "1"); satu = isi[acak(isi.length)]; i = z + 1; }
      else satu = s[i++];
      const ulang = s[i];
      if (ulang === "?") { i++; if (acak(3)) satu = ""; }
      else if (ulang === "*" || ulang === "+") { const akhir = ++i; if (ulang === "*" && acak(3)) satu = ""; else if (!acak(4)) { i = awal; const lagi = s[i] === "(" ? ((i += 3), pilihan()) : satu; satu += lagi; i = akhir; } }
      kini += satu;
    }
    xs.push(kini);
    return xs[acak(xs.length)];
  };
  return pilihan().replaceAll("@", NAMA[acak(NAMA.length)]).trim();
}
const WAKTU = ["november 2026", "bulan ini", "2026", "oktober 2026", "minggu ini"];
/** Lambang di pola menjadi kata yang diketik orang. */
const menulis = (s: string) => s.split(" ").map((k) => (k === "W" ? WAKTU[acak(WAKTU.length)] : k === "P" ? ["SMARA", "Tapussa"][acak(2)] : k === "K" ? "kita" : k === "S" ? "semua perusahaan" : k === "gak" ? "gak" : k)).join(" ");

async function ujiGanda() {
  const semua = new Set<string>();
  for (let n = 0; n < 6; n++) for (const b of daftarBentuk) semua.add(menulis(dariPola(b.pola)));
  let ganda = 0, terbaca = 0;
  const pasangan = new Map<string, string>();
  await sejajar([...semua], async (kalimat) => {
    const xs = baca(kalimat);
    if (xs.length) terbaca++;
    if (new Set(xs.filter((x) => !x.nama).map((x) => JSON.stringify([x.isi, x.kedua]))).size < 2) return;
    ganda++;
    pasangan.set(xs.map((x) => x.id).join(" + "), kalimat);
    const j = await jawabBentuk(sesi(), kalimat, KINI);
    if (jenis(j) === "angka") catat(`cocok dengan ${xs.map((x) => x.id).join(" dan ")}`, kalimat, j);
  });
  console.log(`${semua.size} kalimat dari pola, ${terbaca} terbaca lagi, ${ganda} punya dua arti dan tidak satu pun dijawab langsung`);
  for (const [k, v] of pasangan) console.log(`  dua arti: ${k} | ${v}`);
}

/** Angka pertamanya: "kas akhir ya november" boleh memakai kalimat "Saldo kas per 30 November", asal angkanya itu juga. */
const utamanya = (teks = "") => teks.match(/: (.+?)(?:\. |\.$)/)?.[1] ?? teks;
async function ujiNetral() {
  const dasar = [...new Set(katalog(aktif).flatMap((c) => c.cocok.slice(0, 1)))].filter((_, i) => i % 3 === Number(benih) % 3), kata = [...NETRAL, "leo", "kak", "oke", "rupiah", "rp"];
  const soal: [string, string, string][] = [];
  dasar.forEach((k, d) => { const t = k.split(" "); kata.forEach((x, n) => { const i = (d * 7 + n * 3) % (t.length + 1); soal.push([k, [...t.slice(0, i), x, ...t.slice(i)].join(" "), x]); }); });
  const asli = new Map<string, JawabanData | null>();
  await sejajar(dasar, async (k) => { asli.set(k, await jawabBentuk(sesi(), k, KINI)); });
  let sama = 0, tanpa = 0;
  await sejajar(soal, async ([k, kalimat]) => {
    const j = await jawabBentuk(sesi(), kalimat, KINI);
    if (jenis(j) !== "angka") tanpa++; else if (utamanya(j!.teks) === utamanya(asli.get(k)?.teks)) sama++; else catat("kata netral mengubah jawaban", kalimat, j);
  });
  console.log(`${kata.length} kata netral di ${soal.length} kalimat: ${sama} jawabannya sama, ${tanpa} tanpa angka`);
}

async function ujiKalimat() {
  const BERTUMPUK = bertumpuk(aktif);
  await db.$transaction(BERTUMPUK.hapus.map((x) => db.$executeRawUnsafe(x)));
  try {
    for (const [nama, soal] of Object.entries(kumpulan(aktif))) {
      if (nama === "nama bertumpuk") for (const x of BERTUMPUK.isi) await db.$executeRawUnsafe(x);
      const hasil: Record<string, number> = {}, lepas: string[] = [];
      await sejajar(soal, async ([kalimat, harap, lalu, basi, pindah]: Soal, i) => {
        const kunci = `${nama}-${i}-${nomor++}`, s = sesi(kunci), k = `${lalu ? `<<${lalu}>> ` : ""}${kalimat}`;
        const dulu = lalu ? await jawabBentuk(s, lalu, KINI) : null;
        if (lalu && !dulu?.jalan && nama === "susulan") { catat(`${nama}: kalimat sebelumnya tidak berangka`, lalu, dulu); return; }
        if (pindah) s.aktif = async () => pindah;
        // konteks yang sudah lewat 15 menit
        if (basi) (globalThis as unknown as { __konteksLeo: Map<string, { sampai: number }> }).__konteksLeo.get(kunci)!.sampai = 1;
        const j = await jawabBentuk(s, kalimat, KINI), jns = jenis(j);
        // susulan tidak pernah berangka langsung; angkanya baru ada sesudah tombolnya ditekan
        if (nama.startsWith("susulan")) {
          const minta = harap !== "tanpa" && harap !== "tombol", tekan = j?.pilihan ? await jawabIsian(s, j.pilihan[0].isian, KINI) : null, beda = !minta ? "" : tekan ? await cocokSql(tekan, harap) : (await hitung([harap].flat()[0])) ? "tanpa tombol" : "";
          if (jns === "angka" || (harap === "tanpa" && kalimat.length && jns === "tombol" && (basi || !lalu)) || beda) catat(`${nama}: ${jns} ${beda}`, k, tekan && beda ? { ...tekan, pilihan: j!.pilihan } : j);
          else { const h = !minta ? `tanpa angka: ${jns}` : tekan ? "tombol cocok SQL" : "belum ada datanya"; hasil[h] = (hasil[h] ?? 0) + 1; }
          return;
        }
        if (harap === "tanpa" ? jns === "angka" : harap === "tombol" ? jns !== "tombol" : false) catat(`${nama}: harusnya ${typeof harap === "string" && harap.length < 8 ? harap : "angka"}`, k, j);
        else { const beda = harap === "tanpa" || harap === "tombol" || jns !== "angka" ? "" : await cocokSql(j, harap); if (beda) catat(`${nama}: ${beda}`, k, j); else { const h = harap === "tanpa" || harap === "tombol" ? `diminta ${harap}` : jns === "angka" ? "angka cocok SQL" : "ditolak padahal ada angkanya"; hasil[h] = (hasil[h] ?? 0) + 1; if (h.startsWith("ditolak")) lepas.push(`  ${nama} | ${k} => ${jns} ${(j?.teks ?? "").slice(0, 120)}`); } }
      });
      console.log(`${nama}: ${soal.length} kalimat, ${JSON.stringify(hasil)}`);
      for (const x of lepas) console.log(x);
      if (nama === "nama bertumpuk") await db.$transaction(BERTUMPUK.hapus.map((x) => db.$executeRawUnsafe(x)));
    }
  } finally {
    await db.$transaction(BERTUMPUK.hapus.map((x) => db.$executeRawUnsafe(x)));
  }
}

async function utama() {
  for (const [n, kerja] of [["katalog", ujiKatalog], ["ganda", ujiGanda], ["netral", ujiNetral], ["kalimat", ujiKalimat]] as const) if (!bagian || bagian === n) await kerja();
  console.log(salah.length ? `SALAH ${salah.length}\n${salah.join("\n")}` : `Daftar bentuk Leo data lolos (${aktif}, ${KOSAKATA.size} kosakata).`);
  await db.$disconnect();
  process.exitCode = salah.length ? 1 : 0;
}
void utama();
