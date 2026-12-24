/*
 * 40 kalimat pembandingan lewat server tiruan, masing-masing dengan semua isian banding, bagi, dan perusahaan yang bisa dipilih Kimi.
 * Jawabannya harus sama untuk semua isian, karena yang dibandingkan dibaca dari kalimat. Juga memeriksa semua tanggal 1 sampai 31.
 *   DATABASE_URL=<basis data leo_data> npx tsx skrip/uji-banding-leo-data.ts
 */
import "dotenv/config";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { db } from "@/lib/db";
import { topikUntuk } from "@/lib/leo";
import { jawabLeoAi } from "@/lib/ai/leoKimi";
import { bacaWaktu, tanggalTakAda } from "@/lib/ai/periodeData";
import { penggunaUji } from "./ukur-leo-ai";
import { angkaUtama, ISIAN, sesiUji } from "./uji-leo-data";

const U = "D'Production Event Organizer", S = "SMARA", T = "Tapussa Bhallika", LABA = { alat: "laba_rugi", fokus: "laba" }, OMZET = { alat: "laba_rugi", fokus: "pendapatan" }, KAS = { alat: "saldo_kas", fokus: "saldo" }, PIUTANG = { alat: "piutang", fokus: "total" }, UTANG = { alat: "utang", fokus: "total" };
type Harap = { pt: string[]; tunggal: string } | { waktu: [string, string] } | "ragu" | { tombol: string };
/** [kalimat, ukuran, yang diharapkan, perusahaan yang dibuka]. `tunggal` adalah pertanyaan satu perusahaan yang angkanya harus sama. */
const SOAL: [string, Record<string, unknown>, Harap, (string | null)?][] = [
  ["laba kita bulan november dibanding SMARA gimana", LABA, { pt: [U, S], tunggal: "laba {pt} november 2026" }],
  ["laba SMARA dibanding kita tahun lalu", LABA, { pt: [U, S], tunggal: "laba {pt} tahun 2025" }],
  ["saldo kas kita dibanding SMARA", KAS, { pt: [U, S], tunggal: "saldo kas {pt}" }],
  ["piutang kita dibanding Tapussa", PIUTANG, { pt: [U, T], tunggal: "total piutang {pt} sekarang" }],
  ["utang kita vs SMARA berapa", UTANG, { pt: [U, S], tunggal: "total utang {pt} sekarang" }],
  ["omzet SMARA dibanding Tapussa 2025", OMZET, { pt: [S, T], tunggal: "omzet {pt} 2025" }],
  ["dibanding SMARA laba kita november 2026 gimana", LABA, { pt: [U, S], tunggal: "laba {pt} november 2026" }],
  ["bandingin laba kita sama SMARA tahun 2025", LABA, { pt: [U, S], tunggal: "laba {pt} 2025" }],
  ["beda laba kita dan Tapussa oktober 2026", LABA, { pt: [U, T], tunggal: "laba {pt} oktober 2026" }],
  ["selisih omzet kita dengan SMARA tahun 2025", OMZET, { pt: [U, S], tunggal: "omzet {pt} 2025" }],
  ["laba kita lebih besar dari SMARA tahun 2025", LABA, { pt: [U, S], tunggal: "laba {pt} 2025" }],
  ["laba november 2026 dibanding SMARA", LABA, { pt: [U, S], tunggal: "laba {pt} november 2026" }],
  ["laba kita dibanding SMARA dan Tapussa tahun 2025", LABA, { pt: [U, S, T], tunggal: "laba {pt} 2025" }],
  ["laba kita ketimbang laba SMARA oktober 2026", LABA, { pt: [U, S], tunggal: "laba {pt} oktober 2026" }],
  ["laba kita versus Tapussa kuartal 3 2026", LABA, { pt: [U, T], tunggal: "laba {pt} kuartal 3 2026" }],
  ["laba kita dibanding SMARA tahun 2025", LABA, { pt: [T, S], tunggal: "laba {pt} 2025" }, "tapussa"],
  ["laba kita dibanding laba bulan oktober 2026", LABA, "ragu"],
  ["laba kita november 2026 dibanding oktober 2026", LABA, { waktu: ["November 2026", "Oktober 2026"] }],
  ["laba SMARA november 2026 dibanding oktober 2026", LABA, { waktu: ["November 2026", "Oktober 2026"] }],
  ["laba kita november 2026 vs november 2025", LABA, { waktu: ["November 2026", "November 2025"] }],
  ["laba tahun 2025 dibanding 2024", LABA, { waktu: ["2025", "2024"] }],
  ["omzet kita 2025 dibanding tahun sebelumnya", OMZET, { waktu: ["2025", "2024"] }],
  ["laba november 2026 dibanding bulan sebelumnya", LABA, { waktu: ["November 2026", "Oktober 2026"] }],
  ["laba kita dibanding SMARA tahun 2025", LABA, { tombol: S }, "smara"],
  ["laba kita dibanding SMARA tahun 2025", LABA, { tombol: S }, null],
  ["saldo kas dibanding SMARA", KAS, { tombol: S }, "smara"],
  ["laba SMARA november 2026 dibanding kita oktober 2026", LABA, "ragu"],
  ["laba SMARA dan Tapussa november 2026 dibanding oktober 2026", LABA, "ragu"],
  ["laba tiap perusahaan 2024 vs 2025", LABA, "ragu"],
  ["laba kita dibanding semua perusahaan tahun 2025", LABA, "ragu"],
  ["laba kita dibanding perusahaan lain tahun 2025", LABA, "ragu"],
  ["laba kita dibanding kompetitor tahun 2025", LABA, "ragu"],
  ["omzet dibanding biaya november 2026", OMZET, "ragu"],
  ["piutang dibanding utang", PIUTANG, "ragu"],
  ["perbandingan laba november 2026", LABA, "ragu"],
  ["laba kas dibanding laba akrual november 2026", LABA, "ragu"],
  ["laba november 2026 dibanding kita", LABA, "ragu"],
  ["laba kita dibanding", LABA, "ragu"],
  ["omzet kita dibanding laba SMARA tahun 2025", OMZET, "ragu"],
  ["laba dibandingkan target SMARA november 2026", LABA, "ragu"],
];

