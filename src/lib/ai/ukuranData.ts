/*
 * Mencocokkan ukuran yang ditanya (laba, omzet, dibayar, target, dan seterusnya) dengan alat yang dipilih Kimi. Bila
 * berbeda, angkanya tidak ditampilkan: jawaban yang benar untuk pertanyaan lain tetap jawaban yang salah.
 */
import type { NamaAlat } from "@/lib/ai/alatData";

export type PilihanTanya = { label: string; tanya: string };
type Alat = { alat: NamaAlat; fokus: string; cari: string; daftar: boolean };
type Pola = Partial<Record<NamaAlat, true | readonly string[]>>;
const cocok = (p: Pola, c: Alat) => { const f = p[c.alat]; return f === true || !!f?.includes(c.fokus); };

const LABA = /\b(laba|rugi|merugi|untung|keuntungan|menguntungkan|profit|cuan|boncos|tekor|surplus|defisit)(nya)?\b/;
const OMZET = /\b(omzet|omset|pendapatan|pemasukan|penjualan|jualan|revenue)(nya)?\b/;
const BIAYA = /\b(biaya|beban|pengeluaran|ongkos)(nya)?\b/;

/** Ukuran umum: alat pilihan Kimi cukup cocok dengan salah satu yang disebut. */
const UMUM: [string, RegExp, Pola][] = [
  ["laba", LABA, { laba_rugi: ["laba", "laba_kotor", "margin"], laba_proyek: true, target_forecast: true }],
  ["margin", /\b(margin)(nya)?\b/, { laba_rugi: ["margin"], laba_proyek: ["margin_persen"], proyek: ["margin", "margin_persen"] }],
  ["omzet", OMZET, { laba_rugi: ["pendapatan"], penjualan: true, pembayaran: ["dari_klien"] }],
  ["biaya", BIAYA, { laba_rugi: ["beban"], proyek: ["aktual", "anggaran"] }],
  ["nilai kontrak", /\b(kontrak)(nya)?\b/, { proyek: ["kontrak"] }],
  ["anggaran", /\b(anggaran|budget)(nya)?\b/, { proyek: ["anggaran"], rancangan: ["net"] }],
  ["harga NET", /\bnet\b/, { proyek: ["anggaran"], rancangan: ["net"], vendor_barang: true }],
  ["harga", /\b(harga)(nya)?\b/, { rancangan: ["harga", "net"], vendor_barang: true }],
  ["pembelian", /\b(pembelian|belanja|belanjakan|belanjaan|beli)(nya)?\b/, { pembelian: true }],
  ["tagihan atau faktur", /\b(tagihan|faktur|invoice|ditagih|menagih)(nya)?\b/, { piutang: true, utang: true, penjualan: true, pembelian: true, proyek: ["ditagih"], menunggu_persetujuan: true }],
  ["piutang", /\b(piutang)(nya)?\b/, { piutang: true, proyek: ["piutang"] }],
  ["utang", /\b(h?utang)(nya)?\b/, { utang: true, piutang: true }],
  ["yang belum dibayar", /\b(belum|blm|nunggak|menunggak|jatuh tempo|telat)\b/, { piutang: true, utang: true, rancangan: true, menunggu_persetujuan: true, proyek: ["jumlah", "piutang"] }],
  ["saldo kas", /\b(saldo|kas|tunai|cash)(nya)?\b/, { saldo_kas: true, arus_kas: true, target_forecast: ["forecast_kas"] }],
  ["arus kas", /\b(arus kas|cash ?flow)\b/, { arus_kas: true }],
  ["stok", /\b(stok|stock|persediaan)(nya)?\b/, { stok: true }],
  ["rancangan", /\b(rancangan|rab)(nya)?\b/, { rancangan: true, menunggu_persetujuan: true }],
  ["persetujuan", /\b(persetujuan|disetujui|menyetujui|acc)\b/, { menunggu_persetujuan: true, rancangan: true }],
];

