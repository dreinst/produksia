import "dotenv/config";
// Skrip ini memanggil aksi server di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { readFileSync } from "node:fs";
import { db } from "../src/lib/db";
import { bacaNomorTelepon } from "../src/lib/identitasPengguna";
import { buatPengguna, ubahPengguna } from "../src/lib/aksi/pengguna";
import { jalankan, pastikan } from "./bantuan";

/*
 * Nomor WhatsApp disimpan sebagai 62... tanpa plus. Skrip ini memeriksa: normalisasi lima bentuk masukan (fungsi murni dan
 * lewat aksi Pengaturan > Pengguna), penolakan nomor tak valid, dan migrasi data 20261210090000 (hanya baris berawalan +62
 * yang berubah, aman diulang). Pengguna uji berawalan "ujinwa-" dan dibersihkan di awal dan akhir.
 */

const PREFIKS = "ujinwa-";
const TARGET = "6281234567890";
const MASUKAN_VALID = ["+6281234567890", "6281234567890", "081234567890", "+62 812-3456-7890", "  (0812) 3456 7890 "];
const MASUKAN_SALAH = ["12345", "+6201234567890", "0", "+6281234", "81234567890", "62812345678901234567", "+62abc81234567", "+1 415 555 0100"];

function galatDari(fn: () => unknown): string | null {
  try {
    fn();
    return null;
  } catch (err) {
    return (err as { message?: string })?.message ?? String(err);
  }
}

function formulirPengguna(namaPengguna: string, nomorTelepon: string): FormData {
  const fd = new FormData();
  fd.set("nama", "Uji Nomor WA");
  fd.set("namaPengguna", namaPengguna);
  fd.set("email", "");
  fd.set("nomorTelepon", nomorTelepon);
  fd.set("kataSandi", "rahasia123Uji");
  fd.set("peran", "ADMIN");
  fd.set("aktif", "on");
  return fd;
}

async function bersihkan() {
  await db.pengguna.deleteMany({ where: { namaPengguna: { startsWith: PREFIKS } } });
}

async function main() {
  await bersihkan();
  try {
    console.log("=== 1. Fungsi bacaNomorTelepon ===");
    for (const m of MASUKAN_VALID) pastikan(bacaNomorTelepon(m, true) === TARGET, `"${m}" menjadi ${TARGET}`);
    for (const m of MASUKAN_SALAH) {
      const galat = galatDari(() => bacaNomorTelepon(m, true));
      pastikan(galat !== null && galat.includes("Format nomor WhatsApp tidak valid"), `"${m}" ditolak: "${galat}"`);
      pastikan(!galat.includes("+62"), `pesan galat untuk "${m}" tanpa contoh berplus`);
    }
    pastikan(bacaNomorTelepon("   ", false) === null, "kosong dan tidak wajib menjadi null");
    const galatWajib = galatDari(() => bacaNomorTelepon("", true));
    pastikan(galatWajib !== null && galatWajib.includes("wajib") && !galatWajib.includes("+62"), `kosong dan wajib ditolak: "${galatWajib}"`);

    console.log("=== 2. Tersimpan lewat aksi buat dan ubah pengguna ===");
    for (const [i, m] of MASUKAN_VALID.entries()) {
      const namaPengguna = `${PREFIKS}b${i}`;
      await jalankan(`buat pengguna dengan nomor "${m}"`, () => buatPengguna(formulirPengguna(namaPengguna, m)));
      const p = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna }, select: { id: true, nomorTelepon: true } });
      pastikan(p.nomorTelepon === TARGET, `tersimpan ${p.nomorTelepon} untuk masukan "${m}"`);
    }
    const sasaran = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: `${PREFIKS}b0` }, select: { id: true } });
    await jalankan("ubah nomor ke 0857-0487-4029", () => ubahPengguna(sasaran.id, formulirPengguna(`${PREFIKS}b0`, "0857-0487-4029")));
    pastikan((await db.pengguna.findUniqueOrThrow({ where: { id: sasaran.id } })).nomorTelepon === "6285704874029", "ubah nomor tersimpan 6285704874029");
    for (const m of MASUKAN_SALAH.slice(0, 3)) {
      const galat = await ubahPengguna(sasaran.id, formulirPengguna(`${PREFIKS}b0`, m)).then(() => null, (e: unknown) => (e as { message?: string })?.message ?? String(e));
      pastikan(galat !== null && galat.includes("Format nomor WhatsApp tidak valid"), `ubah dengan "${m}" ditolak`);
    }
    pastikan((await db.pengguna.findUniqueOrThrow({ where: { id: sasaran.id } })).nomorTelepon === "6285704874029", "nomor tidak berubah sesudah penolakan");

    console.log("=== 3. Migrasi data +62 ke 62 ===");
    const sql = readFileSync("prisma/migrations/20261210090000_nomor_whatsapp_tanpa_plus/migration.sql", "utf8");
    const pernyataan = sql.split("\n").filter((b) => !b.startsWith("--")).join("\n").split(";").map((s) => s.trim()).filter(Boolean);
    pastikan(pernyataan.length === 3, "migrasi berisi tiga UPDATE");
    await db.pengguna.update({ where: { id: sasaran.id }, data: { nomorTelepon: "+6281585713990" } });
    const lain = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: `${PREFIKS}b1` }, select: { nomorTelepon: true } });
    for (let ulang = 1; ulang <= 2; ulang++) {
      for (const p of pernyataan) await db.$executeRawUnsafe(p);
      const a = await db.pengguna.findUniqueOrThrow({ where: { id: sasaran.id }, select: { nomorTelepon: true } });
      const b = await db.pengguna.findUniqueOrThrow({ where: { namaPengguna: `${PREFIKS}b1` }, select: { nomorTelepon: true } });
      pastikan(a.nomorTelepon === "6281585713990", `jalan ke-${ulang}: +6281585713990 menjadi 6281585713990`);
      pastikan(b.nomorTelepon === lain.nomorTelepon, `jalan ke-${ulang}: nomor yang sudah 62... tidak berubah`);
    }
    pastikan((await db.pengguna.count({ where: { nomorTelepon: { startsWith: "+" } } })) === 0, "tidak ada nomor Pengguna berawalan + tersisa");
    pastikan((await db.peminjamanBarang.count({ where: { OR: [{ nomorTelepon: { startsWith: "+" } }, { nomorTeleponKembali: { startsWith: "+" } }] } })) === 0, "tidak ada nomor Peminjaman berawalan + tersisa");
  } finally {
    await bersihkan();
    await db.$disconnect();
  }
  console.log("Semua uji nomor telepon lolos");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