function tanggal() {
  let n = 0;
  const dua = (x: number) => String(x).padStart(2, "0"), akhir = (t: number, b: number) => new Date(Date.UTC(t, b, 0)).getUTCDate(), BULAN = "januari februari maret april mei juni juli agustus september oktober november desember".split(" ");
  for (const kini of ["2026-12-24", "2027-01-01", "2028-02-29", "2028-03-31", "2026-03-01", "2027-12-31"]) {
    const [t, b] = kini.split("-").map(Number);
    for (let hari = 1; hari <= 31; hari++) {
      const periksa = (teks: string, th: number, bl: number, pasti = true) => {
        n++;
        const w = bacaWaktu(teks, kini), ada = hari <= akhir(th, bl), iso = `${th}-${dua(bl)}-${dua(hari)}`;
        if (!ada) { assert.ok(!w.periode.length || w.sisa.length, `${kini} ${teks}: ${JSON.stringify(w.periode)}`); assert.match(tanggalTakAda(teks, kini) ?? "", new RegExp(`Tanggal ${hari} tidak ada di`), `${kini} ${teks}`); return; }
        assert.equal(tanggalTakAda(teks, kini), null, `${kini} ${teks}`);
        if (pasti && !w.sisa.length) assert.equal(w.periode[0]?.dari, iso, `${kini} ${teks}`);
        else if (pasti) assert.ok(iso > kini || w.calon?.length, `${kini} ${teks}: tidak terbaca`);
      };
      for (const [i, nama] of BULAN.entries()) for (const th of [t - 1, t, 2028]) periksa(`laba tanggal ${hari} ${nama} ${th}`, th, i + 1);
      periksa(`laba tanggal ${hari} bulan lalu`, b === 1 ? t - 1 : t, b === 1 ? 12 : b - 1);
      periksa(`laba tanggal ${hari} bulan ini`, t, b, false);
      for (const teks of [`laba tanggal ${hari}`, `laba ${hari} bulan lalu`, `laba tanggal ${hari} sampai 31 bulan lalu`, `laba tanggal 1 sampai ${hari}`, `laba ${hari}/${b}`, `laba ${b}/${hari}`, `laba tanggal ${hari} dibanding bulan lalu`, `laba tanggal ${hari}-31 dua bulan lalu`]) { bacaWaktu(teks, kini); n++; }
    }
  }
  console.log(`${n} bacaan tanggal: tidak ada yang berulang tanpa batas`);
}

