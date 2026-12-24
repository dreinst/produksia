/*
 * Peran nama dan waktu di kalimat, dan pemeriksaan akhir sebelum angka tampil.
 * Pembaca ini sengaja tidak memakai hasil `pahami`: kata yang dikenal belum tentu perannya dipakai saringan alat.
 */
import type { SatuWaktu, Waktu } from "@/lib/ai/periodeData";

type Kata = Waktu["kata"][number];
/** Satu pembacaan alat yang benar-benar terjadi. `pt` null berarti semua perusahaan. */
export type Jalan = { alat: string; fokus: string; cari: string; pt: string | null; dari: string; sampai: string; induk?: string };
export type PeranWaktu = { peran: "jatuh_tempo" | "lain"; dari: string; sampai: string; bentuk: SatuWaktu["bentuk"]; induk: { dari: string; sampai: string } };
export type Peran = {
  /** perusahaan sendiri yang angkanya diminta; kosong berarti tidak disebut */
  pemilik: string[];
  /** nama yang bukan perusahaan sendiri, bukan waktu, dan bukan kata yang dikenal */
  nama: string[];
  waktu: PeranWaktu[];
  /** arah utang menurut kalimat, bila tertulis */
  arah: "piutang" | "utang" | null;
  /** alasan tidak ada angka yang sah untuk kalimat ini */
  tolak: "antarperusahaan" | "gabungan" | "hubungan" | "waktu" | null;
  /** ada kata banding yang jelas */
  banding: boolean;
  /** hanya "kita", tanpa nama perusahaan */
  hanyaKita: boolean;
};

const KITA = /^(kita|kitanya|kt|kami)$/;
/** Kata yang membuat dua pihak berhubungan uang. */
const HUBUNGAN = /^(\w*h?utang(nya|i|in)?|ngutang\w*|piutang(nya)?|\w*nagih\w*|\w*tagih\w*|\w*bayar\w*|\w*lunas\w*|\w*pinj[ae]m\w*|minj[ae]m\w*|nunggak|menunggak|tunggakan|setor\w*|transfer\w*|diterima|terima|menerima|penerimaan|tempo(nya)?|cicil\w*|nyicil|jual|menjual|beli|membeli|sewa|menyewa|nyewa|modal(i|in)?)$/;
const BANDING = /^((di|mem)?banding(kan|in|kannya|an)?|perbandingan(nya)?|vs|versus|lawan|ketimbang|daripada|terhadap|beda(nya)?|berbeda|perbedaan(nya)?|selisih(nya)?|(di)?kurang(i|in)|lebih|gedean|besaran|untungan|kalah|menang|unggul|mana|siapa|paling|ter(besar|kecil|tinggi|rendah|banyak|sedikit)|naik|turun)$/;
/** "mana", "siapa", "paling" menyatakan banding hanya bila pihaknya memang dijajarkan; "naik" dan "turun" hanya mengesahkan "dari". */
const BANDING_JELAS = /^((di|mem)?banding(kan|in|kannya|an)?|perbandingan(nya)?|vs|versus|lawan|ketimbang|daripada|terhadap|beda(nya)?|berbeda|perbedaan(nya)?|selisih(nya)?|(di)?kurang(i|in)|lebih|gedean|besaran|untungan|kalah|menang|unggul|mana|paling|ter(besar|kecil|tinggi|rendah|banyak|sedikit))$/;
const GABUNG = /\b(gabungan(nya)?|digabung(kan|in)?|gabung(kan|in)?|total(nya)?|jumlah(nya|kan)?|dijumlah(kan|in)?|plus|tambah|ditambah|sekaligus|bareng|ber(dua|tiga)|keseluruhan|(di)?akumulasi(kan)?|akumulatif)\b/;
/** Kewajiban membayar: waktunya adalah tanggal jatuh tempo. */
export const HARUS_BAYAR = /\b(harus|perlu|mesti|wajib|kudu|musti)( (segera|sudah|udah|di|kita|kami|klien|client|pelanggan|customer|vendor|pemasok|supplier))* (di)?(bayar|bayarkan|bayarin|lunasi|lunasin|lunas|tagih|setor|transfer)(kan)?\b/;
const TEMPO = /\b(tempo(nya)?|tenggat(nya)?|deadline(nya)?)\b/, LEWAT = /\b(lewat|melewati|liwat|sudah|udah|telah)( tanggal)?( jatuh)? tempo|\b(telat|terlambat|overdue|nunggak|menunggak|tunggakan)\b/, BELUM = /\b(belum|blm) (lewat )?(jatuh )?tempo/;

