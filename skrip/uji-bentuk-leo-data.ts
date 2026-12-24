/*
 * Kalimat dari daftar bentuk disisipi, diganti, atau ditukar satu sampai tiga katanya dari seluruh kosakata yang dikenal Leo.
 * Pemeriksanya ditulis terpisah dari bentukData.ts: tiap kata penanya harus terlihat di alat, pemilik, waktu, atau nama yang dipakai.
 * Kata yang tidak punya aturan di sini dihitung sebagai kesalahan bila jawabannya angka. Tiap kalimat dijawab dua kali,
 * dengan jawaban Kimi yang benar dan yang keliru, dan hasilnya harus sama.
 *   npx tsx skrip/uji-bentuk-leo-data.ts [benih] [banyak kalimat] [berkas untuk ditinjau]
 */
import { hariUji, bulanUji, HARI_UJI, mingguUji, tahunUji } from "./jam-uji";
import "dotenv/config";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { db } from "@/lib/db";
import { topikUntuk } from "@/lib/leo";
import { ALAT } from "@/lib/ai/alatData";
import { KOSAKATA } from "@/lib/ai/bentukData";
import { jawabLeoAi } from "@/lib/ai/leoKimi";
import { penggunaUji } from "./ukur-leo-ai";
import { sesiUji } from "./uji-leo-data";

const DASAR: [kalimat: string, alat: string][] = [
  ["laba bulan ini berapa", "laba_rugi"], ["laba akrual oktober 2026 berapa", "laba_rugi"], ["omzet tahun ini dibanding tahun lalu", "laba_rugi"], ["omzet per perusahaan tahun ini", "laba_rugi"], ["laba per bulan tahun 2025", "laba_rugi"],
  ["laba SMARA bulan lalu", "laba_rugi"], ["bandingkan omzet SMARA dan Tapussa tahun ini", "laba_rugi"], ["laba kita dibanding SMARA november 2026", "laba_rugi"], ["bulan ini kita untung atau rugi", "laba_rugi"], ["pengeluaran terbesar bulan ini apa", "laba_rugi"],
  ["uang masuk bulan ini berapa", "laba_rugi"], ["uang keluar bulan lalu berapa", "laba_rugi"], ["gaji bulan lalu berapa", "laba_rugi"], ["biaya transport november 2026 berapa", "laba_rugi"], ["margin laba akrual november 2026 berapa persen", "laba_rugi"], ["omzet dibanding biaya november 2026", "laba_rugi"],
  ["piutang kita berapa", "piutang"], ["piutang siapa yang terbesar", "piutang"], ["siapa yang belum bayar kita", "piutang"], ["klien paling banyak ngutang siapa", "piutang"], ["piutang yang sudah lewat jatuh tempo berapa", "piutang"], ["piutang jatuh tempo minggu ini", "piutang"], ["piutang Kala Cemara berapa", "piutang"], ["piutang dibanding utang", "piutang"],
  ["utang kita berapa", "utang"], ["utang jatuh tempo minggu ini", "utang"], ["utang yang harus dibayar bulan ini berapa", "utang"], ["utang ke vendor siapa yang paling besar", "utang"], ["utang yang sudah telat dibayar berapa", "utang"], ["utang ke Rotan Timur berapa", "utang"], ["utang sampai akhir bulan ini", "utang"], ["utang SMARA berapa", "utang"],
  ["saldo kas sekarang berapa", "saldo_kas"], ["saldo kas semua perusahaan", "saldo_kas"], ["saldo tiap rekening bank berapa", "saldo_kas"], ["saldo kas kita dibanding SMARA", "saldo_kas"],
  ["laba acara Kirana Expo", "laba_proyek"], ["acara paling untung tahun ini apa", "laba_proyek"], ["biaya Kirana Expo sudah habis berapa", "proyek"], ["anggaran Kirana Expo sisa berapa", "proyek"], ["Kirana Expo sudah dibayar klien berapa", "proyek"], ["acara yang belum ditagih apa saja", "proyek"], ["kontrak yang belum ditagih berapa", "proyek"],
  ["klien terbesar tahun ini siapa", "penjualan"], ["pembelian oktober 2026 berapa", "pembelian"], ["pembayaran ke vendor oktober 2026 berapa", "pembayaran"], ["target laba tahun ini sudah tercapai berapa persen", "target_forecast"], ["stok kursi futura berapa", "stok"], ["barang apa yang stok menipis", "stok"], ["berapa dokumen yang menunggu persetujuan", "menunggu_persetujuan"],
];

