import "dotenv/config";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { db } from "../src/lib/db";
import type { Prisma } from "../src/prisma-klien/client";
import { kunciButir, type IsiAcuan } from "../src/lib/acuanEvent";
import { gabungBarisKembar, kunciNamaPemasok } from "../src/lib/namaPemasok";

/*
 * Memuat acuan RAB per jenis event dan barang per pemasok dari berkas di luar repo (isinya harga asli).
 *
 *   npx tsx skrip/impor-acuan-event.ts --acuan=<folder> [--barang=<berkas.json> --perlu-dicek=<slug,slug>] [--terapkan]
 *
 * Tanpa --terapkan hanya mencetak rencana. Aman diulang: acuan bersidik sama dilewati, barang di-upsert per pemasok dan
 * kunci sumber. Pemasok dicari lewat nama lalu nama lainnya, dan tidak dibuat; nama yang tidak ditemukan dilaporkan. --perlu-dicek wajib ada bersama --barang
 * (boleh kosong) supaya acara yang sumbernya belum pasti tidak lolos tanpa tanda. Slug = bagian kunciSumber sebelum "|".
 */

type BarangMentah = {
  vendor: string; tertulisDiRab: string | null; bersamaVendorLain: boolean; barang: string; kategori: string; satuan: string | null;
  jumlah: number | null; netSatuan: number | null; net: number | null; proyek: string; kodeProyek: string | null; kunciSumber: string;
};

const isi = (n: string) => process.argv.find((a) => a.startsWith(`${n}=`))?.slice(n.length + 1);

function bacaAcuan(folder: string): { a: IsiAcuan; sidik: string }[] {
  const hasil: { a: IsiAcuan; sidik: string }[] = [];
  for (const f of readdirSync(folder).filter((n) => n.endsWith(".json")).sort()) {
    const teks = readFileSync(join(folder, f), "utf8");
    const a = JSON.parse(teks) as IsiAcuan;
    if (!a || !Array.isArray(a.kebutuhan)) { console.log(`  LEWAT ${f}: bukan berkas acuan`); continue; }
    const salah: string[] = [];
    if (!a.jenis || !a.nama || !Array.isArray(a.timeline) || !Array.isArray(a.proyek) || !Array.isArray(a.ceklis)) salah.push("bagian wajib tidak lengkap");
    const nama = new Set<string>();
    for (const k of a.kebutuhan) {
      if (!k.nama || !k.kategori || nama.has(kunciButir(k.nama))) salah.push(`kebutuhan kosong atau ganda: ${k.nama}`);
      nama.add(kunciButir(k.nama));
      for (const s of [k.hargaNet, k.biayaNet]) if (s && !(s.terendah >= 0 && s.terendah <= s.median && s.median <= s.tertinggi && s.jumlahData >= 1)) salah.push(`sebaran harga tidak sah: ${k.nama}`);
    }
    if (salah.length) throw new Error(`${f}: ${salah.join("; ")}`);
    hasil.push({ a, sidik: createHash("sha256").update(teks).digest("hex") });
  }
  return hasil;
}

