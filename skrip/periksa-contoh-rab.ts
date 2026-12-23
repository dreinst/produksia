import "dotenv/config";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { db } from "../src/lib/db";
import type { IsiContohRab } from "../src/lib/tabelRab";

/*
 * Mencocokkan RAB contoh yang sudah tersimpan di basis data dengan berkas anggaran sumbernya (di luar repo, harga asli).
 * Hanya membaca. Jumlah dihitung ulang dari barang di basis data, tidak memakai total yang tercatat.
 *
 *   npx tsx skrip/periksa-contoh-rab.ts --data=<folder anggaran-*.json>
 */
async function utama() {
  const folder = process.argv.find((a) => a.startsWith("--data="))?.slice(7);
  if (!folder) throw new Error("Isi --data=<folder>");
  const anggaran = readdirSync(folder).filter((f) => /^anggaran-.*\.json$/.test(f)).sort().map((f) => {
    const o = JSON.parse(readFileSync(join(folder, f), "utf8")) as { totalNet: number; totalJual: number };
    return { f, net: Number(o.totalNet), jual: Number(o.totalJual), dipakai: false };
  });
  let cocok = 0;
  const contoh = await db.contohRab.findMany({ orderBy: { kunci: "asc" } });
  for (const c of contoh) {
    const barang = (c.isi as unknown as IsiContohRab).bagian.flatMap((b) => b.barang);
    const jumlah = (kolom: "netSatuan" | "jualLama") => barang.reduce((t, b) => t + (b[kolom] ?? 0) * b.qty * b.freq, 0);
    const net = jumlah("netSatuan"), jual = jumlah("jualLama");
    const a = anggaran.find((x) => !x.dipakai && Math.abs(x.net - net) < 1 && Math.abs(x.jual - jual) < 1);
    if (a) { a.dipakai = true; cocok++; }
    console.log(`${c.kunci}: ${barang.length} barang, NET ${net.toLocaleString("id-ID")}, jual ${jual.toLocaleString("id-ID")}${a ? `, sama dengan ${a.f}` : ", tidak ada berkas anggaran berjumlah sama"}`);
  }
  console.log(`${cocok} dari ${contoh.length} contoh sama persis dengan berkas anggaran. Berkas tanpa pasangan: ${anggaran.filter((a) => !a.dipakai).map((a) => `${a.f} (NET ${a.net.toLocaleString("id-ID")}, jual ${a.jual.toLocaleString("id-ID")})`).join("; ") || "tidak ada"}`);
}
utama().finally(() => db.$disconnect());
