import "dotenv/config";
import { readFileSync } from "node:fs";
import { db } from "../src/lib/db";
import { bacaKatalogJson, imporKatalog, periksaTotal, rencanaKatalog } from "../src/lib/imporKatalog";

/*
 * Impor katalog harga dari berkas JSON hasil ekstrak proposal.
 *   npx tsx skrip/impor-katalog.ts [berkas.json] [--periksa]
 * Bawaan berkas: skrip/data/katalog-pertukin-089.json (proposal 089/DPRO/P7/XII/2026). --periksa hanya mencocokkan
 * total dengan PDF dan menampilkan rencana tanpa menulis. Tanpa --periksa, kategori dan item ditulis ke perusahaan di
 * berkas (idempoten: aman dijalankan ulang, item yang sudah ada tidak diubah). Basis data dari DATABASE_URL.
 */

const rp = (x: number) => `Rp ${x.toLocaleString("id-ID")}`;

async function main() {
  const argumen = process.argv.slice(2);
  const hanyaPeriksa = argumen.includes("--periksa");
  const berkas = argumen.find((a) => !a.startsWith("--")) ?? "skrip/data/katalog-pertukin-089.json";
  const data = bacaKatalogJson(readFileSync(berkas, "utf8"));
  const cek = periksaTotal(data);
  const rencana = rencanaKatalog(data);

  console.log(`Sumber ${data.sumber} (${berkas})`);
  console.log("\nTotal per kategori (hitung dari baris JSON dibanding angka PDF):");
  for (const k of cek.kategori) console.log(`  ${k.kode} ${k.nama}: PDF ${rp(k.totalPdf)}, hitung ${rp(k.hitung)}, ${k.selisih === 0 ? "cocok" : `selisih ${rp(k.selisih)}`}`);
  console.log(`  Grand total PDF ${rp(cek.grandTotalPdf)}; jumlah total kategori PDF ${rp(cek.jumlahTotalKategoriPdf)}; hitung ${rp(cek.grandTotalHitung)}`);
  if (cek.subkategori.length) {
    console.log("\nSubtotal subkategori yang tertulis di PDF:");
    for (const s of cek.subkategori) console.log(`  ${s.kategori} › ${s.nama}: PDF ${rp(s.subtotalPdf)}, hitung ${rp(s.hitung)}, ${s.selisih === 0 ? "cocok" : `selisih ${rp(s.selisih)}`}`);
  }
  console.log(`\nBaris dengan qty x harga berbeda dari jumlah PDF: ${cek.baris.length}`);
  for (const b of cek.baris) console.log(`  ${b.no} ${b.nama}: hitung ${rp(b.hitung)}, PDF ${rp(b.jumlahPdf)}`);
  console.log("\nPaket (harga paket dibanding jumlah komponen):");
  for (const p of cek.paket) console.log(`  ${p.no} ${p.nama}: harga ${rp(p.harga)}, komponen ${rp(p.jumlahKomponen)}, ${p.selisih === 0 ? "cocok" : `selisih ${rp(p.selisih)}`}`);
  console.log(`\nRencana: ${rencana.item.length} item katalog dari ${rencana.item.reduce((n, i) => n + i.kemunculan.length, 0)} baris; duplikat ${rencana.duplikat.length}`);
  for (const d of rencana.duplikat) {
    console.log(`  ${d.nama}: ${d.kemunculan.map((k) => `${k.no} (${k.tempat})`).join(", ")} → dicatat sekali di ${d.tempatKatalog}${d.deskripsiBerbeda ? "; deskripsi berbeda, deskripsi katalog dikosongkan" : ""}`);
  }
  const belum = rencana.item.filter((i) => i.hargaBelumDitetapkan);
  console.log(`Harga belum ditetapkan: ${belum.map((i) => i.nama).join("; ") || "-"}`);
  if (hanyaPeriksa) return;

  const hasil = await db.$transaction((tx) => imporKatalog(tx, data, { id: "skrip-uji", nama: "Skrip impor katalog" }), { timeout: 60_000 });
  console.log(`\nImpor ke perusahaan ${data.perusahaan}: kategori baru ${hasil.kategoriBaru}, item baru ${hasil.itemBaru}, sudah ada ${hasil.itemSudahAda}, komponen paket baru ${hasil.komponenBaru}`);
  for (const k of hasil.perKategori) console.log(`  ${k.kategori}: ${k.item} item`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
