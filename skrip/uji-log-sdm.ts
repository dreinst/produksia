import "dotenv/config";
// Skrip ini memanggil halaman dan pustaka di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { db } from "../src/lib/db";
import { hitungHak, type PenggunaSesi } from "../src/lib/hakAkses";
import { JENIS_LOG_SDM, syaratLogTerlihat } from "../src/lib/log";
import { BERKAS } from "../src/lib/persetujuan";
import { muatRingkasanSistem } from "../src/komponen/beranda/PanelSistem";
import HalamanLogAktivitas from "../src/app/(aplikasi)/pengaturan/log-aktivitas/page";
import type { PeranPengguna } from "../src/prisma-klien/client";
import { pastikan } from "./bantuan";

/*
 * Kebocoran nilai gaji lewat Log Aktivitas (temuan penyusunan panduan Admin). Catatan SDM lama ditulis tanpa modul,
 * sehingga terlihat bagi semua pemegang log-aktivitas.lihat, termasuk Admin yang tidak punya hak SDM. Uji ini:
 *  1. catatan tanpa modul berjenis SDM (JENIS_LOG_SDM) tidak terlihat Admin di syaratLogTerlihat, halaman Log
 *     Aktivitas (daftar dan pencarian), dan panel Sistem beranda; Pemilik tetap melihatnya;
 *  2. catatan bermodul sdm juga tertutup bagi Admin;
 *  3. tidak ada lagi catatan SDM tanpa modul di basis data selain baris uji (migrasi 20261208090000_log_sdm terpasang);
 *  4. tiap pencatat log langsung (logAktivitas.create) yang menulis jenis SDM juga menulis modul "sdm", dan dokumen
 *     persetujuan SDM (Penggajian, Setoran PPh 21) memakai modulLog "sdm".
 * Baris uji bernomor berawalan UJLSDM- dan dihapus di awal dan akhir.
 */

const AWALAN = "UJLSDM-";

const bersihkan = () => db.logAktivitas.deleteMany({ where: { nomor: { startsWith: AWALAN } } });

function penggunaSintetis(peran: PeranPengguna): PenggunaSesi {
  return { id: "skrip-uji", nama: "Skrip Uji", namaPengguna: "skrip-uji", email: null, nomorTelepon: null, peran, hak: hitungHak(peran) };
}

function teksDangkal(node: ReactNode): string {
  const keluar: string[] = [];
  const jalan = (n: ReactNode) => {
    if (n === null || n === undefined || typeof n === "boolean") return;
    if (typeof n === "string" || typeof n === "number") return void keluar.push(String(n));
    if (Array.isArray(n)) return n.forEach(jalan);
    if (!isValidElement(n)) return;
    const props = (n as ReactElement<Record<string, unknown>>).props;
    for (const v of Object.values(props)) if (typeof v === "string" || typeof v === "number" || Array.isArray(v) || isValidElement(v)) jalan(v as ReactNode);
  };
  jalan(node);
  return keluar.join(" ");
}

async function halamanSebagai(peran: PeranPengguna, param: Record<string, string>): Promise<string> {
  const lama = { peran: process.env.UJI_PERAN, perusahaan: process.env.UJI_PERUSAHAAN };
  process.env.UJI_PERAN = peran;
  process.env.UJI_PERUSAHAAN = "semua";
  try {
    return teksDangkal((await HalamanLogAktivitas({ searchParams: Promise.resolve(param) })) as ReactNode);
  } finally {
    if (lama.peran === undefined) delete process.env.UJI_PERAN;
    else process.env.UJI_PERAN = lama.peran;
    if (lama.perusahaan === undefined) delete process.env.UJI_PERUSAHAAN;
    else process.env.UJI_PERUSAHAAN = lama.perusahaan;
  }
}

/** Semua berkas .ts/.tsx di bawah folder (tanpa klien Prisma hasil generate). */
function berkasSumber(folder: string): string[] {
  return readdirSync(folder).flatMap((nama) => {
    const jalur = join(folder, nama);
    if (statSync(jalur).isDirectory()) return nama === "prisma-klien" ? [] : berkasSumber(jalur);
    return /\.(ts|tsx)$/.test(nama) ? [jalur] : [];
  });
}

/** Isi argumen panggilan logAktivitas.create( ... ) sampai kurung penutupnya. */
function panggilanCreate(teks: string): string[] {
  const hasil: string[] = [];
  let i = teks.indexOf("logAktivitas.create(");
  while (i >= 0) {
    let kedalaman = 0;
    let j = i + "logAktivitas.create".length;
    for (; j < teks.length; j++) {
      if (teks[j] === "(") kedalaman++;
      else if (teks[j] === ")" && --kedalaman === 0) break;
    }
    hasil.push(teks.slice(i, j + 1));
    i = teks.indexOf("logAktivitas.create(", j);
  }
  return hasil;
}

