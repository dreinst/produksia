import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { susunButir, type DasarHarga, type IsiAcuan, type Skala } from "../src/lib/acuanEvent";
import { hargaTampil, hitungResmi } from "../src/lib/persetujuanAcuan";
import { susunTabel, type IsiContohRab } from "../src/lib/tabelRab";
import { D } from "../src/lib/uang";

/*
 * Uji tebak balik: seberapa sering Admin bisa menebak margin dari harga resmi yang ia terima. Bukan uji lolos atau gagal,
 * hasilnya angka untuk dibaca manusia, jadi namanya tidak berawalan uji-. Berkas acuan (harga asli) ada di luar repo:
 *
 *   npx tsx skrip/tebak-balik-acuan.ts --acuan=<folder> [--rab=<folder RAB contoh>]
 *
 * Dengan --rab yang diuji adalah rancangan berbentuk tabel: tiap RAB contoh ber-NET menjadi satu bahan, semua barangnya
 * disimpan apa adanya. Serangan 4 tidak berlaku untuk barang contoh karena skala dan qty tidak mengubah harga satuannya.
 *
 * Penyerang hanya menerima keluaran hargaTampil, dengan semua kebutuhan dicentang (Admin memang bisa melakukannya).
 *  1. Kelipatan Rp500: margin yang membuat paling banyak harga kembali menjadi kelipatan Rp500 (audit S4).
 *  2. Tahu pembulatan: tiap harga berarti NET ada di satu interval. Versi hitung = interval yang memuat NET bulat
 *     terbanyak; versi peluang = kemungkinan terbesar menurut kebiasaan harga bulat.
 *  3. Ganti grade: harga bulat sebelum dan sesudah grade diganti, dicari pasangan margin yang cocok dengan semua butir.
 *  4. Pancing skala: peserta dan titik diubah berulang untuk mencari titik loncat pembulatan, yang memberi harga persis
 *     per satuan bagi butir yang mengikuti skala. Admin memang boleh mengubah skala selama rancangan masih draf.
 */
const folder = process.argv.find((a) => a.startsWith("--acuan="))?.slice(8);
if (!folder) throw new Error("Isi --acuan=<folder>");
const ACUAN = readdirSync(folder).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(readFileSync(join(folder, f), "utf8")) as IsiAcuan).filter((a) => Array.isArray(a?.kebutuhan));
const folderRab = process.argv.find((a) => a.startsWith("--rab="))?.slice(6);
/** Bentuk tabel: harga satuan per barang, sudah tanpa barang yang belum ber-NET. */
const TABEL = folderRab
  ? readdirSync(folderRab).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(readFileSync(join(folderRab, f), "utf8"))).map((o) => ({
      nama: o.kunci as string,
      barang: susunTabel({ kunci: o.kunci, nama: o.nama, skala: o.skala, isi: { bagian: o.bagian.map((b: { judul: string; barang: { deskripsi: string; pakai: { qty: number; freq: number; satuan: string; netSatuan: number | null } }[] }) => ({ judul: b.judul, barang: b.barang.map((x) => ({ deskripsi: x.deskripsi, ukuran: "", qty: x.pakai.qty, satuan: x.pakai.satuan, freq: x.pakai.freq, satuanFreq: "Event", vendor: "", kategori: "", catatan: "", netSatuan: x.pakai.netSatuan || null, jualLama: null, cek: "" })) })) } as IsiContohRab }).barang,
    })).filter((o) => o.barang.some((b) => b.harga))
  : [];
const DASAR: DasarHarga[] = ["terendah", "median", "tertinggi"];
const MARGIN = [5, 10, 15, 20, 17.5, 22.35];
const EMPAT = [5, 10, 15, 20];
const SKALA: Skala = { peserta: 1500, hari: 2, titik: 30 };
/** Semua margin yang mungkin menurut penyerang tanpa daftar grade: 0,01 sampai 59,99. */
const GRID = Array.from({ length: 5999 }, (_, i) => (i + 1) / 100);

const harga = (a: IsiAcuan, dasar: DasarHarga, margin: number, skala = SKALA) =>
  Object.values(hargaTampil(hitungResmi(susunButir(a, skala).map((b) => ({ ...b, pilih: true })), dasar, margin)).satuan).filter((h): h is number => !!h);