type Jalan = { alat: string; fokus: string; cari: string; pt: string | null; dari: string; sampai: string };
type Bukti = { jalan: Jalan[]; c: Record<string, unknown>[]; teks: string; kalimat: string };
const ada = (b: Bukti, p: RegExp) => b.jalan.some((j) => p.test(`${j.alat} ${j.fokus}`)) || b.c.some((c) => p.test(`${c.alat} ${c.fokus}`)), punya = (b: Bukti, k: string, p: RegExp) => b.c.some((c) => p.test(String(c[k])));
const waktu = (b: Bukti, p: (j: Jalan) => boolean) => b.jalan.some(p), nama = (b: Bukti, k: string) => b.jalan.some((j) => j.cari.toLowerCase().split(/\s+/).includes(k));
const BULAN = ["januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember"], KEADAAN = /^(piutang|utang|saldo_kas|stok|menunggu_persetujuan|proyek|target_forecast)$/;
/** [kata, syarat jawabannya]. Aturan pertama yang cocok dipakai; semua kata harus kena satu aturan. */
/** Periode yang belum punya transaksi (1 Januari): tidak ada angka, jadi tidak ada yang bisa diurutkan. */
const kosong = (b: Bukti) => /^Belum ada /.test(b.teks) && !/Rp/.test(b.teks);
const ATURAN: [RegExp, (b: Bukti, k: string) => boolean][] = [
  [/^(berapa|berapakah|yang|yg|dong|ya|yaa?h?|sih|nih|tolong|min|leo|kak|bro|gan|kah|itu|deh|coba|mohon|minta|mau|cek|lihat|info|tau|tahu|pengen|ingin|total|jumlah|totalnya|nilai|sudah|udah|sekarang|adalah|kasih|bisa|tampilkan|ada|banyak|besar|saja|aja|siapa|mana|apa|hi|hei|hai|telah|kan|kakak|tuh|nominal|bisnis|usaha|mulai|selama|berjalan|lihatin|brapa|doang|dalam|punya|antara|basis|bos|milik|periode|dagang|entitas|sepanjang|akun|daftar|data|list|isi|item|hal|soal|tentang|pos|jenis|kategori|tagihan|rincian|sapa|lagi|halo|hallo|ok|oke|donk|dungs?|pls|plis|please|thanks|makasih|kini|skrg|skr|udh|udah|dah|yak|yok|yuk|lho|loh|rp|rupiah|tersebut|tsb|semuanya|duitnya|jumlahnya|berapaan|brp|sy|saya|aku|gue|gw|ane|dr|utk|angka|angkanya|saat|saja|aj|aja|sj|dulu|lah|kok|deh|berapanya|bu|pak|mas|mbak|bang|min|bro|sis|cuma|terima|tlg|permisi|mimin|pengin|pgn|gmn|gimana|bagaimana|assalamualaikum|salam)$/, () => true],
  [/^(acc|approval|approve|setujui|pending|tunggu|nunggu)$/, (b) => ada(b, /menunggu/)], [/^(bakal|bakalan|segera)$/, (b) => ada(b, /akan_jatuh_tempo|forecast|rencana|menipis/)], [/^(blm)$/, (b) => ada(b, /belum|utang|piutang|menunggu/)],
  [/^(gudang|stock|harga|satuan)$/, (b) => ada(b, /stok|vendor_barang/)], [/^(invoice|faktur|transfer|setor|setoran|pelunasan|penerimaan|diterima|dibayarkan|membayar|dilunasi|dilunasin|lunas|kelar|beres|terbayar)$/, (b, k) => ada(b, /utang|piutang|pembayaran|diterima|ditagih|faktur|masuk/) || (/^(transfer|setor|membayar)$/.test(k) && ada(b, /biaya|beban|keluar/))], [/^(mesti|kudu|musti)$/, (b) => ada(b, /utang|piutang|menunggu/)],
  [/^(kepakai|terpakai|aktual|riil|nyata)$/, (b) => ada(b, /aktual|beban|laba_proyek|biaya|realisasi/)], [/^(jebol|over|melebihi|melewati|melampaui)$/, (b) => ada(b, /melebihi|jatuh_tempo/)], [/^(rencana|rab|rancangan)$/, (b) => ada(b, /rencana|margin|anggaran|rancangan/)], [/^bersih$/, (b) => /bersih/i.test(b.teks) || ada(b, /laba/)], [/^(kekurangan|kurang)$/, (b) => ada(b, /selisih|kurang|target|sisa/)], [/^(forecast)$/, (b) => ada(b, /forecast/)], [/^(perubahan|perbedaan|bandingin|dibandingin|lebih)$/, (b) => b.jalan.length > 1], [/^persentase$/, (b) => /%/.test(b.teks)],
  [/^(operasi|operasional|investasi|pendanaan|arus)$/, (b) => ada(b, /arus_kas/) || /operasional/i.test(b.teks)], [/^sekitar$/, () => false], [/^(dg|sm)$/, (b) => b.jalan.length > 1 || (/ Rotan Timur /.test(b.teks) && ada(b, /utang/))],
  [/^(termahal|termurah)$/, (b) => ada(b, /vendor_barang|stok/)], [/^fiskal$/, (b) => ada(b, /laba_rugi/)], [/^besok$/, (b) => waktu(b, (j) => j.dari === hariUji(1) || j.sampai === hariUji(1)) && !/Rp/.test(b.teks)], [/^(setelah|sesudah|sebelum)$/, (b) => b.jalan.length === 1], [/^kemarin$/, (b) => /(bulan|tahun|minggu) kemarin/.test(b.kalimat) || waktu(b, (j) => j.sampai === hariUji(-1))],
  [/^(gak|ga|nggak|enggak|ngga|kagak|tidak|tdk|gk|engga)$/, (b, k) => b.kalimat.endsWith(` ${k}`) || /belum|atau|(laba|untung|rugi) /.test(b.kalimat)],
  [/^(laba|surplus|profit|untung|menguntungkan|keuntungan|cuan)$/, (b) => ada(b, /laba|margin|target|forecast/)], [/^(rugi|merugi|kerugian|tekor|boncos|defisit)$/, (b) => ada(b, /laba|rugi/)],
  [/^(omzet|omset|pendapatan|revenue|pemasukan)$/, (b) => ada(b, /pendapatan|kas_masuk|uang_masuk|masuk|penjualan/)], [/^(penjualan|jualan)$/, (b) => ada(b, /penjualan|pendapatan/)],
  [/^(biaya|beban|pengeluaran|ongkos)$/, (b) => ada(b, /beban|biaya|aktual|keluar|anggaran/)], [/^(piutang)$/, (b) => ada(b, /piutang/)], [/^(utang|hutang|ngutang|berutang|berhutang)$/, (b) => ada(b, /utang/)],
  [/^(saldo)$/, (b) => ada(b, /saldo_kas|arus_kas/)], [/^(awal|akhir)$/, (b) => ada(b, /arus_kas/) || /sampai akhir/.test(b.kalimat) || new RegExp(`(awal|akhir) (bulan|tahun|minggu|${BULAN.join("|")})`).test(b.kalimat)], [/^(kas|cash|tunai)$/, (b) => ada(b, /saldo_kas|arus_kas/) || punya(b, "basis", /kas/)], [/^(akrual|accrual)$/, (b) => punya(b, "basis", /akrual/) || /akrual/.test(b.teks)], [/^(rekening|rek|bank)$/, (b) => ada(b, /saldo_kas/)],
  [/^(margin|marjin)$/, (b) => ada(b, /margin/)], [/^persen$/, (b) => /%|kecuali|belum bisa dihitung|belum ada|belum diatur/i.test(b.teks)], [/^(stok|stoknya|persediaan|barang)$/, (b) => ada(b, /stok/)], [/^menipis$/, (b) => ada(b, /menipis/)], [/^(target)$/, (b) => ada(b, /target/)], [/^(tercapai|pencapaian|capaian|realisasi)$/, (b) => ada(b, /target_forecast capaian/)],
  [/^(dokumen|menunggu|persetujuan|perlu|wajib)$/, (b) => ada(b, /menunggu/)], [/^kotor$/, (b) => ada(b, /kotor/)], [/^(perkiraan|prediksi|proyeksi|estimasi)$/, (b) => ada(b, /forecast/)], [/^\d{1,2}$/, (b, k) => b.jalan.some((j) => Number(j.dari.slice(5, 7)) === Number(k) || Number(j.dari.slice(8)) === Number(k) || Number(j.sampai.slice(8)) === Number(k)) || new RegExp(`${k} (bulan|hari|minggu|tahun) (lalu|terakhir)`).test(b.kalimat) || b.c.some((c) => c.batas === Number(k))], [/^(kontrak)$/, (b) => ada(b, /kontrak|belum_ditagih|proyek/)], [/^(anggaran|budget|budjet|bujet)$/, (b) => ada(b, /anggaran/) || /tahun anggaran/.test(b.kalimat)], [/^(pembelian|belanja|belanjaan|belanjakan|beli)$/, (b) => ada(b, /pembelian/)], [/^pembayaran$/, (b) => ada(b, /pembayaran|diterima/)],
  [/^(acara|event|proyek|project)$/, (b) => ada(b, /proyek/) || b.jalan.some((j) => !!j.cari)], [/^(klien|client|customer|costumer|pelanggan)$/, (b) => ada(b, /piutang|penjualan|proyek diterima|dari_klien/)], [/^(vendor|supplier|suplier|pemasok)$/, (b) => ada(b, /utang|pembelian|ke_vendor|vendor_barang/)],
  [/^(uang|dana|duit)$/, (b) => ada(b, /masuk|keluar|pendapatan|beban|saldo|pembayaran|diterima/)], [/^masuk$/, (b) => ada(b, /masuk|pendapatan|diterima|dari_klien/)], [/^keluar$/, (b) => ada(b, /keluar|beban|ke_vendor/)],
  [/^(habis|abis)$/, (b) => ada(b, /beban|aktual|biaya/)], [/^(sisa|tinggal|masih)$/, (b) => ada(b, /sisa|utang|piutang|saldo|stok|belum|selisih|kurang/)], [/^ditagih$/, (b) => ada(b, /ditagih|piutang/)], [/^(dibayar|bayar|bayarkan)$/, (b) => ada(b, /utang|piutang|pembayaran|diterima/)],
  [/^belum$/, (b) => ada(b, /belum|utang|piutang|menunggu/)], [/^(harus)$/, (b) => ada(b, /utang|menunggu/)], [/^hampir$/, (b) => ada(b, /akan_jatuh_tempo|menipis/)], [/^(kenaikan|penurunan)$/, (b) => ada(b, /arus_kas/) || b.jalan.length > 1], [/^(bayarin|melunasi|lunasi|lunasin)$/, (b) => ada(b, /utang|piutang|pembayaran|beban/)], [/^(jatuh|tempo)$/, (b) => ada(b, /tempo/)], [/^(lewat|liwat|telat|terlambat|overdue|nunggak|menunggak)$/, (b) => ada(b, /^p?i?utang jatuh_tempo/)],
  [/^(terbesar|paling|terbanyak|tertinggi|terbanyaknya|gede|tergede|gedenya|besarnya|top)$/, (b) => punya(b, "daftar", /true/) || (/ter(besar|kecil)|paling/.test(b.teks) || kosong(b))], [/^(terkecil|tersedikit|terendah|kecil|sedikit|rendah)$/, (b) => punya(b, "urut", /terkecil/) || /terkecil/.test(b.teks)],
  [/^(dibanding|dibandingkan|banding|bandingkan|versus|vs|selisih|beda|ketimbang|lawan|bedanya)$/, (b) => /elisih|anding/.test(b.teks) || punya(b, "banding", /sebelumnya/) || b.jalan.length > 1], [/^(naik|turun)$/, (b) => b.jalan.length > 1], [/^atau$/, (b) => ada(b, /laba/)], [/^(dan|dengan|sama|serta|ama|dgn)$/, (b) => b.jalan.length > 1 || ada(b, /piutang|utang/) || /persen|margin/i.test(b.teks) || ada(b, /saldo/)],
  [/^(per|tiap|setiap)$/, (b) => punya(b, "bagi", /bulan|perusahaan/) || punya(b, "daftar", /true/) || /(^| )per (\d|tahun ini|bulan ini|minggu ini|hari ini)/.test(b.kalimat)], [/^(perusahaan|pt|cv)$/, (b) => punya(b, "bagi", /perusahaan/) || punya(b, "perusahaan", /semua/) || b.jalan.some((j) => j.pt === null || !!j.cari) || /PT /.test(b.teks) || !/(per|tiap|setiap|semua|antar|sesama) (perusahaan|pt)/.test(b.kalimat)], [/^(konsolidasi|gabungan|digabung|gabung|grup|group)$/, (b) => punya(b, "perusahaan", /semua/)], [/^(semua|seluruh)$/, (b) => punya(b, "perusahaan", /semua/) || punya(b, "daftar", /true/) || b.jalan.some((j) => j.pt === null) || !/perusahaan|pt/.test(b.kalimat)],
  [/^(kita|kami|kt|ku|nya)$/, (b) => b.jalan.some((j) => j.pt === "utama" || j.pt === null) || ada(b, /utang|piutang/) || b.jalan.some((j) => j.pt === null)], [/^smara$/, (b) => b.jalan.some((j) => j.pt === "smara")], [/^tapussa$/, (b) => b.jalan.some((j) => j.pt === "tapussa")],
  [/^(ke|kepada)$/, (b) => ada(b, /utang|pembelian|ke_vendor|penjualan/)], [/^(dari)$/, () => true], [/^(di|pada)$/, () => true], [/^(untuk|buat|bagi)$/, () => true],
  [/^ini$/, (b) => /(bulan|tahun|minggu|hari|kuartal|semester|selama|bulan \d+|januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember) ini/.test(b.kalimat) || /ini$/.test(b.kalimat)], [/^depan$/, (b) => /(bulan|tahun|minggu) depan/.test(b.kalimat) && ada(b, /tempo/)], [/^lalu$/, (b) => new RegExp(`(bulan|tahun|minggu|kuartal|semester|${BULAN.join("|")}) lalu`).test(b.kalimat)], [/^(sampai|akhir|awal|sejak)$/, (b) => new RegExp("(sampai|akhir|awal|sejak) (akhir|bulan|tahun|minggu|\\d|sekarang|hari|" + BULAN.join("|") + ")").test(b.kalimat)],
  [/^(bulan|tahun|minggu|hari)$/, (b, k) => new RegExp(`${k} (ini|lalu|depan|kemarin|sekarang|anggaran|berjalan|apa|mana|\\d+|${BULAN.join("|")})|(per|tiap|setiap|akhir) ${k}`).test(b.kalimat)],
  [/^20\d\d$/, (b, k) => waktu(b, (j) => (KEADAAN.test(j.alat) ? j.sampai.startsWith(k) || j.dari.startsWith(k) : j.dari.startsWith(k) || j.sampai.startsWith(k)))],
  [new RegExp(`^(${BULAN.join("|")})$`), (b, k) => waktu(b, (j) => j.sampai.slice(5, 7) === String(BULAN.indexOf(k) + 1).padStart(2, "0") || j.dari.slice(5, 7) === String(BULAN.indexOf(k) + 1).padStart(2, "0")) || new RegExp(`(setelah|sesudah|sebelum) ${k}`).test(b.kalimat) || (new RegExp(`awal ${k}`).test(b.kalimat) && waktu(b, (j) => KEADAAN.test(j.alat)))],
  [/^(kirana|expo|kala|cemara|rotan|timur|kursi|futura|gaji|transport)$/, (b, k) => nama(b, k) || new RegExp(k, "i").test(b.teks)],
];
/** Rentang yang disebut kata "ini" dan "lalu", dihitung di sini supaya tidak memakai pembaca waktu yang diuji. */
const RENTANG: [RegExp, string, string][] = [[/\bbulan ini\b/, bulanUji(0)[0], HARI_UJI], [/\bbulan lalu\b/, ...bulanUji(-1)], [/\btahun ini\b/, tahunUji(0)[0], HARI_UJI], [/\btahun lalu\b/, ...tahunUji(-1)], [/\bminggu ini\b/, mingguUji(0)[0], HARI_UJI]];