async function main() {
  await bersihkan();
  const admin = penggunaSintetis("ADMIN");
  const pemilik = penggunaSintetis("PEMILIK");
  pastikan(!admin.hak.includes("sdm.lihat") && admin.hak.includes("log-aktivitas.lihat"), "Admin memegang log-aktivitas.lihat tanpa sdm.lihat (prasyarat kebocoran)");

  console.log("=== 1. Catatan SDM tanpa modul (bentuk lama) ===");
  const waktu = new Date();
  await db.logAktivitas.createMany({
    data: [
      ...JENIS_LOG_SDM.map((jenis, i) => ({ penggunaNama: "Uji", aksi: "BUAT", jenis, nomor: `${AWALAN}LAMA-${i}`, keterangan: `Gaji pokok 9.700.000 ${AWALAN}rahasia`, waktu })),
      { penggunaNama: "Uji", aksi: "SETUJUI", jenis: "Penggajian", nomor: `${AWALAN}BARU`, keterangan: `Disetujui ${AWALAN}rahasia`, modul: "sdm", waktu },
      { penggunaNama: "Uji", aksi: "HAPUS", jenis: "Faktur Penjualan", nomor: `${AWALAN}UMUM`, keterangan: `Faktur umum ${AWALAN}terbuka`, waktu },
    ],
  });
  const hitung = (p: PenggunaSesi) => db.logAktivitas.count({ where: { AND: [syaratLogTerlihat(p, null), { nomor: { startsWith: AWALAN } }] } });
  const nAdmin = await hitung(admin);
  const nPemilik = await hitung(pemilik);
  pastikan(nAdmin === 1, `Admin hanya melihat catatan umum, tanpa ${JENIS_LOG_SDM.length + 1} catatan SDM (${nAdmin})`);
  pastikan(nPemilik === JENIS_LOG_SDM.length + 2, `Pemilik melihat semua catatan uji (${nPemilik})`);

  console.log("=== 2. Halaman Log Aktivitas dan panel Sistem ===");
  const teksAdmin = await halamanSebagai("ADMIN", { q: AWALAN });
  pastikan(teksAdmin.includes(`${AWALAN}UMUM`) && !teksAdmin.includes("rahasia"), "halaman Log Aktivitas Admin (pencarian) tidak memuat keterangan gaji");
  const teksAdminUmum = await halamanSebagai("ADMIN", { q: AWALAN, modul: "umum" });
  pastikan(!teksAdminUmum.includes("rahasia"), "saringan modul Akuntansi & umum juga tidak membuka catatan gaji bagi Admin");
  const teksAdminSdm = await halamanSebagai("ADMIN", { q: AWALAN, modul: "sdm" });
  pastikan(!teksAdminSdm.includes("rahasia"), "modul sdm dari URL diabaikan bagi Admin");
  const teksPemilik = await halamanSebagai("PEMILIK", { q: AWALAN });
  pastikan(teksPemilik.includes("rahasia"), "halaman Log Aktivitas Pemilik tetap memuat catatan SDM");
  const panelAdmin = await muatRingkasanSistem(null, new Date(), admin);
  const panelTanpaPenglihat = await muatRingkasanSistem(null, new Date(), null);
  pastikan(![...panelAdmin.terbaru, ...panelTanpaPenglihat.terbaru].some((l) => l.nomor.startsWith(`${AWALAN}LAMA`) || l.nomor === `${AWALAN}BARU`), "panel Sistem beranda tidak memuat catatan SDM bagi Admin maupun tanpa penglihat");

  console.log("=== 3. Data lama sudah dipindah migrasi ===");
  const sisa = await db.logAktivitas.count({ where: { modul: null, jenis: { in: [...JENIS_LOG_SDM] }, NOT: { nomor: { startsWith: AWALAN } } } });
  pastikan(sisa === 0, `tidak ada catatan SDM tanpa modul di luar baris uji (${sisa}); migrasi 20261208090000_log_sdm terpasang`);

  console.log("=== 4. Pencatat menulis modul sdm ===");
  pastikan(BERKAS.penggajian.modulLog === "sdm" && BERKAS.setoranPph21.modulLog === "sdm", "log persetujuan Penggajian dan Setoran PPh 21 bermodul sdm");
  const pola = new RegExp(`jenis: "(${JENIS_LOG_SDM.join("|")})"`);
  const pelanggar: string[] = [];
  for (const berkas of berkasSumber(join(process.cwd(), "src"))) {
    for (const p of panggilanCreate(readFileSync(berkas, "utf8"))) if (pola.test(p) && !/modul: "sdm"/.test(p)) pelanggar.push(berkas);
  }
  pastikan(pelanggar.length === 0, `setiap logAktivitas.create berjenis SDM menulis modul "sdm" (${pelanggar.join(", ") || "tidak ada pelanggar"})`);
  const hapus = readFileSync(join(process.cwd(), "src/lib/aksi/hapusDokumen.ts"), "utf8");
  pastikan(/JENIS_LOG_SDM_HAPUS[^\n]*"penggajian", "setoranPph21"/.test(hapus), "log hapus Penggajian dan Setoran PPh 21 bermodul sdm");

  await bersihkan();
  console.log("Uji log SDM selesai.");
}

main()
  .catch(async (e) => {
    console.error(e);
    await bersihkan().catch(() => {});
    process.exit(1);
  })
  .finally(() => db.$disconnect());
