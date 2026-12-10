import "dotenv/config";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { db } from "../src/lib/db";
import { susunRencanaImpor, terapkanRencanaImpor, type PetaKategori } from "../src/lib/imporKatalogBiaya";
import { format } from "../src/lib/uang";
import { KATEGORI_BAWAAN, terapkanKategoriAnggaranBawaan } from "../src/lib/kategoriAnggaran";

/*
 * Impor Katalog Biaya dari berkas usulan ekstraksi kwitansi dan proposal (kontrak: KONTRAK-KATALOG.md).
 *
 *   npx tsx skrip/impor-katalog-biaya.ts [--berkas=PATH] [--peta-kategori=PATH] [--buat-kategori] [--terapkan]
 *
 * Bawaan hanya menampilkan rencana tanpa menulis apa pun. --terapkan menulis dalam satu transaksi. Dijalankan dua kali
 * tidak menggandakan: item yang sudah ada (nama sama tanpa beda huruf besar) tidak diubah, hanya kategori yang belum
 * tertaut ditambahkan; beda harga dilaporkan untuk diajukan lewat halaman Katalog Biaya. Item perluDicek masuk berstatus
 * menunggu verifikasi, item berharga 0 ditandai perlu dicek dan Pemilik diberi notifikasi.
 *
 * Kategori usulan yang tidak cocok dengan kategori yang ada dipetakan lewat skrip/peta-kategori-katalog.json, atau
 * berkas lain lewat --peta-kategori (bentuk {"peta": {"nama usulan": "nama kategori"}} atau objeknya langsung). Yang
 * tetap tidak cocok dilaporkan sebagai "belum terpetakan" dan dilewati; kategori baru (urutan 1000) hanya dibuat dengan
 * --buat-kategori, dipakai sesudah user menyetujui daftar itu.
 */

const BERKAS_BAWAAN = "/Users/mcdonny/ndru/produksia-katalog/katalog-usulan.json";
const PETA_BAWAAN = join(__dirname, "peta-kategori-katalog.json");

/** Membaca berkas peta: {"peta": {...}} atau objek nama usulan ke nama kategori langsung. */
function bacaPeta(berkas: string): PetaKategori {
  const isi: unknown = JSON.parse(readFileSync(berkas, "utf8"));
  const peta = isi && typeof isi === "object" && "peta" in isi ? (isi as { peta: unknown }).peta : isi;
  if (!peta || typeof peta !== "object" || Array.isArray(peta)) throw new Error(`Berkas peta ${berkas} harus berisi objek nama usulan ke nama kategori`);
  return peta as PetaKategori;
}

async function main() {
  const arg = process.argv.slice(2);
  const terapkan = arg.includes("--terapkan");
  const buatKategori = arg.includes("--buat-kategori");
  const berkas = arg.find((a) => a.startsWith("--berkas="))?.slice("--berkas=".length) || BERKAS_BAWAAN;
  const berkasPeta = arg.find((a) => a.startsWith("--peta-kategori="))?.slice("--peta-kategori=".length) || PETA_BAWAAN;
  const tidakDikenal = arg.filter((a) => !["--terapkan", "--buat-kategori"].includes(a) && !a.startsWith("--berkas=") && !a.startsWith("--peta-kategori="));
  if (tidakDikenal.length) throw new Error(`Argumen tidak dikenal: ${tidakDikenal.join(" ")}`);

  const data: unknown = JSON.parse(readFileSync(berkas, "utf8"));
  // sama dengan aplikasi (pastikanAdaKategori): tabel kategori yang masih kosong diisi 9 kategori bawaan dulu
  const kategoriKosong = (await db.kategoriAnggaran.count()) === 0;
  if (kategoriKosong && terapkan) {
    const h = await terapkanKategoriAnggaranBawaan(db);
    console.log(`Tabel kategori kosong: ${h.kategoriDibuat} kategori bawaan disiapkan.`);
  } else if (kategoriKosong) console.log("Tabel kategori kosong: --terapkan akan menyiapkan 9 kategori bawaan dulu.");
  const petaKategori = bacaPeta(berkasPeta);
  const rencana = await susunRencanaImpor(db, data, { buatKategori, petaKategori, kategoriTambahan: kategoriKosong ? KATEGORI_BAWAAN.map((k) => k.nama) : [] });

  console.log(`Berkas: ${berkas}`);
  console.log(`Peta kategori: ${berkasPeta} (${Object.keys(petaKategori).length} entri)`);
  if (rencana.dipetakan.length) {
    console.log(`Kategori dipetakan: ${rencana.dipetakan.length}`);
    for (const d of rencana.dipetakan) console.log(`  > ${d.asal} -> ${d.ke} (${d.baris} baris)`);
  }
  if (rencana.belumTerpetakan.length) {
    console.log(`Kategori belum terpetakan: ${rencana.belumTerpetakan.length}${buatKategori ? " (dibuat baru karena --buat-kategori)" : " (dilewati)"}`);
    for (const b of rencana.belumTerpetakan) console.log(`  ? ${b.nama} (${b.baris} baris)`);
    if (!buatKategori) console.log("  Tambahkan ke peta kategori, atau jalankan dengan --buat-kategori sesudah user menyetujui kategori baru itu.");
  }
  console.log(`Item baru: ${rencana.baru.length} (${rencana.baru.filter((r) => r.perluDicek).length} menunggu verifikasi)`);
  for (const r of rencana.baru) {
    console.log(`  + ${r.nama} · ${r.satuan} · Rp ${format(r.harga)} · ${r.kategori.join(", ")}${r.perluDicek ? " · menunggu verifikasi" : ""}${r.harga.isZero() ? " · harga 0, perlu dicek" : ""}`);
  }
  const tautan = rencana.sudahAda.filter((r) => r.kategoriBaruTertaut.length > 0);
  console.log(`Sudah ada di katalog: ${rencana.sudahAda.length} (${tautan.length} mendapat kategori tambahan)`);
  for (const r of tautan) console.log(`  ~ ${r.nama}: tambah kategori ${r.kategoriBaruTertaut.join(", ")}`);
  for (const r of rencana.sudahAda.filter((x) => x.bedaHarga)) {
    console.log(`  ! ${r.nama}: harga katalog Rp ${format(r.bedaHarga!.sekarang)}, usulan Rp ${format(r.bedaHarga!.usulan)} (tidak diubah, ajukan lewat Katalog Biaya bila perlu)`);
  }
  if (rencana.kategoriDibuat.length) console.log(`Kategori baru (urutan 1000): ${rencana.kategoriDibuat.join(", ")}`);
  if (rencana.dilewati.length) {
    console.log(`Dilewati: ${rencana.dilewati.length}`);
    for (const d of rencana.dilewati) console.log(`  - baris ${d.baris} ${d.nama}: ${d.alasan}`);
  }
  for (const p of rencana.peringatan) console.log(`  peringatan: ${p}`);

  if (!terapkan) {
    console.log("\nBelum ada yang ditulis. Jalankan dengan --terapkan untuk menyimpan.");
    return;
  }
  const hasil = await db.$transaction((tx) => terapkanRencanaImpor(tx, rencana), { timeout: 120_000 });
  console.log(
    `\nDitulis: ${hasil.itemDibuat} item (${hasil.menunggu} menunggu verifikasi, ${hasil.hargaNol} berharga 0 perlu dicek), ${hasil.tautanDitambah} tautan kategori, ${hasil.kategoriDibuat} kategori baru.`,
  );
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
