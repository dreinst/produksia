import "dotenv/config";
// Skrip ini memanggil fungsi laporan di luar siklus HTTP; buka pintu uji (lihat penggunaSaatIni di src/lib/otentikasi.ts)
process.env.UJI_TANPA_SESI = "1";
import { writeFileSync } from "node:fs";
import { db } from "../src/lib/db";
import { penggunaSaatIni } from "../src/lib/otentikasi";
import { ringkasanProyek } from "../src/lib/proyek";
import { daftarKeuanganProyek, rincianRealisasi, ringkasanKeuanganProyek } from "../src/lib/keuanganProyek";
import { hitungLabaRugi, hitungLabaRugiBulanan, hitungNeraca, saldoAkunPeriode, type Periode } from "../src/lib/laporan";
import { labaRugiKas, labaRugiKasBulanan } from "../src/lib/basisKas";
import { dataLaporanKeuanganProyek } from "../src/lib/pdf/laporanKeuanganProyek";

/*
 * Potret angka semua laporan proyek dan neraca ke satu berkas JSON, untuk dibandingkan sebelum dan sesudah migrasi
 * dimensi proyek per baris jurnal (tahap 3). Hanya memanggil fungsi laporan yang tanda tangannya sama di kedua versi
 * kode, jadi skrip yang sama dijalankan di kode lama (membaca Jurnal.proyekId) dan kode baru (membaca
 * BarisJurnal.proyekId), lalu kedua berkas dibandingkan dengan diff.
 *
 * Pakai: npx tsx skrip/banding-laporan-proyek.ts <berkas-keluaran.json>
 * Hanya membaca basis data dari DATABASE_URL.
 */

const keluaran = process.argv[2];
if (!keluaran) {
  console.error("Pakai: npx tsx skrip/banding-laporan-proyek.ts <berkas-keluaran.json>");
  process.exit(1);
}

/** Desimal jadi teks dua angka, tanggal jadi ISO, kunci objek diurutkan, supaya diff stabil. */
function rapikan(x: unknown): unknown {
  if (x === null || x === undefined) return x ?? null;
  if (x instanceof Date) return x.toISOString();
  if (typeof x === "object" && x !== null && "toFixed" in x && typeof (x as { toFixed: unknown }).toFixed === "function" && "isZero" in x) {
    return (x as { toFixed: (n: number) => string }).toFixed(2);
  }
  if (x instanceof Map) return rapikan(Object.fromEntries([...x.entries()].map(([k, v]) => [String(k), v])));
  if (x instanceof Set) return [...x].map(rapikan);
  if (Array.isArray(x)) {
    const isi = x.map(rapikan);
    // daftar dokumen/jurnal diurutkan menurut nomor supaya perbedaan urutan kueri tidak terbaca sebagai perbedaan angka
    const bernomor = isi.every((e) => e && typeof e === "object" && !Array.isArray(e) && typeof (e as Record<string, unknown>).nomor === "string");
    return bernomor && isi.length > 1 ? [...isi].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) : isi;
  }
  if (typeof x === "object") {
    const o = x as Record<string, unknown>;
    return Object.fromEntries(Object.keys(o).sort().map((k) => [k, rapikan(o[k])]));
  }
  return x;
}

async function main() {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) throw new Error("Pengguna uji tidak tersedia");
  const semua: Periode = { dari: new Date("2000-01-01T00:00:00"), sampai: new Date("2100-12-31T23:59:59.999"), dariTeks: "2000-01-01", sampaiTeks: "2100-12-31" };
  const tahunJurnal = await db.$queryRaw<{ t: number }[]>`SELECT DISTINCT EXTRACT(YEAR FROM "tanggal")::int AS t FROM "Jurnal" ORDER BY 1`;
  const daftarTahun = tahunJurnal.map((r) => r.t);
  const proyek = await db.proyek.findMany({ orderBy: { kode: "asc" }, select: { id: true, kode: true } });
  const perusahaan = await db.perusahaan.findMany({ orderBy: { id: "asc" }, select: { id: true } });

  const perProyek: Record<string, unknown> = {};
  for (const p of proyek) {
    const opsi = { proyekId: p.id };
    perProyek[p.kode] = {
      lpj: await ringkasanProyek(db, p.id),
      keuangan: await ringkasanKeuanganProyek(db, p.id, { denganBagiHasil: true }),
      realisasi: await rincianRealisasi(db, p.id, { denganBagiHasil: true, batas: 100000 }),
      realisasiTanpaBagi: await rincianRealisasi(db, p.id, { denganBagiHasil: false, batas: 100000 }),
      pdf: await dataLaporanKeuanganProyek(db, p.id, pengguna),
      labaRugi: await hitungLabaRugi(db, semua, opsi),
      labaRugiBulanan: await Promise.all(daftarTahun.map((t) => hitungLabaRugiBulanan(db, t, opsi))),
      labaRugiKas: await labaRugiKas(db, semua, opsi),
      labaRugiKasBulanan: await Promise.all(daftarTahun.map((t) => labaRugiKasBulanan(db, t, opsi))),
      saldoAkun: (await saldoAkunPeriode(db, null, semua.sampai, false, opsi)).filter((a) => !a.debit.isZero() || !a.kredit.isZero()),
    };
  }
  const global = {
    daftarKeuanganProyek: await daftarKeuanganProyek(db, {}, null),
    daftarKeuanganPerPerusahaan: Object.fromEntries(await Promise.all(perusahaan.map(async (x) => [x.id, await daftarKeuanganProyek(db, {}, x.id)] as const))),
    neraca: await hitungNeraca(db, semua.sampai, semua.sampaiTeks),
    neracaPerPerusahaan: Object.fromEntries(await Promise.all(perusahaan.map(async (x) => [x.id, await hitungNeraca(db, semua.sampai, semua.sampaiTeks, { perusahaanId: x.id })] as const))),
    labaRugiSemua: await hitungLabaRugi(db, semua),
  };
  const hasil = rapikan({ jumlahProyek: proyek.length, tahun: daftarTahun, perProyek, global });
  writeFileSync(keluaran, JSON.stringify(hasil, null, 1));
  const berjurnal = await db.jurnal.count({ where: { proyekId: { not: null } } });
  console.log(`${keluaran}: ${proyek.length} proyek, ${berjurnal} jurnal bertanda proyek di kepala`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