async function main() {
  const folder = isi("--acuan"), berkas = isi("--barang"), dicek = isi("--perlu-dicek"), terapkan = process.argv.includes("--terapkan");
  if (!folder && !berkas) throw new Error("Isi --acuan=<folder> atau --barang=<berkas>");
  if (berkas && dicek === undefined) throw new Error("--barang wajib disertai --perlu-dicek=<slug,slug> (boleh kosong)");
  const alamat = new URL(process.env.DATABASE_URL ?? "");
  console.log(`Basis data ${alamat.hostname}:${alamat.port}${alamat.pathname}, mode ${terapkan ? "TERAPKAN" : "rencana"}`);

  await db.$transaction(async (tx) => {
    if (folder) {
      const ada = new Map((await tx.acuanEvent.findMany({ select: { jenis: true, sidik: true } })).map((x) => [x.jenis, x.sidik]));
      for (const { a, sidik } of bacaAcuan(folder)) {
        const status = !ada.has(a.jenis) ? "BARU " : ada.get(a.jenis) === sidik ? "SAMA " : "UBAH ";
        console.log(`  ${status} acuan ${a.jenis}: ${a.jumlahContoh} contoh, ${a.kebutuhan.length} kebutuhan`);
        if (!terapkan || status === "SAMA ") continue;
        const data = { nama: a.nama, jumlahContoh: a.jumlahContoh, contohDenganNet: Array.isArray(a.contohDenganNet) ? a.contohDenganNet.length : a.contohDenganNet, isi: a as unknown as Prisma.InputJsonValue, sidik, diimporPada: new Date() };
        await tx.acuanEvent.upsert({ where: { jenis: a.jenis }, create: { jenis: a.jenis, ...data }, update: data });
      }
    }
    if (berkas) {
      const daftar = JSON.parse(readFileSync(berkas, "utf8")) as BarangMentah[];
      if (!Array.isArray(daftar)) throw new Error("Berkas barang harus berisi larik");
      const tanda = new Set(dicek!.split(",").map((s) => s.trim()).filter(Boolean));
      const slug = (k: string) => k.split("|")[0];
      const slugAda = new Set(daftar.map((b) => slug(b.kunciSumber)));
      for (const t of tanda) if (!slugAda.has(t)) console.log(`  CATAT  tidak ada barang dengan slug ${t}`);
      const pemasok = new Map((await tx.aliasPemasok.findMany({ select: { kunci: true, pemasokId: true } })).map((a) => [a.kunci, a.pemasokId]));
      for (const p of await tx.pemasok.findMany({ select: { id: true, nama: true } })) pemasok.set(kunciNamaPemasok(p.nama), p.id);
      const kode = new Map((await tx.proyek.findMany({ select: { id: true, kode: true } })).map((p) => [p.kode, p.id]));
      // kunciSumber baris anggaran hasil impor berawalan "<penanda>:", jadi yang dibandingkan bagian sesudah titik dua pertama
      const baris = new Map((await tx.barisAnggaranProyek.findMany({ where: { kunciSumber: { contains: "|" } }, select: { id: true, proyekId: true, kunciSumber: true } })).map((b) => [b.kunciSumber!.replace(/^[^:|]*:/, ""), b]));
      const hilang = new Set<string>();
      let tulis = 0, tertaut = 0, ditandai = 0;
      const dikenal: (BarangMentah & { pemasokId: string; bersama: boolean })[] = [];
      for (const b of daftar) {
        const pemasokId = pemasok.get(kunciNamaPemasok(b.vendor));
        if (pemasokId) dikenal.push({ ...b, pemasokId, bersama: b.bersamaVendorLain }); else hilang.add(b.vendor);
      }
      const kembar = dikenal.length;
      const siap = gabungBarisKembar(dikenal);
      for (const b of siap) {
        const pemasokId = b.pemasokId;
        const anggaran = baris.get(b.kunciSumber);
        const perluDicek = tanda.has(slug(b.kunciSumber));
        tulis++; if (anggaran) tertaut++; if (perluDicek) ditandai++;
        if (!terapkan) continue;
        const data = {
          nama: b.barang, kategori: b.kategori, satuan: b.satuan, jumlah: b.jumlah, netSatuan: b.netSatuan, net: b.net, namaAcara: b.proyek, tertulisDiRab: b.tertulisDiRab,
          proyekId: anggaran?.proyekId ?? (b.kodeProyek ? (kode.get(b.kodeProyek) ?? null) : null), barisAnggaranId: anggaran?.id ?? null, bersama: b.bersama, perluDicek,
        };
        await tx.barangPemasok.upsert({ where: { pemasokId_kunciSumber: { pemasokId, kunciSumber: b.kunciSumber } }, create: { pemasokId, kunciSumber: b.kunciSumber, ...data }, update: data });
      }
      console.log(`  Barang: ${tulis} dari ${daftar.length} baris, ${tertaut} tertaut ke baris anggaran, ${ditandai} perlu dicek${kembar > siap.length ? `, ${kembar - siap.length} baris kembar digabung` : ""}`);
      if (hilang.size) console.log(`  LEWAT  ${hilang.size} nama tidak ada di Pemasok: ${[...hilang].sort().join(", ")}`);
    }
  }, { timeout: 120_000 });
  console.log(terapkan ? "Selesai ditulis." : "Belum ada yang ditulis. Tambahkan --terapkan untuk menulis.");
}

main().catch((e) => { console.error(`GAGAL: ${(e as Error).message}`); process.exitCode = 1; }).finally(() => db.$disconnect());
