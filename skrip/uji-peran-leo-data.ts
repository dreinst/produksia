/*
 * Kisi [ukuran x pemilik x penghubung x jenis nama x keterangan waktu x perusahaan yang dibuka] lewat server tiruan, dengan isian Kimi
 * yang benar dan yang keliru. Tiap angka yang tampil dicocokkan dengan pembacaan alat yang benar-benar terjadi: semua peran harus termuat.
 * Peran yang diharapkan berasal dari penyusun kalimatnya, tidak dari pembaca peran di server.
 *   DATABASE_URL=<basis data leo_data> npx tsx skrip/uji-peran-leo-data.ts [benih] [banyak kalimat] [berkas hasil]
 */
import "dotenv/config";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { db } from "@/lib/db";
import { topikUntuk } from "@/lib/leo";
import { jawabLeoAi } from "@/lib/ai/leoKimi";
import { hariIniWib } from "@/lib/waktu";
import { laporanHutang } from "@/lib/laporanRekanan";
import { penggunaUji } from "./ukur-leo-ai";
import { angkaUtama, ISIAN, sesiUji } from "./uji-leo-data";

const wib = (d: Date) => new Date(d.getTime() + 7 * 3_600_000).toISOString().slice(0, 10), tanggalSampai = (iso: string) => new Date(`${iso}T23:59:59.999+07:00`);
type Jalan = { alat: string; fokus: string; cari: string; pt: string | null; dari: string; sampai: string };
const kini = hariIniWib(), [t, b] = kini.split("-").map(Number), hari = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const senin = hari(kini, -((new Date(`${kini}T00:00:00Z`).getUTCDay() + 6) % 7)), awalBulan = `${kini.slice(0, 7)}-01`, akhirBulan = new Date(Date.UTC(t, b, 0)).toISOString().slice(0, 10);

const UKURAN: [kata: string, pilih: Record<string, unknown>, hubungan: boolean][] = [
  ["laba", { alat: "laba_rugi", fokus: "laba" }, false], ["omzet", { alat: "laba_rugi", fokus: "pendapatan" }, false], ["pengeluaran", { alat: "laba_rugi", fokus: "beban" }, false], ["saldo kas", { alat: "saldo_kas", fokus: "saldo" }, false],
  ["utang", { alat: "utang", fokus: "total" }, true], ["piutang", { alat: "piutang", fokus: "total" }, true], ["tagihan", { alat: "utang", fokus: "total" }, true], ["pembelian", { alat: "pembelian", fokus: "total" }, false], ["pembayaran", { alat: "pembayaran", fokus: "ke_vendor" }, true],
];
const PEMILIK: [string, string | null][] = [["", null], ["kita", "aktif"], ["SMARA", "smara"], ["Tapussa", "tapussa"]];
const PENGHUBUNG = ["ke", "dari", "sama", "dengan", "nagih", "punya", "di", "pada", "dan", "dibanding", "plus", "+", "&", "terhadap", ""] as const;
const NAMA: [string, "sendiri" | "klien" | "vendor" | "acara" | "tidak", string][] = [["SMARA", "sendiri", "smara"], ["Tapussa", "sendiri", "tapussa"], ["kita", "sendiri", "aktif"], ["Kala Cemara", "klien", "cemara"], ["Rotan Timur", "vendor", "rotan"], ["acara Kirana Expo", "acara", "kirana"], ["", "tidak", ""]];
type W = [kalimat: string, peran: "tidak" | "lain" | "tempo", dari: string, sampai: string];
const minggu: [string, string] = [senin, hari(senin, 6)], bulan: [string, string] = [awalBulan, akhirBulan];
const WAKTU: W[] = [
  ["", "tidak", "", ""], ["hari ini", "lain", kini, kini], ["minggu ini", "lain", senin, kini], ["bulan ini", "lain", awalBulan, kini], ["november 2025", "lain", "2025-11-01", "2025-11-30"], ["tahun 2025", "lain", "2025-01-01", "2025-12-31"],
  ...(["yang harus dibayar", "yang mesti dilunasi", "yang jatuh tempo", "yang wajib kita bayar", "yang jatuh temponya"] as const).flatMap((x): W[] => [[`${x} hari ini`, "tempo", kini, kini], [`${x} minggu ini`, "tempo", ...minggu], [`${x} mulai november 2025`, "tempo", "2025-11-01", kini], [`${x} bulan ini`, "tempo", ...bulan], [`${x} november 2025`, "tempo", "2025-11-01", "2025-11-30"]]),
];