/** "kasih tahu kita", "kita mau lihat": kita sebagai pendengar atau penanya, bukan pemilik angkanya. */
function tanpaPendengar(k: string[]): string[] {
  const s = [...k];
  for (let i = 0; i < s.length; i++) {
    if (!KITA.test(s[i])) continue;
    const depan = s.slice(Math.max(0, i - 3), i).join(" "), belakang = s.slice(i + 1, i + 3).join(" ");
    if (/\b(kasih|kasi|beri|bilang|kabari|jelasin|info)( (tahu|tau|liat|lihat))?( (ke|sama|pada))?$/.test(depan) || /^(mau|ingin|pengen|pengin|perlu|butuh) (tahu|tau|lihat|liat|cek|ngecek|tanya|nanya)$/.test(belakang)) s[i] = "";
  }
  return s;
}

export function bacaPeran(w: Waktu, asli: SatuWaktu[], pt: Map<number, string>, o: { diri: string | null; kalimat: string; /** tulisan asli, masih bertanda baca */ mentah: string; dikenal: (k: string) => boolean; kini: string }): Peran {
  const kata: Kata[] = w.kata, k = tanpaPendengar(kata.map((t) => t.k)), s = o.kalimat;
  const hubungan = k.some((x) => HUBUNGAN.test(x)), jelas = k.some((x) => BANDING_JELAS.test(x) && x !== "mana") || (k.includes("mana") && new Set(pt.values()).size > 1);
  type Pihak = { a: number; z: number; id: string | null; kita: boolean };
  const pihak: Pihak[] = [];
  for (let i = 0; i < k.length; i++) {
    if (pt.has(i)) {
      const id = pt.get(i)!, akhir = pihak.at(-1);
      if (akhir && !akhir.kita && akhir.id === id && akhir.z === i - 1) akhir.z = i; else pihak.push({ a: i, z: i, id, kita: false });
    } else if (KITA.test(k[i])) pihak.push({ a: i, z: i, id: o.diri, kita: true });
  }
  const bernama = pihak.filter((p) => !p.kita), kita = pihak.filter((p) => p.kita), beda = new Set(bernama.map((p) => p.id)).size + (kita.length ? 1 : 0);
  let tolak: Peran["tolak"] = null, menyatu = false;
  const kataDepan = (p: Pihak) => { let i = p.a - 1; while (i >= 0 && /^(pt|cv|si|perusahaan|usaha|klien|client|pelanggan|vendor|pemasok|supplier|punya|punyanya|milik)$/.test(k[i])) i--; return { k: k[i] ?? "", i }; };
  /** kata banding dekat sebelum kata penghubungnya: "lebih besar dari SMARA", "dibanding sama SMARA" */
  const mengacu = (i: number) => k.slice(Math.max(0, i - 3), i).some((x) => BANDING.test(x));
  for (const p of pihak) {
    const { k: d, i } = kataDepan(p);
    if (p.kita && !bernama.length) {
      // "utang ke kita" piutang, "tagihan ke kita" utang, "pembayaran dari kita" keluar; "piutang sama kita" dan "tagihan dari kita" tidak pasti arahnya
      const soal = k.slice(0, i).join(" "), berutang = /\b(\w*utang(nya)?)\b/.test(soal.replace(/\bpiutang(nya)?\b/g, "")), jatuh = /^(sama|dengan|dg|dgn|ama|pada)$/.test(d) || /^(ke|kepada)$/.test(d);
      if (hubungan && !jelas && ((jatuh && !berutang && (/\bpiutang/.test(soal) || !/^(ke|kepada)$/.test(d))) || (d === "dari" && /tagih/.test(soal)))) tolak = "hubungan";
      else if (!hubungan && !jelas && /^(sama|dengan|dg|dgn|ama)$/.test(d)) tolak = "hubungan";
      else if (!hubungan && !jelas && /^(ke|kepada)$/.test(d) && !/\b(omzet|omset|pendapatan|penjualan|uang|duit|dana|masuk|setor)/.test(soal)) tolak = "hubungan";
      continue;
    }
    if (/^(ke|kepada|antara)$/.test(d) && (d === "antara" ? hubungan : !mengacu(i))) tolak = "antarperusahaan";
    else if (d === "terhadap" && hubungan && !mengacu(i)) tolak = "antarperusahaan";
    // "piutang kita di SMARA", "utang pada SMARA"
    else if (/^(pada|di|dalam)$/.test(d) && hubungan && !p.kita && (d === "pada" || kita.length > 0)) tolak = "antarperusahaan";
    else if (/^(dari|oleh)$/.test(d) && !mengacu(i) && !p.kita && (hubungan || kita.length || /\b(omzet|omset|pendapatan|penjualan|jualan|revenue|uang|duit|dapat|dapet|masuk|pembelian|belanja|order)\b/.test(s))) tolak = "antarperusahaan";
    else if (/^(sama|dengan|dg|dgn|ama|bareng)$/.test(d) && !jelas) tolak = hubungan ? "antarperusahaan" : "hubungan";
  }
  if (!tolak && beda > 1) {
    const urut = [...pihak].sort((x, y) => x.a - y.a);
    for (let j = 1; j < urut.length && !tolak; j++) {
      const [x, y] = [urut[j - 1], urut[j]], antara = k.slice(x.z + 1, y.a).filter(Boolean), teks = antara.join(" ");
      if (x.kita && y.kita) continue;
      // "SMARA, Tapussa, dan kita"
      if (!antara.length && !x.kita && !y.kita && urut.length > 2 && /^(dan|atau|serta)$/.test(k[urut.at(-1)!.a - 1] ?? "") && !GABUNG.test(s)) continue;
      // "laba kita di SMARA", "perusahaan kita SMARA": kita dan SMARA satu pihak
      const seorang = x.kita !== y.kita && !(y.kita && antara.length) && (/^((yang|yg|di|perusahaan|usaha|pt|cv|punya) ?)*$/.test(teks) || (antara.at(-1) === "di" && !antara.some((t) => BANDING_JELAS.test(t))));
      if (seorang) menyatu = true;
      if (GABUNG.test(s) && !jelas) tolak = "gabungan";
      else if (/\b(plus|tambah|ditambah)\b/.test(teks)) tolak = "gabungan";
      else if (jelas || antara.some((t) => /^(dan|atau|serta|&)$/.test(t))) continue;
      else if (hubungan) tolak = "antarperusahaan";
      else if (!seorang) tolak = "hubungan";
    }
  }

  // "kita + SMARA", "kita & SMARA", "kita, SMARA": tandanya hilang saat kalimat dipecah menjadi kata
  if (!tolak && beda > 1) {
    if (/\+/.test(o.mentah)) tolak = "gabungan";
    else if (menyatu && (/[&=<>*×|]/.test(o.mentah) || /\b(kita|kami)\s*[^\p{L}\p{N}\s]\s*\p{L}/iu.test(o.mentah) || /\p{L}\s*[^\p{L}\p{N}\s]\s*(kita|kami)\b/iu.test(o.mentah))) tolak = "hubungan";
  }

  // "utang SMARA & Rotan Timur", "omzet + Kala Cemara"; "Maju & Jaya" sebagai nama rekanan dibiarkan
  const nama = new Set([...pt.keys()].map((i) => kata[i].k)), lekat = (x: string) => KITA.test(x) || nama.has(x) || o.dikenal(x);
  if (!tolak) for (const m of o.mentah.toLowerCase().matchAll(/([\p{L}\p{N}]+)\s*([+&])\s*(?=([\p{L}\p{N}]+))/gu)) if (m[2] === "+" || lekat(m[1]) || lekat(m[3])) tolak = "hubungan";

  // "piutang Tapussa dan Kala Cemara": pemilik dan rekanan tidak bisa sejajar
  const asing = (i: number) => !!k[i] && !pt.has(i) && !kata[i].pakai && !KITA.test(k[i]) && !o.dikenal(k[i]) && /\p{L}/u.test(k[i]), sejajar = (x?: string) => /^(dan|atau|serta|maupun)$/.test(x ?? "");
  if (!tolak && pihak.some((p) => (sejajar(k[p.z + 1]) && asing(p.z + 2)) || (sejajar(k[p.a - 1]) && asing(p.a - 2)))) tolak = "hubungan";

  // yang dibandingkan hanya perusahaan sendiri, waktu, atau ukuran; klien, vendor, dan acara tidak punya pembanding
  k.forEach((x, i) => {
    if (tolak || !/^(dibanding(kan|in)?|banding|vs|versus|lawan|ketimbang|daripada|terhadap)$/.test(x)) return;
    let j = i + 1;
    while (j < k.length && !pt.has(j) && !kata[j].pakai && o.dikenal(k[j]) && !KITA.test(k[j])) j++;
    if (k[j] && !pt.has(j) && !kata[j].pakai && !KITA.test(k[j]) && /\p{L}/u.test(k[j])) tolak = "hubungan";
  });

  const harus = HARUS_BAYAR.test(s), tempo = TEMPO.test(s), lewat = LEWAT.test(s) && !BELUM.test(s) && !harus;
  const waktu: PeranWaktu[] = asli.map((p) => {
    const jatuh = (harus || tempo) && !lewat;
    return { peran: jatuh ? "jatuh_tempo" : "lain", dari: p.dari, sampai: jatuh ? (p.penuh ?? p.sampai) : p.sampai, bentuk: p.bentuk, induk: { dari: p.induk.dari, sampai: p.induk.sampai } };
  });
  // "yang telat bulan ini": telat sejak bulan ini, atau telatnya sampai hari ini? Hanya posisi per satu tanggal yang jelas.
  if (!tolak && lewat && asli.some((p) => p.bentuk === "rentang" && !(p.dari === p.sampai && p.sampai === o.kini) && !/\b(per|sampai|hingga|akhir)\b/.test(s))) tolak = "waktu";
  // "jatuh tempo mulai Januari 2027" tidak punya ujung, "per Januari 2027" bisa posisi atau jatuh temponya
  if (!tolak && (harus || (tempo && !lewat && !BELUM.test(s))) && asli.length && /\b(mulai|sejak|semenjak|setelah|sesudah|sebelum|per)\b/.test(s)) tolak = "waktu";
  if (!tolak && (harus || tempo) && /\b(sekarang|skrg|kini|saat ini)\b/.test(s) && harus) tolak = "waktu";

  const memberi = /\b(kasih|ngasih|kasi|ngasi|beri|memberi|memberikan|nagih|menagih|nagihin)( \S+)? h?utang/.test(s);
  const arah = /\b(ngutang|ber(h)?utang|h?utang)(nya)? (ke|sama|pada|dengan|kepada) (kita|kami)\b/.test(s) ? (memberi ? "utang" : "piutang") : /\b(kita|kami)( \S+)? (ngutang|ber(h)?utang|h?utang) (ke|sama|pada|kepada)\b/.test(s) && !memberi ? "utang" : /\btagihan(nya)? (ke|kepada|buat|untuk) (kita|kami)\b/.test(s) ? "utang" : null;
  const pemilik = [...new Set(pihak.filter((p) => !p.kita || !menyatu).flatMap((p) => (p.id ? [p.id] : [])))];
  return { pemilik, nama: kata.flatMap((t, i) => (t.pakai || pt.has(i) || !/\p{L}/u.test(t.k) || o.dikenal(t.k) ? [] : [t.k])), waktu, arah, tolak, banding: jelas, hanyaKita: !bernama.length };
}