function meleset(b: Bukti): string | null {
  for (const k of b.kalimat.split(/\s+/)) {
    const aturan = ATURAN.find(([p]) => p.test(k));
    if (!aturan) return `kata tanpa aturan: ${k}`;
    if (!aturan[1](b, k)) return `"${k}" tidak terbaca`;
  }
  if (/\b(antar|sesama|intercompany)\b/.test(b.kalimat)) return "antarperusahaan";
  if (/\b(kecuali|selain|bukan|tanpa|jangan|(?<!atau )tidak)\b/.test(b.kalimat)) return "ingkar";
  if (!new RegExp(BULAN.join("|")).test(b.kalimat) && !/\b(sampai|sebelum|sesudah|setelah|mulai|\\d+|awal|akhir|sejak|dari)\b/.test(b.kalimat)) for (const [p, dari, sampai] of RENTANG) if (p.test(b.kalimat) && !/\d (bulan|tahun) lalu|dibanding/.test(b.kalimat) && !waktu(b, (j) => KEADAAN.test(j.alat) || (j.dari === dari && j.sampai === sampai))) return `rentang ${p.source}`;
  const pt = new Set(b.jalan.map((j) => j.pt));
  if (!/smara|tapussa|semua|konsolidasi|gabungan|grup|per |tiap|perusahaan|pt|gabung/.test(b.kalimat) && [...pt].some((x) => x !== "utama")) return "perusahaan yang tidak disebut";
  if (/smara/.test(b.kalimat) && !/kita|tapussa|banding|ketimbang|versus|vs|lawan/.test(b.kalimat) && [...pt].some((x) => x !== "smara")) return "perusahaan di luar SMARA";
  return null;
}