const jalannya = (h: unknown): Jalan[] | undefined => (h as { jalan?: Jalan[] }).jalan;
/** Peran yang hilang dari pembacaan, atau null bila semuanya termuat. "tanpa angka" berarti kalimatnya memang tidak punya angka yang sah. */
function kurang(u: (typeof UKURAN)[number], p: (typeof PEMILIK)[number], hub: (typeof PENGHUBUNG)[number], n: (typeof NAMA)[number], w: W, aktif: string | null, jalan: Jalan[]): string | null {
  if (hub === "pada" && !u[2]) hub = "di"; // "pada" bersama laba atau saldo hanya berarti "di"
  const nyata = (id: string | null) => (id === "aktif" ? aktif : id), pt = new Set(jalan.map((j) => j.pt)), punya = p[1] ? nyata(p[1]) : undefined;
  const lawan = n[1] === "sendiri" ? nyata(n[2]) : undefined, wajib = new Set<string | null>();
  if (n[2] === "aktif" && !p[1] && /^(ke|sama|dengan|pada|dari|nagih)$/.test(hub)) {
    // "kita" tanpa pihak lain: pasangannya klien atau vendor, jadi arahnya yang diperiksa
    const arah = { utang: hub === "dari" ? "utang" : "piutang", tagihan: hub === "ke" ? "utang" : "", pembayaran: "pembayaran", piutang: hub === "dari" ? "piutang" : "" }[u[0]] ?? (hub === "dari" || (hub === "ke" && u[0] === "omzet") ? String(u[1].alat) : "");
    if (!jalan.every((j) => j.alat === arah || (u[0] === "omzet" && j.alat === "penjualan"))) return `arah terhadap kita: ${arah || "tanpa angka"}`;
    if (u[0] === "pembayaran" && !jalan.every((j) => j.fokus === (hub === "dari" ? "ke_vendor" : "dari_klien"))) return "arah pembayaran";
  } else if (punya !== undefined) wajib.add(punya);
  if (n[1] === "sendiri" && !(n[2] === "aktif" && !p[1] && /^(ke|sama|dengan|pada|dari|nagih)$/.test(hub))) {
    const milik = hub === "punya" || hub === "di" || hub === "";
    if (/^(ke|sama|dengan|nagih|pada|plus|\+)$/.test(hub) || (hub === "terhadap" && u[2]) || (hub === "dari" && (u[2] || p[1] || /omzet|pembelian/.test(u[0])))) return "tanpa angka: lawan sendiri";
    if (milik && p[1] && p[1] !== "aktif" && n[2] !== p[1]) return "tanpa angka: dua pemilik";
    if (milik && p[1] === "aktif" && u[2] && n[2] !== "aktif") return "tanpa angka: utang kita dan perusahaan sendiri";
    if (milik && p[1] === "aktif") wajib.clear();
    wajib.add(lawan!);
  } else if (n[1] !== "tidak" && n[1] !== "sendiri") {
    if (/^(dibanding|plus|\+|&)$/.test(hub)) return "tanpa angka: bukan perusahaan";
    if (!jalan.every((j) => j.cari.toLowerCase().includes(n[2]))) return `nama ${n[0]}`;
    const boleh = { klien: /^(piutang|penjualan|pembayaran|proyek|laba_proyek)$/, vendor: /^(utang|pembelian|pembayaran|vendor_barang)$/, acara: /^(proyek|laba_proyek)$/ }[n[1]];
    if (!jalan.every((j) => boleh.test(j.alat))) return `jenis nama ${n[0]}`;
  }
  // acara dibaca dari perusahaan pemiliknya
  if (n[1] !== "acara" || (p[1] && p[1] !== "aktif")) for (const x of wajib) if (!pt.has(x)) return `perusahaan ${x}`;
  if (wajib.size && !/^(dibanding|terhadap)$/.test(hub) && n[1] !== "acara" && [...pt].some((x) => !wajib.has(x))) return "perusahaan lain";
  if (!wajib.size && n[1] !== "acara" && !(pt.size === 1 && pt.has(aktif))) return "perusahaan tidak disebut";
  if (w[1] === "tempo" && !jalan.every((j) => j.fokus === "akan_jatuh_tempo" && j.dari === w[2] && j.sampai === w[3])) return "tanggal jatuh tempo";
  if (w[1] === "lain" && !jalan.every((j) => (/^(piutang|utang|saldo_kas|stok)$/.test(j.alat) ? j.fokus !== "akan_jatuh_tempo" : j.dari === w[2]) && j.sampai === w[3])) return "waktu";
  if (w[1] === "tidak" && jalan.some((j) => j.fokus === "akan_jatuh_tempo")) return "waktu tidak disebut";
  return null;
}