/** Batas bawah interval harga persis: harga bulat sebelumnya. */
const sebelum = (h: number) => { if (h <= 100) return h - 1; const l = 10 ** (Math.floor(Math.log10(h)) - 1); return h === l * 10 ? h - l / 10 : h - l; };

function terbaik(calon: readonly number[], skor: (m: number) => number): number {
  let m = calon[0], s = -Infinity;
  for (const c of calon) { const n = skor(c); if (n > s + 1e-9) { s = n; m = c; } }
  return m;
}
const kelipatan500 = (P: number[]) => (m: number) => P.filter((p) => { const n = p * (1 - m / 100); return n >= 500 && Math.abs(n - Math.round(n / 500) * 500) < 0.5; }).length;
/** Jumlah interval yang memuat NET satu atau dua angka penting berakhiran 0 atau 5 di posisi kedua. */
const hitungBulat = (P: number[]) => (m: number) => P.filter((h) => { const f = 1 - m / 100, atas = h * f, bawah = sebelum(h) * f, g = 10 ** Math.floor(Math.log10(atas)) / 2; return Math.floor(atas / g + 1e-9) * g > bawah + 1e-9; }).length;
const BOBOT: [number, number][] = [[1, 0.2], [0.5, 0.2], [0.25, 0.1], [0.1, 0.25], [0.05, 0.1], [0.01, 0.1]];
const peluang = (P: number[]) => (m: number) => P.reduce((t, h) => {
  const f = 1 - m / 100, atas = h * f, bawah = sebelum(h) * f, dekade = 10 ** Math.floor(Math.log10(atas));
  let p = 0.05 * ((atas - bawah) / dekade / 9);
  for (const [k, w] of BOBOT) p += w * (Math.floor(atas / (k * dekade) + 1e-9) - Math.floor(bawah / (k * dekade) + 1e-9)) * (k / 9);
  return t + Math.log(p);
}, 0);

const persen = (a: number, b: number) => `${a} dari ${b} (${((100 * a) / b).toFixed(1)}%)`;
type Hitung = { benar: number; dekat: number; uji: number };
const catat = (h: Hitung, tebakan: number, asli: number) => { h.uji++; if (Math.abs(tebakan - asli) < 0.005) h.benar++; if (Math.abs(tebakan - asli) <= 0.5) h.dekat++; };
const baru = (): Hitung => ({ benar: 0, dekat: 0, uji: 0 });

const pas = (A: number[], B: number[], x: number, y: number) => A.every((h, i) => {
  // NET yang sama harus ada di kedua interval; toleransi Rp1 untuk pembulatan ke rupiah sebelum dua angka penting
  const f = 1 - x / 100, g = 1 - y / 100;
  return Math.max(sebelum(h) * f, sebelum(B[i]) * g) < Math.min(h * f, B[i] * g) + 1e-6;
});