/**
 * Pemeriksaan akhir: tiap peran dari kalimat harus tercermin di pembacaan yang benar-benar terjadi. Mengembalikan peran yang hilang.
 * `bawaan` adalah perusahaan yang boleh terbaca tanpa disebut: yang sedang dibuka, atau yang ditanyakan sebelumnya.
 */
export function peranHilang(p: Peran, jalan: Jalan[], o: { bawaan: (string | null)[]; perPerusahaan: boolean; gabungan: boolean; /** tombol: labelnya menulis waktunya, dan kata yang belum dipahami sudah disebut */ tombol?: boolean; kini: string; banding: boolean }): string | null {
  if (p.tolak) return p.tolak;
  if (!jalan.length) return "tanpa pembacaan";
  const pt = new Set(jalan.map((j) => j.pt)), acara = jalan.every((j) => /^(proyek|laba_proyek)$/.test(j.alat) && j.cari);
  if (!(p.hanyaKita && (acara || o.gabungan)) && p.pemilik.some((x) => !pt.has(x))) return "perusahaan yang disebut";
  if (!o.perPerusahaan && !acara && [...pt].some((x) => !(x !== null && p.pemilik.includes(x)) && (!o.bawaan.includes(x) || (p.pemilik.length > 0 && !p.banding)))) return "perusahaan yang tidak disebut";
  if (!o.tombol && p.nama.some((n) => !jalan.some((j) => j.cari.toLowerCase().includes(n.replace(/nya$/, ""))))) return "nama";
  if (p.arah && !jalan.some((j) => j.alat === p.arah)) return "arah utang";
  const awal = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  for (const w of p.waktu) {
    const tempo = jalan.filter((j) => j.fokus === "akan_jatuh_tempo");
    if (w.peran === "jatuh_tempo") {
      if (!tempo.length || !tempo.every((j) => j.sampai === w.sampai && (j.dari === w.dari || (w.dari < o.kini && j.dari === o.kini)))) return "tanggal jatuh tempo";
      continue;
    }
    if (tempo.length) return "waktu";
    const xs = [...jalan].sort((a, b) => a.dari.localeCompare(b.dari)), titik = (j: Jalan) => /^(piutang|utang|saldo_kas|stok)$/.test(j.alat);
    const kena = jalan.some((j) => (titik(j) ? j.sampai === (w.bentuk === "awal" ? awal(w.dari) : w.sampai) : [w, w.induk].some((x) => j.dari === x.dari && j.sampai === x.sampai)))
      // dipecah per bulan: potongannya bersama-sama memuat rentang itu
      || (xs.length > 1 && (titik(xs[0]) || xs[0].dari === w.dari) && [...jalan].some((j) => j.sampai === w.sampai))
      || jalan.every((j) => /^(menunggu_persetujuan|rancangan|vendor_barang|target_forecast)$/.test(j.alat));
    if (!kena && !o.tombol) return "waktu";
  }
  if (o.banding && new Set(jalan.map((j) => `${j.dari} ${j.sampai}`)).size < 2 && pt.size < 2 && jalan.length < 2) return "pembanding";
  return null;
}