async function utama() {
  assert.match(process.env.DATABASE_URL ?? "", /leo_data/, "hanya untuk basis data contoh");
  tanggal();
  let balas: unknown;
  const server = createServer((_q, r) => { r.setHeader("content-type", "application/json"); r.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(balas) }, finish_reason: "stop" }] })); });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  Object.assign(process.env, { KIMI_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, KIMI_KUNCI: "uji" });
  const p = penggunaUji("PEMILIK");
  let nomor = 0;
  const tanya = (teks: string, pilih: Record<string, unknown>, aktif: string | null) => { balas = { jenis: "data", panggilan: [{ ...ISIAN, ...pilih }] }; return jawabLeoAi(p, topikUntuk(p), { tanya: teks, path: "/", sesi: { ...sesiUji("PEMILIK", aktif), kunci: async () => `banding-${nomor++}` } }); };
  const salah: string[] = [];
  for (const [kalimat, ukuran, harap, aktif = "utama"] of SOAL) {
    const semua = new Map<string, string>();
    for (const banding of ["tidak", "sebelumnya", "tahun_sebelumnya"]) for (const bagi of ["tidak", "bulan", "perusahaan"]) for (const perusahaan of ["aktif", "semua", "utama", "smara", "tapussa"]) {
      const isian = { banding, bagi, perusahaan }, h = await tanya(kalimat, { ...ukuran, ...isian }, aktif), isi = JSON.stringify([h.teks, h.tabel, h.pilihan]);
      if (semua.has(isi)) continue;
      semua.set(isi, JSON.stringify(isian));
      const tolak = (sebab: string) => salah.push(`${kalimat} [${aktif}] ${JSON.stringify(isian)} ${sebab}: ${h.teks.slice(0, 200)}`), baris = h.tabel?.baris ?? [];
      if (harap === "ragu" || "tombol" in harap) {
        if (/Rp/.test(h.teks) || h.tabel) tolak("menampilkan angka");
        if (harap !== "ragu" && !(h.pilihan?.length === 3 && new Set(h.pilihan.map((x) => x.label)).size === 3 && h.pilihan.every((x) => x.label.includes(`${harap.tombol} dibanding`)))) tolak(`tombol ${h.pilihan?.map((x) => x.label).join(" / ")}`);
      } else if ("waktu" in harap) { if (!harap.waktu.every((x) => h.teks.includes(x))) tolak("bukan dua periode itu"); }
      else {
        if (baris.map((x) => x[0]).sort().join() !== [...harap.pt].sort().join()) { tolak(`perusahaan ${baris.map((x) => x[0]).join(", ")}`); continue; }
        for (const [nama, sel] of baris) {
          const satu = await tanya(harap.tunggal.replace("{pt}", nama === U ? "" : nama), ukuran, "utama"), n = angkaUtama(satu.teks);
          if (n === null || angkaUtama(`: ${sel}.`) !== n) tolak(`${nama} ${sel}, seharusnya ${satu.teks.slice(0, 120)}`);
        }
      }
    }
    // ukuran kedua dari Kimi yang tidak ditulis penanya tidak mengubah jawabannya menjadi angka lain
    for (const kedua of [LABA, OMZET, { alat: "laba_rugi", fokus: "beban" }, KAS, PIUTANG, UTANG]) {
      balas = { jenis: "data", panggilan: [{ ...ISIAN, ...ukuran }, { ...ISIAN, ...kedua, banding: "sebelumnya", perusahaan: "smara" }] };
      const h = await jawabLeoAi(p, topikUntuk(p), { tanya: kalimat, path: "/", sesi: { ...sesiUji("PEMILIK", aktif), kunci: async () => `banding-${nomor++}` } });
      if ((!/Rp/.test(h.teks) && !h.tabel) || semua.has(JSON.stringify([h.teks, h.tabel, h.pilihan]))) continue;
      const pasangan = (kalimat.startsWith("omzet dibanding biaya") && "fokus" in kedua && kedua.fokus === "beban" && /^Pendapatan akrual.*119\.500\.000.*Beban akrual/.test(h.teks)) || (kalimat === "piutang dibanding utang" && kedua === UTANG && /^Piutang D.*Utang D/.test(h.teks));
      if (!pasangan) salah.push(`${kalimat} + ${kedua.fokus} ${kedua.alat}: ${h.teks.slice(0, 220)}`);
    }
    if (semua.size > 1) salah.push(`${kalimat} [${aktif}]: ${semua.size} jawaban berbeda menurut isian Kimi`);
  }
  // lanjutan: perusahaan pertanyaan sebelumnya menjadi pihak satunya, dan pasangannya bertahan saat periodenya diganti
  const RANTAI: [string[], string[], string][] = [
    [["laba november 2026", "dibanding SMARA?"], [U, S], "November 2026"], [["laba SMARA november 2026", "dibanding kita?"], [U, S], "November 2026"], [["laba SMARA november 2026", "kalau dibanding Tapussa?"], [S, T], "November 2026"],
    [["laba SMARA dibanding Tapussa 2025", "kalau 2024?"], [S, T], "2024"], [["laba kita dibanding SMARA 2025", "kalau oktober 2026?"], [U, S], "Oktober 2026"],
  ];
  for (const [kalimat, pt, waktu] of RANTAI) for (const lanjut of [true, false]) for (const bagi of ["tidak", "perusahaan"]) {
    const kunci = `rantai-${nomor++}`;
    let h: Awaited<ReturnType<typeof tanya>> | null = null;
    for (const [i, t] of kalimat.entries()) { balas = { jenis: "data", panggilan: [{ ...ISIAN, ...LABA, ...(i ? { lanjut, bagi, perusahaan: "smara", banding: "sebelumnya" } : {}) }] }; h = await jawabLeoAi(p, topikUntuk(p), { tanya: t, path: "/", sesi: { ...sesiUji("PEMILIK"), kunci: async () => kunci } }); }
    if ((h!.tabel?.baris ?? []).map((x) => x[0]).sort().join() !== [...pt].sort().join() || !h!.teks.includes(waktu)) salah.push(`${kalimat.join(" > ")} [${lanjut} ${bagi}]: ${h!.teks.slice(0, 200)}`);
  }
  // galat di mana pun pada jalur data dijawab kalimat biasa
  const rusak = async () => { throw new Error("rusak"); };
  for (const sesi of [{ ...sesiUji("PEMILIK"), aktif: rusak }, { ...sesiUji("PEMILIK"), kunci: rusak }]) for (const isian of [undefined, { alat: "x" }]) {
    const h = await jawabLeoAi(p, topikUntuk(p), { tanya: "yang bulan lalu?", path: "/", sesi, isian });
    assert.ok(h.teks.length > 20 && !/Rp|rusak/.test(h.teks), h.teks);
  }
  server.close();
  await db.$disconnect();
  if (salah.length) console.log(salah.join("\n"));
  assert.equal(salah.length, 0);
  console.log(`${SOAL.length} kalimat pembandingan x 45 isian: jawabannya ditentukan kalimat`);
}
void utama().catch((e) => { console.error(e instanceof Error ? e.message.slice(0, 600) : e); process.exit(1); });