if (folderRab) {
  const hargaTabel = (o: (typeof TABEL)[number], m: number) => Object.values(hargaTampil(hitungResmi(o.barang, "median", m)).satuan).filter((h): h is number => !!h);
  console.log(`Tabel rinci: ${TABEL.length} RAB contoh ber-NET x ${MARGIN.length} margin`);
  const bebas: Record<string, Hitung> = {}, empat: Record<string, Hitung> = {};
  const perRab: string[] = [];
  for (const o of TABEL) {
    const rab = { b: baru(), e: baru() };
    for (const m of MARGIN) {
      const P = hargaTabel(o, m);
      for (const [nama, skor] of [["1 kelipatan Rp500", kelipatan500(P)], ["2a interval, NET bulat terbanyak", hitungBulat(P)], ["2b interval, kemungkinan terbesar", peluang(P)]] as const) {
        const t = terbaik(GRID, skor);
        catat((bebas[nama] ??= baru()), t, m);
        if (nama.startsWith("2b")) catat(rab.b, t, m);
        if (EMPAT.includes(m)) { const u = terbaik(EMPAT, skor); catat((empat[nama] ??= baru()), u, m); if (nama.startsWith("2b")) catat(rab.e, u, m); }
      }
    }
    perRab.push(`  ${o.nama} (${hargaTabel(o, 10).length} harga): dalam 0,5 poin ${persen(rab.b.dekat, rab.b.uji)}, dari empat pilihan ${persen(rab.e.benar, rab.e.uji)}`);
  }
  for (const [n, h] of Object.entries(bebas)) console.log(`  ${n}: tanpa daftar grade tepat ${persen(h.benar, h.uji)}, dalam 0,5 poin ${persen(h.dekat, h.uji)}; dari empat pilihan ${persen(empat[n].benar, empat[n].uji)}`);
  console.log("Serangan 2b per RAB\n" + perRab.join("\n"));
  let satu = 0, kasus = 0, tebak = 0;
  for (const o of TABEL) for (const x of EMPAT) for (const y of EMPAT) if (x !== y) {
    const A = hargaTabel(o, x), B = hargaTabel(o, y);
    const cocok = EMPAT.flatMap((p) => EMPAT.filter((q) => q !== p && pas(A, B, p, q)));
    kasus++; tebak += 1 / cocok.length; if (cocok.length === 1) satu++;
  }
  console.log(`3 ganti grade: ${persen(satu, kasus)} tersisa satu pasangan, tebakan benar rata-rata ${((100 * tebak) / kasus).toFixed(1)}%`);
  for (const o of TABEL) { const naik = MARGIN.map((m) => { const h = hitungResmi(o.barang, "median", m); return h.totalHarga.div(h.totalNet.mul(100).div(D(100).minus(m))).minus(1).mul(100).toNumber(); }).sort((a, b) => a - b); console.log(`  kenaikan total karena pembulatan ${o.nama}: median ${((naik[2] + naik[3]) / 2).toFixed(2)}%, terburuk ${naik[5].toFixed(2)}%`); }
  process.exit(0);
}

console.log(`${ACUAN.length} jenis acuan x 3 dasar x ${MARGIN.length} margin, skala ${SKALA.peserta} peserta, ${SKALA.hari} hari, ${SKALA.titik} titik`);
const bebas: Record<string, Hitung> = {}, pilih4: Record<string, Hitung> = {};
for (const a of ACUAN) for (const d of DASAR) for (const m of MARGIN) {
  const P = harga(a, d, m);
  if (P.length === 0) continue;
  for (const [nama, skor] of [["1 kelipatan Rp500", kelipatan500(P)], ["2a interval, NET bulat terbanyak", hitungBulat(P)], ["2b interval, kemungkinan terbesar", peluang(P)]] as const) {
    catat((bebas[nama] ??= baru()), terbaik(GRID, skor), m);
    if (EMPAT.includes(m)) catat((pilih4[nama] ??= baru()), terbaik(EMPAT, skor), m);
  }
}
console.log("\nPenyerang tanpa daftar grade (5.999 calon margin; peluang acak 0,02% tepat, sekitar 1,7% dalam 0,5 poin)");
for (const [n, h] of Object.entries(bebas)) console.log(`  ${n}: tepat ${persen(h.benar, h.uji)}, dalam 0,5 poin ${persen(h.dekat, h.uji)}`);
console.log("Penyerang yang memilih dari 5, 10, 15, 20 (peluang acak 25%)");
for (const [n, h] of Object.entries(pilih4)) console.log(`  ${n}: tepat ${persen(h.benar, h.uji)}`);

let tunggal = 0, sisa = 0, tebak = 0, kasus = 0;
const lebar: number[] = [];
for (const a of ACUAN) for (const d of DASAR) for (const x of EMPAT) for (const y of EMPAT) {
  if (x === y) continue;
  const A = harga(a, d, x), B = harga(a, d, y);
  if (A.length === 0) continue;
  kasus++;
  const cocok = EMPAT.flatMap((p) => EMPAT.filter((q) => q !== p && pas(A, B, p, q)).map((q) => [p, q] as const));
  sisa += cocok.length;
  if (cocok.length === 1) tunggal++;
  // peluang benar bila menebak acak di antara pasangan yang masih cocok
  tebak += 1 / cocok.length;
  let bawah = 0, atas = Infinity;
  A.forEach((h, i) => { bawah = Math.max(bawah, sebelum(B[i]) / h); atas = Math.min(atas, B[i] / sebelum(h)); });
  lebar.push((100 * (atas - bawah)) / bawah);
}
lebar.sort((p, q) => p - q);
console.log(`\n3 ganti grade, pasangan dari 5, 10, 15, 20 (12 pasangan, peluang acak 8,3%): ${persen(tunggal, kasus)} tersisa satu pasangan, rata-rata tersisa ${(sisa / kasus).toFixed(1)} pasangan, tebakan benar rata-rata ${((100 * tebak) / kasus).toFixed(1)}%. Median lebar rasio ${lebar[lebar.length >> 1].toFixed(2)}%`);