type Ketat = { nama: string; pola: RegExp; boleh: (c: Alat, s: string) => boolean; dekat?: (s: string) => PilihanTanya[] };
const p = (label: string, tanya = label): PilihanTanya => ({ label, tanya });
const RAMAL = /\b(perkiraan|perkirakan|prediksi|proyeksi|ramal\w*|forecast|estimasi|bakal|akan)\b|\b(bulan|tahun|minggu|kuartal|semester) depan\b/;
const TARGET = /\b(target|tercapai|capaian|pencapaian)(nya)?\b/;
const bukanLaba = (s: string) => !LABA.test(s) && (OMZET.test(s) || BIAYA.test(s) || /\b(kas|saldo)\b/.test(s));
const DIMENSI: [RegExp, string, Pola][] = [
  ["klien|client|pelanggan|customer", "klien", { piutang: true, penjualan: true, pembayaran: ["dari_klien"] }],
  ["vendor|pemasok|supplier", "vendor", { utang: true, pembelian: true, pembayaran: ["ke_vendor"], vendor_barang: true }],
  ["proyek|project|event|acara", "acara", { proyek: true, laba_proyek: true, rancangan: true }],
  ["barang", "barang", { stok: true, vendor_barang: true }],
].map(([kata, nama, pola]) => [new RegExp(`\\b(?:per|tiap|setiap|masing masing) (?:${kata})\\b|\\b(?:${kata}) (?:yang |yg )?(?:mana|apa|siapa|paling|ter(?:besar|kecil|banyak|sedikit|tinggi|rendah))\\b|\\bsiapa (?:${kata})\\b`), nama as string, pola as Pola]);

/** Ukuran yang wajib dilayani alatnya; ukuran lain di kalimat yang sama tidak bisa menggantikannya. */
const KETAT: Ketat[] = [
  { nama: "rata-rata", pola: /\b(rata rata|rerata|average|reratanya)\b/, boleh: () => false, dekat: (s) => [p(`${OMZET.test(s) ? "Omzet" : BIAYA.test(s) ? "Pengeluaran" : "Laba"} per bulan`, `${OMZET.test(s) ? "omzet" : BIAYA.test(s) ? "pengeluaran" : "laba"} per bulan`)] },
  { nama: "median", pola: /\bmedian\b/, boleh: () => false },
  { nama: "target selain laba proyek", pola: TARGET, boleh: (c, s) => c.alat === "target_forecast" && !bukanLaba(s) && (RAMAL.test(s) || !c.fokus.startsWith("forecast")), dekat: () => [p("Target laba tahun ini")] },
  { nama: "perkiraan untuk itu", pola: RAMAL, boleh: (c, s) => (c.alat === "target_forecast" && (c.fokus === "forecast_kas" ? !LABA.test(s) && !OMZET.test(s) && !BIAYA.test(s) : c.fokus === "forecast" ? !bukanLaba(s) : TARGET.test(s))) || (/\b(bakal|akan)\b/.test(s) && c.fokus === "jatuh_tempo" && !/telat/.test(s)), dekat: () => [p("Perkiraan laba bulan depan"), p("Perkiraan saldo kas")] },
  { nama: "pembayaran", pola: /\b(pembayaran|dibayarkan|membayar|terbayar|pelunasan)\b|\b(sudah|udah|telah|yang|yg|kita) (di)?bayar\b/, boleh: (c, s) => c.alat === "pembayaran" || (/\b(belum|blm|harus|perlu)\b/.test(s) && (c.alat === "utang" || c.alat === "piutang")) || c.alat === "menunggu_persetujuan", dekat: () => [p("Pembayaran ke vendor bulan ini"), p("Penerimaan dari klien bulan ini")] },
  { nama: "uang yang diterima", pola: /\b(diterima|terima|penerimaan)\b/, boleh: (c) => c.alat === "pembayaran" || (c.alat === "proyek" && c.fokus === "diterima") || c.alat === "laba_rugi" && c.fokus === "pendapatan", dekat: () => [p("Penerimaan dari klien bulan ini")] },
  { nama: "uang muka", pola: /\b(dp|uang muka|down payment)\b/, boleh: () => false, dekat: () => [p("Penerimaan dari klien bulan ini")] },
  { nama: "penawaran", pola: /\b(penawaran|quotation|quote)\b/, boleh: () => false, dekat: () => [p("Rancangan yang belum disetujui")] },
  { nama: "pinjaman dan cicilan", pola: /\b(pinjaman|cicilan|angsuran|leasing|kredit)\b|\b(h?utang|kewajiban) (ke |di |pada )?bank\b/, boleh: () => false, dekat: () => [p("Total utang vendor")] },
  { nama: "pajak", pola: /\b(ppn|pph|pajak)\b/, boleh: (c) => c.alat === "laba_rugi" && c.fokus === "beban" && /pajak|pph/i.test(c.cari) },
  { nama: "gaji", pola: /\b(gaji|payroll|upah|thr)\b/, boleh: (c) => c.alat === "laba_rugi" && c.fokus === "beban" && /gaji|upah|thr/i.test(c.cari) },
  { nama: "komisi", pola: /\b(komisi|bonus|insentif)\b/, boleh: (c) => c.alat === "laba_rugi" && c.fokus === "beban" && !!c.cari },
  { nama: "karyawan", pola: /\b(karyawan|pegawai|staf|staff|kru|crew|absensi)\b/, boleh: () => false },
  { nama: "aset, modal, dan prive", pola: /\b(aset|asset|aktiva|modal|ekuitas|prive|penyusutan)\b/, boleh: (c) => c.alat === "arus_kas" || (c.alat === "laba_rugi" && c.fokus === "beban" && !!c.cari) },
  { nama: "tanggal kejadian", pola: /\bkapan\b/, boleh: () => false },
  { nama: "lama waktu", pola: /\bberapa (hari|lama|minggu|bulan|tahun|jam)\b(?! (?:\d|ini|lalu|depan|kemarin|sebelumnya))/, boleh: () => false },
  { nama: "harga sewa", pola: /\bharga (sewa|jual) (?!rancangan)/, boleh: (c) => c.alat === "rancangan" && c.fokus === "harga" },
  { nama: "laba kotor", pola: /\b(laba|untung) kotor\b/, boleh: (c) => c.alat === "laba_rugi" && c.fokus === "laba_kotor" },
  { nama: "rincian per hari atau minggu", pola: /\b(per|tiap|setiap) (hari|minggu|jam|kuartal|semester|gudang|karyawan|kategori|kota|sales)\b|\b(harian|mingguan)\b/, boleh: () => false },
];