async function utama() {
  assert.match(process.env.DATABASE_URL ?? "", /leo_data/, "hanya untuk basis data contoh");
  let balas: unknown, benih = Number(process.argv[2] ?? 1), nomor = 0;
  const banyak = Number(process.argv[3] ?? 3200), acak = (n: number) => { benih = (benih * 48271) % 2147483647; return benih % n; }, ambil = <T,>(xs: readonly T[]) => xs[acak(xs.length)];
  const server = createServer((_q, r) => { r.setHeader("content-type", "application/json"); r.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(balas) }, finish_reason: "stop" }] })); });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  Object.assign(process.env, { KIMI_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, KIMI_KUNCI: "uji" });
  const p = penggunaUji("PEMILIK"), sudah = new Set<string>(), salah: string[] = [], hitung = { kalimat: 0, jawaban: 0, angka: 0, tombol: 0, tanpaAngka: 0 }, keluar: string[] = [];
  while (hitung.kalimat < banyak) {
    const u = ambil(UKURAN), o = ambil(PEMILIK), hub = ambil(PENGHUBUNG), n = ambil(NAMA), w = ambil(WAKTU), aktif = ambil(["utama", "smara", null]);
    if ((n[1] === "tidak") !== (hub === "") && !(hub === "" && n[1] === "sendiri" && !o[1])) continue;
    if (o[1] && n[1] === "sendiri" && o[1] === n[2]) continue;
    const kalimat = [u[0], o[0], hub, n[0], w[0], "berapa"].filter(Boolean).join(" ");
    if (sudah.has(`${kalimat} ${aktif}`)) continue;
    sudah.add(`${kalimat} ${aktif}`);
    hitung.kalimat++;
    const cari = n[1] === "klien" || n[1] === "vendor" || n[1] === "acara" ? n[0].replace("acara ", "") : "", benar = { ...u[1], cari }, lain = ambil(UKURAN);
    const keliru = { ...lain[1], ...(acak(2) ? { cari } : {}), perusahaan: ambil(["aktif", "semua", "utama", "smara", "tapussa"]), banding: ambil(["tidak", "sebelumnya", "tahun_sebelumnya"]), bagi: ambil(["tidak", "bulan", "perusahaan"]), daftar: acak(2) === 1, ...(acak(3) || !/^(utang|piutang)$/.test(String(lain[1].alat)) ? {} : { fokus: ambil(["jatuh_tempo", "belum_jatuh_tempo", "akan_jatuh_tempo"]) }) };
    for (const pilih of [benar, keliru]) {
      balas = { jenis: "data", panggilan: [{ ...ISIAN, ...pilih }] };
      const h = await jawabLeoAi(p, topikUntuk(p), { tanya: kalimat, path: "/", sesi: { ...sesiUji("PEMILIK", aktif), kunci: async () => `peran-${nomor++}` } });
      hitung.jawaban++;
      const jalan = jalannya(h);
      keluar.push(`${jalan ? "LANGSUNG" : h.pilihan ? "tombol" : "tanpa"} | ${aktif} | ${kalimat} => ${h.teks.replace(/\s+/g, " ").slice(0, 170)}`);
      if (!jalan) { hitung[h.pilihan ? "tombol" : "tanpaAngka"]++; if (/Rp [\d.]/.test(h.teks) || h.tabel) salah.push(`${kalimat}: angka tanpa catatan pembacaan`); continue; }
      if (!/Rp|\d (unit|faktur)|tidak punya/.test(h.teks) && !h.tabel) { hitung.tanpaAngka++; continue; }
      hitung.angka++;
      const k = kurang(u, o, hub, n, w, aktif, jalan);
      if (k) salah.push(`[${aktif}] ${kalimat} ${JSON.stringify(pilih)} (${k}) => ${h.teks.slice(0, 170)}`);
    }
  }
  // kalimat antarperusahaan: satu kalimat dan tautan, tautannya hanya untuk yang berhak
  const antar = ["SMARA", "Tapussa"].flatMap((x) => [`utang kita ke ${x}`, `utang kita ke ${x} berapa`, `utang kita sama ${x}`, `hutang kita dengan ${x} berapa`, `utang kita pada ${x}`, `kita ngutang ke ${x} berapa`, `kita masih utang ke ${x} berapa`, `berapa utang yang harus kita bayar ke ${x}`, `sisa utang kita ke ${x}`, `piutang kita ke ${x} berapa`, `piutang kita sama ${x} berapa`, `piutang kita dengan ${x}`, `piutang kita di ${x} berapa`, `utang ${x} ke kita berapa`, `${x} masih ngutang ke kita berapa`, `${x} utang ke kita berapa`, `berapa ${x} utang ke kita`]).concat(["utang Tapussa ke SMARA berapa", "utang SMARA sama Tapussa berapa", "piutang Tapussa ke SMARA berapa"]);
  for (const aktif of ["utama", "smara", null]) for (const pilih of [UKURAN[4][1], { ...UKURAN[5][1], perusahaan: "smara", bagi: "perusahaan", banding: "sebelumnya" }]) for (const berhak of [true, false]) for (const tanya of antar) {
    const q = berhak ? p : { ...p, hak: p.hak.filter((x) => !x.startsWith("antar-perusahaan")) };
    balas = { jenis: "data", panggilan: [{ ...ISIAN, ...pilih }] };
    const h = await jawabLeoAi(q, topikUntuk(q), { tanya, path: "/", sesi: { ...sesiUji("PEMILIK", aktif), pengguna: async () => q, kunci: async () => `antar-${nomor++}` } });
    if (/Rp|\d/.test(h.teks) || h.pilihan || !/antarperusahaan/.test(h.teks) || !!h.sumber?.some((x) => x.href === "/buku-besar/antar-perusahaan") !== berhak) salah.push(`${tanya}: ${h.teks}`);
  }
  // jatuh tempo: angkanya sama dengan jumlah sisa faktur yang tanggal jatuh temponya di rentang itu
  for (const [kalimat, cari, dari, sampai] of [["berapa yang harus kita bayar minggu ini", "", ...minggu], ["utang yang jatuh tempo hari ini", "", kini, kini], ["utang ke Rotan Timur yang harus dibayar minggu ini", "Rotan Timur", ...minggu], ["utang yang mesti dilunasi bulan ini", "", ...bulan], ["utang yang harus dibayar minggu depan", "", hari(senin, 7), hari(senin, 13)]] as const) {
    balas = { jenis: "data", panggilan: [{ ...ISIAN, alat: "utang", fokus: "total", cari }] };
    const h = await jawabLeoAi(p, topikUntuk(p), { tanya: kalimat, path: "/", sesi: { ...sesiUji("PEMILIK"), kunci: async () => `tempo-${nomor++}` } }), jalan = jalannya(h) ?? [];
    const l = await laporanHutang(db, tanggalSampai(kini), "utama"), harap = l.kelompok.filter((x) => x.nama.includes(cari)).flatMap((x) => x.faktur).filter((f) => f.jatuhTempo && wib(f.jatuhTempo) >= dari && wib(f.jatuhTempo) <= sampai).reduce((n, f) => n + Number(f.sisa), 0);
    if (jalan[0]?.dari !== dari || jalan[0]?.sampai !== sampai || !/jatuh tempo \d/.test(h.teks) || angkaUtama(h.teks) !== harap) salah.push(`${kalimat} (harap ${harap}): ${h.teks}`);
  }
  server.close();
  await db.$disconnect();
  if (process.argv[4]) writeFileSync(process.argv[4], keluar.join("\n"));
  console.log(JSON.stringify(hitung));
  if (salah.length) console.log(`${salah.length} angka yang perannya tidak termuat:\n${salah.slice(0, 40).join("\n")}`);
  assert.equal(salah.length, 0);
  console.log("semua peran nama dan waktu termuat di pembacaan alat");
}
void utama().catch((e) => { console.error(e instanceof Error ? e.message.slice(0, 200) : e); process.exit(1); });