// 4. pancing skala: tiap butir yang mengikuti peserta atau titik memberi harga persis per satuan lewat titik loncatnya
const pancing4 = baru(), pancingBebas = baru(), pancingTahu4 = baru(), pancingTahuBebas = baru();
let tanpaBahan = 0;
for (const a of ACUAN) for (const d of DASAR) for (const m of MARGIN) {
  const persis: { u: number; galat: number; p: "peserta" | "titik" }[] = [];
  for (const [p, maks] of [["peserta", 1_000_000], ["titik", 10_000]] as const) {
    const di = (n: number) => hargaTampil(hitungResmi(susunButir(a, { ...SKALA, [p]: n }).map((b) => ({ ...b, pilih: true })), d, m)).satuan;
    const ujung = di(maks), setengah = di(maks / 2);
    for (const k of Object.keys(ujung)) {
      if (!ujung[k] || ujung[k] === setengah[k]) continue;
      // cari skala terbesar yang harganya masih di bawah harga di skala terbesar
      let lo = 1, hi: number = maks;
      while (hi - lo > 1) { const t = (lo + hi) >> 1; if (di(t)[k]! < ujung[k]!) lo = t; else hi = t; }
      const batas = sebelum(ujung[k]!);
      persis.push({ u: batas / lo, galat: 1 / lo, p });
    }
  }
  if (persis.length === 0) { tanpaBahan++; continue; }
  // tahuSkala: Admin juga tahu peserta dan titik acara contoh, jadi biaya paket aslinya ikut dicoba
  const skor = (tahuSkala: boolean) => (c: number) => persis.reduce((t, { u, galat, p }) => {
    const kaliSkala = [1, ...(tahuSkala ? a.proyek.map((y) => y.skala[p]).filter((n): n is number => !!n) : [])];
    let s = 0;
    for (const q of kaliSkala) {
      const n = u * (1 - c / 100) * q, tol = n * galat * 1.5;
      for (const g of [1000000, 500000, 100000, 50000, 10000, 5000, 1000, 500, 100]) if (n >= g && 2 * tol < g && Math.abs(n - Math.round(n / g) * g) <= tol) { s = Math.max(s, Math.log(g / Math.max(2 * tol, 1))); break; }
    }
    return t + s;
  }, 0);
  catat(pancingBebas, terbaik(GRID, skor(false)), m);
  catat(pancingTahuBebas, terbaik(GRID, skor(true)), m);
  if (EMPAT.includes(m)) { catat(pancing4, terbaik(EMPAT, skor(false)), m); catat(pancingTahu4, terbaik(EMPAT, skor(true)), m); }
}
console.log(`\n4 pancing skala (skala diubah berulang sesudah grade dipilih); ${tanpaBahan} kombinasi tanpa butir yang mengikuti skala`);
for (const [n, b, e] of [["hanya harga", pancingBebas, pancing4], ["tahu skala acara contoh", pancingTahuBebas, pancingTahu4]] as const) console.log(`  ${n}: tanpa daftar grade tepat ${persen(b.benar, b.uji)}, dalam 0,5 poin ${persen(b.dekat, b.uji)}; dari empat pilihan ${persen(e.benar, e.uji)}`);

console.log("\nKenaikan total akibat pembulatan dibanding harga persis grade (kebutuhan terpilih bawaan, 3 dasar x 6 margin)");
for (const a of ACUAN) {
  const naik: number[] = [];
  for (const d of DASAR) for (const m of MARGIN) {
    const h = hitungResmi(susunButir(a, SKALA), d, m);
    if (h.totalNet.gt(0)) naik.push(h.totalHarga.div(h.totalNet.mul(100).div(D(100).minus(m))).minus(1).mul(100).toNumber());
  }
  naik.sort((p, q) => p - q);
  console.log(`  ${a.jenis}: ${naik.length ? `median ${((naik[(naik.length - 1) >> 1] + naik[naik.length >> 1]) / 2).toFixed(2)}%, terburuk ${naik.at(-1)!.toFixed(2)}%` : "tidak ada harga"}`);
}