const besar = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Alasan alat pilihan Kimi tidak menjawab pertanyaannya, atau null bila cocok. `s` sudah berhuruf kecil tanpa tanda baca. */
export function ukuranBerbeda(s: string, panggilan: Alat[]): { nama: string; pilihan: PilihanTanya[] } | null {
  for (const k of KETAT) if (k.pola.test(s) && !panggilan.every((c) => k.boleh(c, s))) return { nama: k.nama, pilihan: k.dekat?.(s) ?? [] };
  // "bersih" pada saldo atau omzet bukan ukuran tersendiri, dan persen hanya sah untuk alat yang memang menghitung persen
  if (/\b(persen|persentase|prosentase)\b/.test(s) && !/\b(naik|turun|tumbuh|pertumbuhan|banding\w*|dibanding\w*)\b/.test(s) && !panggilan.some((c) => /margin|capaian/.test(c.fokus))) return { nama: "persentase itu", pilihan: [] };
  for (const [pola, nama, alat] of DIMENSI) if (pola.test(s) && !panggilan.some((c) => cocok(alat, c))) return { nama: `rincian itu per ${nama}`, pilihan: [] };
  const disebut = UMUM.filter(([, pola]) => pola.test(s));
  if (disebut.length) for (const c of panggilan) if (!disebut.some(([, , alat]) => cocok(alat, c))) return { nama: disebut[0][0], pilihan: disebut.slice(0, 2).map(([n]) => p(besar(n) + " tahun ini")) };
  return null;
}

/** Pertanyaan laba atau rugi tentang acara harus dijawab alat laba proyek, walau Kimi memilih nilai kontrak atau biayanya. */
export const soalLabaAcara = (s: string): boolean => LABA.test(s) && !/\bmargin\b/.test(s) && !TARGET.test(s) && !RAMAL.test(s) && !/\brealisasi\b/.test(s);
export const soalPertumbuhan = (s: string): boolean => /\b(pertumbuhan|tumbuh|bertumbuh|growth)\b/.test(s);
export const tanyaSebab = (s: string): boolean => /\b(kenapa|mengapa|knp|sebab|penyebab\w*|gara gara|alasan\w*)\b/.test(s);
