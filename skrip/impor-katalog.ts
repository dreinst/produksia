import "dotenv/config";
import { readFileSync } from "node:fs";
import { db } from "../src/lib/db";
import { bacaKatalogJson, imporKatalog, periksaTotal, rencanaKatalog } from "../src/lib/imporKatalog";

/*
 * Impor katalog harga dari berkas JSON hasil ekstrak proposal.
 *   npx tsx skrip/impor-katalog.ts [berkas.json] [--periksa | --terapkan]
 * Bawaan berkas: skrip/data/katalog-pertukin-089.json (proposal 089/DPRO/P7/XII/2026).
 *   --periksa   hanya mencocokkan total dengan PDF dan menampilkan rencana, tanpa membuka basis data.
 *   (bawaan)    uji kering: impor dijalankan penuh di satu transaksi lalu DIBATALKAN, jadi hitungan dan galatnya
 *               sama dengan impor sungguhan tetapi tidak ada yang tersimpan (tinjauan akhir no. 9).
 *   --terapkan  menulis kategori dan item ke perusahaan di berkas (idempoten: aman dijalankan ulang; item hasil impor
 *               versi pertama dikurasi sekali, sesudahnya tidak diubah lagi).
 * Basis data dari DATABASE_URL.
 */

const rp = (x: number) => `Rp ${x.toLocaleString("id-ID")}`;

async function main() {
  const argumen = process.argv.slice(2);
  const hanyaPeriksa = argumen.includes("--periksa");
  const terapkan = argumen.includes("--terapkan");
  if (hanyaPeriksa && terapkan) throw new Error("Pilih salah satu: --periksa atau --terapkan");
  const berkas = argumen.find((a) => !a.startsWith("--")) ?? "skrip/data/katalog-pertukin-089.json";
  const data = bacaKatalogJson(readFileSync(berkas, "utf8"));
  const cek = periksaTotal(data);
  const rencana = rencanaKatalog(data);

  console.log(`Sumber ${data.sumber} (${berkas})`);
  console.log("\nTotal per kategori (hitung dari baris JSON dibanding angka PDF):");
  for (const k of cek.kategori)
    console.log(
      `  ${k.kode} ${k.nama}: PDF ${rp(k.totalPdf)}, hitung ${rp(k.hitung)}, ${k.selisih === 0 ? "cocok" : `selisih ${rp(k.selisih)}${k.dijelaskan ? ` (dijelaskan: ${k.dijelaskan})` : ""}`}`,
    );
  console.log(`  Grand total PDF ${rp(cek.grandTotalPdf)}; jumlah total kategori PDF ${rp(cek.jumlahTotalKategoriPdf)}; hitung ${rp(cek.grandTotalHitung)}`);
  if (cek.subkategori.length) {
    console.log("\nSubtotal subkategori yang tertulis di PDF:");
    for (const s of cek.subkategori) console.log(`  ${s.kategori} › ${s.nama}: PDF ${rp(s.subtotalPdf)}, hitung ${rp(s.hitung)}, ${s.selisih === 0 ? "cocok" : `selisih ${rp(s.selisih)}`}`);
  }
  console.log(`\nBaris dengan qty x harga berbeda dari jumlah PDF: ${cek.baris.length}`);
  for (const b of cek.baris) console.log(`  ${b.no} ${b.nama}: hitung ${rp(b.hitung)}, PDF ${rp(b.jumlahPdf)}`);
  console.log("\nPaket di proposal (harga paket dibanding jumlah komponen):");
  for (const p of cek.paket) console.log(`  ${p.no} ${p.nama}: harga ${rp(p.harga)}, komponen ${rp(p.jumlahKomponen)}, ${p.selisih === 0 ? "cocok" : `selisih ${rp(p.selisih)}`}`);

  const aktif = rencana.item.filter((i) => !i.titipan);
  console.log(`\nKatalog: ${aktif.length} item dari ${aktif.reduce((n, i) => n + i.asal.length, 0)} baris proposal; titipan klien ${rencana.item.length - aktif.length} baris`);
  for (const k of rencana.kategori) {
    console.log(`  ${k.nama}: ${aktif.filter((i) => i.tempat[0] === k.nama && !i.tempat[1]).length} item langsung`);
    for (const s of k.sub) console.log(`    › ${s}: ${aktif.filter((i) => i.tempat[0] === k.nama && i.tempat[1] === s).length} item`);
  }
  for (const p of aktif.filter((i) => i.komponen.length))
    console.log(`  Paket ${p.nama}: ${rp(p.harga)} dari ${p.komponen.length} komponen${p.hargaPdf !== undefined ? `, PDF ${rp(p.hargaPdf)} ${p.hargaPdf === p.harga ? "cocok" : "TIDAK cocok"}` : ""}`);
  console.log(`\nNama digenerikkan (${rencana.digenerikkan.length}):`);
  for (const g of rencana.digenerikkan) console.log(`  ${g.kode}: ${g.dari.join(" + ")} → ${g.ke}`);
  console.log(`\nTitipan klien (nonaktif, kategori ${rencana.kategoriTitipan}):`);
  for (const t of rencana.item.filter((i) => i.titipan)) console.log(`  ${t.asal[0]} ${t.nama}`);
  const belum = aktif.filter((i) => i.hargaBelumDitetapkan);
  console.log(`Harga belum ditetapkan: ${belum.map((i) => i.nama).join("; ") || "-"}`);
  if (hanyaPeriksa) return;

  // uji kering: galat penanda di akhir transaksi membatalkan semua penulisan
  const BATAL = Symbol("uji-kering");
  let hasil: Awaited<ReturnType<typeof imporKatalog>> | undefined;
  try {
    await db.$transaction(
      async (tx) => {
        hasil = await imporKatalog(tx, data, { id: "skrip-uji", nama: "Skrip impor katalog" });
        if (!terapkan) throw BATAL;
      },
      { timeout: 60_000 },
    );
  } catch (e) {
    if (e !== BATAL) throw e;
  }
  if (!hasil) throw new Error("Impor tidak menghasilkan ringkasan");
  console.log(terapkan ? "\nDITERAPKAN (tersimpan)." : "\nUJI KERING: tidak ada yang tersimpan. Jalankan ulang dengan --terapkan untuk menulis.");
  console.log(
    `Impor ke perusahaan ${data.perusahaan}: kategori baru ${hasil.kategoriBaru}, item baru ${hasil.itemBaru}, dikurasi dari impor lama ${hasil.itemDikurasi}, digabung ${hasil.itemDigabung}, sudah ada ${hasil.itemSudahAda}, komponen paket baru ${hasil.komponenBaru}, kategori lama dihapus ${hasil.kategoriLamaDihapus}`,
  );
  for (const k of hasil.perKategori) console.log(`  ${k.kategori}: ${k.item} item`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