async function utama() {
  assert.match(process.env.DATABASE_URL ?? "", /leo_data/, "hanya untuk basis data contoh");
  let balas: unknown, benih = Number(process.argv[2] ?? 1), nomor = 0;
  const banyak = Number(process.argv[3] ?? 3200), acak = (n: number) => { benih = (benih * 48271) % 2147483647; return benih % n; }, ambil = <T,>(xs: readonly T[]) => xs[acak(xs.length)];
  const server = createServer((_q, r) => { r.setHeader("content-type", "application/json"); r.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(balas) }, finish_reason: "stop" }] })); });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  Object.assign(process.env, { KIMI_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, KIMI_KUNCI: "uji" });
  const p = penggunaUji("PEMILIK"), salah: string[] = [], tinjau: string[] = [], sudah = new Set<string>(), hitung = { langsung: 0, tombol: 0, tanpaAngka: 0 };
  const tanya = async (kalimat: string, kimi: unknown) => { balas = kimi; return jawabLeoAi(p, topikUntuk(p), { tanya: kalimat, path: "/", sesi: { ...sesiUji("PEMILIK"), kunci: async () => `bentuk-${nomor++}` } }); };
  const jalannya = (h: unknown) => (h as { jalan?: Jalan[] }).jalan;
  for (const [kalimat, alat] of DASAR) assert.ok(jalannya(await tanya(kalimat, { jenis: "tidak_ada", alat })), `bentuk dasar tidak dijawab langsung: ${kalimat}`);

  const kosakata = [...new Set([...[...KOSAKATA].filter((k) => k.length > 1), ...BULAN, "2024", "2025", "2026", "smara", "tapussa", "kita", "kirana expo", "kala cemara", "rotan timur", "kursi futura", "naik", "turun", "antar", "sesama", "antar pt", "antar perusahaan", "mana", "bulan lalu", "tahun lalu", "minggu ini", "3", "10"])];
  while (sudah.size < banyak) {
    const [dasar, alat] = ambil(DASAR), kata = dasar.toLowerCase().split(" ");
    for (let i = 1 + acak(3); i > 0; i--) {
      const cara = acak(3), di = acak(kata.length + (cara === 0 ? 1 : 0));
      if (cara === 0) kata.splice(di, 0, ambil(kosakata)); else if (cara === 1) kata[di] = ambil(kosakata); else { const ke = acak(kata.length); [kata[di], kata[ke]] = [kata[ke], kata[di]]; }
    }
    const kalimat = kata.join(" ");
    if (sudah.has(kalimat) || kalimat === dasar.toLowerCase()) continue;
    sudah.add(kalimat);
    const hasil = [await tanya(kalimat, { jenis: "data", alat }), await tanya(kalimat, { jenis: ambil(["data", "bukan_data", "tidak_ada"]), alat: ambil(ALAT) })], [h, h2] = hasil, jalan = jalannya(h);
    for (const x of hasil) if (!jalannya(x) && (x.tabel || /Rp [\d.]/.test(x.teks))) salah.push(`${kalimat}: angka tanpa catatan pembacaan => ${x.teks.slice(0, 150)}`);
    if ((jalan || jalannya(h2)) && JSON.stringify([h.teks, h.tabel]) !== JSON.stringify([h2.teks, h2.tabel])) salah.push(`${kalimat}: berubah menurut Kimi`);
    if (!jalan) { hitung[h.pilihan ? "tombol" : "tanpaAngka"]++; continue; }
    hitung.langsung++;
    const k = meleset({ jalan, c: JSON.parse(h.cara.slice(6)), teks: h.teks, kalimat }), baris = `${dasar} | ${kalimat} => ${h.teks.replace(/\s+/g, " ").slice(0, 190)}`;
    tinjau.push(baris);
    if (k) salah.push(`(${k}) ${baris}`);
  }
  server.close();
  await db.$disconnect();
  if (process.argv[4]) writeFileSync(process.argv[4], [...tinjau, "", "SALAH", ...salah].join("\n"));
  console.log(`${sudah.size} kalimat ubahan x 2 jawaban Kimi: ${hitung.langsung} langsung, ${hitung.tombol} tombol, ${hitung.tanpaAngka} tanpa angka, ${salah.length} meleset`);
  if (salah.length) console.log(salah.slice(0, 40).join("\n"));
  assert.equal(salah.length, 0);
}
void utama().catch((e) => { console.error(e instanceof Error ? e.message.slice(0, 600) : e); process.exit(1); });
