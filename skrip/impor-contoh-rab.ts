import "dotenv/config";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { db } from "../src/lib/db";
import type { Prisma } from "../src/prisma-klien/client";
import { PANJANG, type IsiContohRab } from "../src/lib/tabelRab";

/*
 * Memuat RAB acara lama sebagai contoh rancangan (ContohRab) dari berkas di luar repo (isinya harga asli).
 *
 *   npx tsx skrip/impor-contoh-rab.ts --rab=<folder> [--terapkan]
 *
 * Jalankan sesudah skrip/impor-acuan-event.ts, karena jenis event-nya harus sudah ada. Tanpa --terapkan hanya mencetak
 * rencana. Aman diulang: contoh bersidik sama dilewati. Rancangan yang sudah dibuat tidak ikut berubah, karena isinya
 * disalin saat dibuat.
 */

type BarangMentah = {
  deskripsi: string; rincian: string[]; vendor: string | null; kategori: string; net: number | null; jual: number; cek: string[];
  pakai: { qty: number; satuan: string; freq: number; satuanFreq: string; ukuran: string; cara: string; netSatuan: number | null; jualLama: number | null };
};
type Mentah = {
  kunci: string; jenis: string; nama: string; tanggal: string | null; skala: { peserta: number | null; hari: number | null; titik: number | null }; status: string; tanda: string | null; ditahan: boolean;
  totalNet: number; totalJual: number; bagian: { judul: string; barang: BarangMentah[] }[];
};

/** Naikkan bila cara ubah di bawah berganti, supaya impor ulang menulis lagi. */
const VERSI = "1";
const potong = (t: string, n: number) => [...t.trim()].slice(0, n).join("");

function ubah(m: Mentah): { isi: IsiContohRab; jumlah: number; berNet: number } {
  let jumlah = 0, berNet = 0, net = 0, jual = 0;
  const bagian = m.bagian.map((b) => ({
    judul: potong(b.judul, PANJANG.judul),
    barang: b.barang.map((x) => {
      const p = x.pakai, cek = [...x.cek];
      if (!(p.qty > 0) || !(p.freq > 0) || !x.deskripsi || !x.kategori) throw new Error(`${m.kunci}: baris tidak lengkap (${x.deskripsi})`);
      net += (p.netSatuan ?? 0) * p.qty * p.freq; jual += x.jual;
      if (p.cara === "1 paket" && !cek.length) cek.push("Harga satuannya tidak habis dibagi, jadi dihitung sebagai 1 paket");
      // NET 0 di RAB lama berarti tidak dicatat, bukan gratis, jadi dibiarkan kosong supaya Pemilik mengisinya
      const netSatuan = p.netSatuan || null;
      if (p.netSatuan === 0) cek.push("NET tertulis 0 di RAB contoh");
      jumlah++; if (netSatuan) berNet++;
      return {
        deskripsi: potong(x.deskripsi, PANJANG.nama), ukuran: potong(p.ukuran, PANJANG.ukuran), qty: p.qty, satuan: potong(p.satuan, PANJANG.satuan), freq: p.freq, satuanFreq: potong(p.satuanFreq, PANJANG.satuan),
        vendor: potong(x.vendor ?? "", PANJANG.vendor), kategori: x.kategori, catatan: x.rincian.length ? potong(`Isi: ${x.rincian.join("; ")}`, PANJANG.catatan) : "", netSatuan, jualLama: p.jualLama, cek: cek.join(". "),
      };
    }),
  }));
  if (Math.abs(net - m.totalNet) > 0.5 || Math.abs(jual - m.totalJual) > 0.5) throw new Error(`${m.kunci}: jumlah baris tidak sama dengan total di berkas`);
  return { isi: { bagian }, jumlah, berNet };
}

async function main() {
  const folder = process.argv.find((a) => a.startsWith("--rab="))?.slice(6), terapkan = process.argv.includes("--terapkan");
  if (!folder) throw new Error("Isi --rab=<folder>");
  const alamat = new URL(process.env.DATABASE_URL ?? "");
  console.log(`Basis data ${alamat.hostname}:${alamat.port}${alamat.pathname}, mode ${terapkan ? "TERAPKAN" : "rencana"}`);
  const daftar = readdirSync(folder).filter((n) => n.endsWith(".json")).map((f) => { const teks = readFileSync(join(folder, f), "utf8"); return { m: JSON.parse(teks) as Mentah, sidik: createHash("sha256").update(VERSI + teks).digest("hex") }; });
  // contoh dengan barang terbanyak di depan, yang ditahan selalu paling belakang
  const urut = daftar.map((d) => ({ ...d, ...ubah(d.m) })).sort((a, b) => Number(a.m.ditahan) - Number(b.m.ditahan) || b.jumlah - a.jumlah || a.m.status.localeCompare(b.m.status) || a.m.kunci.localeCompare(b.m.kunci));
  await db.$transaction(async (tx) => {
    const ada = new Map((await tx.contohRab.findMany({ select: { kunci: true, sidik: true, urut: true } })).map((x) => [x.kunci, x]));
    const jenis = new Set((await tx.acuanEvent.findMany({ select: { jenis: true } })).map((a) => a.jenis));
    for (const [i, { m, sidik, isi, jumlah, berNet }] of urut.entries()) {
      if (!jenis.has(m.jenis)) throw new Error(`Jenis event ${m.jenis} belum ada. Jalankan impor-acuan-event.ts dulu`);
      const lama = ada.get(m.kunci);
      const status = !lama ? "BARU" : lama.sidik === sidik && lama.urut === i ? "SAMA" : "UBAH";
      console.log(`  ${status}  ${m.jenis}/${m.kunci}: ${jumlah} barang, ${berNet} ber-NET${m.ditahan ? ", ditahan" : ""}`);
      if (!terapkan || status === "SAMA") continue;
      const data = { jenis: m.jenis, nama: m.nama, tanggal: m.tanggal, peserta: m.skala.peserta, hari: m.skala.hari, titik: m.skala.titik, jumlahBarang: jumlah, barangBerNet: berNet, ditahan: m.ditahan, tanda: m.tanda, urut: i, isi: isi as unknown as Prisma.InputJsonValue, sidik, diimporPada: new Date() };
      await tx.contohRab.upsert({ where: { kunci: m.kunci }, create: { kunci: m.kunci, ...data }, update: data });
    }
    for (const k of ada.keys()) if (!urut.some((u) => u.m.kunci === k)) console.log(`  CATAT ${k} ada di basis data tetapi tidak ada di folder, dibiarkan`);
  }, { timeout: 120_000 });
  console.log(terapkan ? "Selesai ditulis." : "Belum ada yang ditulis. Tambahkan --terapkan untuk menulis.");
}

main().catch((e) => { console.error(`GAGAL: ${(e as Error).message}`); process.exitCode = 1; }).finally(() => db.$disconnect());
