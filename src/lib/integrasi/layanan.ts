import { db } from "@/lib/db";
import { catatPerubahanRekening } from "@/lib/rekening";
import type { Prisma } from "@/prisma-klien/client";
import { D, jumlahkan } from "@/lib/uang";
import { rapikanRekening, rapikanTelepon } from "@/lib/karyawan";
import { sha256Hex } from "@/lib/integrasi/tanda";
import { galat, jawab, type Jawaban } from "@/lib/integrasi/masuk";

/*
 * Logika rute API internal v1 sisi Produksia. Satu kolom satu penulis: nama, HP, rekening, dan status aktif crew
 * milik dproabsent; proyek, komponen gaji, dan jurnal milik Produksia. Rute di src/app/api/integrasi/v1/.
 */

const PERUSAHAAN_UTAMA = "utama";
type Tx = Prisma.TransactionClient;

const teks = (v: unknown) => (typeof v === "string" ? v : null);
const objek = (v: unknown): Record<string, unknown> | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const bulatNonNegatif = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;

// ---------- GET /proyek ----------

export async function daftarProyek(url: URL): Promise<Jawaban> {
  const status = url.searchParams.get("status")?.trim() || null;
  const sejakTeks = url.searchParams.get("diubahSejak");
  let sejak: Date | null = null;
  if (sejakTeks) {
    sejak = new Date(sejakTeks);
    if (Number.isNaN(sejak.getTime())) return galat(400, "diubahSejak harus tanggal ISO 8601.");
  }
  const daftar = await db.proyek.findMany({
    where: { ...(status ? { status } : {}), ...(sejak ? { diubahPada: { gte: sejak } } : {}) },
    orderBy: [{ tanggalMulai: "desc" }, { kode: "asc" }],
    select: { id: true, kode: true, nama: true, namaKlien: true, tanggalMulai: true, tanggalSelesai: true, perusahaanId: true, status: true, pelanggan: { select: { nama: true } } },
  });
  return jawab(
    200,
    daftar.map((p) => ({
      id: p.id,
      kode: p.kode,
      nama: p.nama,
      namaKlien: p.namaKlien ?? p.pelanggan?.nama ?? null,
      tanggalMulai: p.tanggalMulai?.toISOString() ?? null,
      tanggalSelesai: p.tanggalSelesai?.toISOString() ?? null,
      perusahaanId: p.perusahaanId,
      status: p.status,
    })),
  );
}

// ---------- PUT /karyawan-absen/{absenUserId} ----------

/**
 * Upsert crew dari dproabsent. Kolom milik absen saja yang ditulis: nama, telepon, rekening, atas nama, status.
 * Nama bank hanya ditulis bila absen mengirimnya (absen menyimpan rekening sebagai teks bebas; nama bank sering
 * kosong dan boleh dilengkapi SDM di Produksia). Crew nonaktif tidak dihapus. Crew baru: kode CRW-<id>, jabatan Crew,
 * FREELANCE, akun beban 5-1200, perusahaan utama, gaji 0 (sama dengan skrip impor tahap 1).
 *
 * Rekening (temuan tinjau T2 no. 4): rekening kosong atau tidak terbaca TIDAK menimpa rekening yang ada (atas nama dan
 * bank juga tidak), dan setiap perubahan dicatat di LogRekeningKaryawan serta menandai perlu verifikasi SDM.
 */
export async function terapkanKaryawanAbsen(absenUserIdTeks: string, data: unknown, klien: Tx | typeof db = db): Promise<Jawaban> {
  if (!/^\d{1,9}$/.test(absenUserIdTeks)) return galat(400, "absenUserId harus bilangan bulat.");
  const absenUserId = Number(absenUserIdTeks);
  const b = objek(data);
  const bank = objek(b?.bank);
  const nama = teks(b?.nama)?.trim();
  if (!b || !nama || typeof b.aktif !== "boolean" || !bank || !("rekening" in bank) || (b.telepon != null && typeof b.telepon !== "string")) {
    return galat(400, "Badan karyawan tidak lengkap: nama, telepon, aktif, bank.rekening.");
  }
  if (nama.length > 120) return galat(400, "Nama terlalu panjang.");
  let telepon: string | null = null;
  try {
    telepon = rapikanTelepon(teks(b.telepon));
  } catch {
    telepon = null; // nomor yang tidak dikenali tidak ditulis, sama dengan impor tahap 1
  }
  let rekening: string | null = null;
  try {
    rekening = rapikanRekening(teks(bank.rekening));
  } catch {
    rekening = null;
  }
  const atasNama = teks(bank.atasNama)?.trim() || (rekening ? nama : null);
  const namaBank = teks(bank.nama)?.trim() || null;
  const bankBaru = rekening ? { bankRekening: rekening, bankAtasNama: atasNama, ...(namaBank ? { bankNama: namaBank } : {}) } : {};
  const milikAbsen = { nama, telepon, status: b.aktif ? "AKTIF" : "NONAKTIF", ...bankBaru };
  const ada = await klien.karyawan.findUnique({ where: { absenUserId }, select: { id: true, bankRekening: true, bankNama: true, bankAtasNama: true } });
  if (ada) {
    const tanda = await catatPerubahanRekening(klien, { karyawanId: ada.id, lama: ada, baru: bankBaru, sumber: "ABSEN", pengguna: null });
    await klien.karyawan.update({ where: { id: ada.id }, data: { ...milikAbsen, ...tanda } });
    return jawab(200, { absenUserId, dibuat: false, karyawanId: ada.id });
  }
  const akunCrew = await klien.akun.findUnique({ where: { kode: "5-1200" }, select: { id: true } });
  let kode = `CRW-${absenUserId}`;
  if (await klien.karyawan.findUnique({ where: { kode }, select: { id: true } })) kode = `CRW-${absenUserId}-${Date.now().toString(36)}`;
  const k = await klien.karyawan.create({
    data: { ...milikAbsen, kode, jabatan: "Crew", jenis: "FREELANCE", tanggalBergabung: new Date(), akunBebanId: akunCrew?.id ?? null, gajiPokok: 0, tunjangan: 0, perusahaanId: PERUSAHAAN_UTAMA, absenUserId },
    select: { id: true },
  });
  const tanda = await catatPerubahanRekening(klien, { karyawanId: k.id, lama: null, baru: bankBaru, sumber: "ABSEN", pengguna: null });
  if (tanda.rekeningPerluVerifikasi) await klien.karyawan.update({ where: { id: k.id }, data: tanda });
  return jawab(200, { absenUserId, dibuat: true, karyawanId: k.id });
}

// ---------- PUT /acara-absen/{absenEventId} ----------

const bacaWaktu = (v: unknown): Date | null | "salah" => {
  if (v == null) return null;
  if (typeof v !== "string") return "salah";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "salah" : d;
};

/** Rekap acara ini yang sedang dipakai dokumen Penggajian yang belum dibatalkan. */
async function rekapDipakai(klien: Tx | typeof db, absenEventId: number) {
  return klien.rekapKehadiranMasuk.findFirst({
    where: { absenEventId, diganti: false, penggajian: { dibatalkanPada: null } },
    select: { penggajian: { select: { nomor: true, statusPersetujuan: true } } },
  });
}

/**
 * Upsert tautan acara absen ke Proyek. proyekId null = tautan dilepas (baris tetap ada sebagai jejak). Pindah atau
 * lepas proyek ditolak 409 selama rekap acara ini dipakai dokumen Honor Event yang belum dibatalkan.
 */
export async function terapkanAcaraAbsen(absenEventIdTeks: string, data: unknown, klien: Tx | typeof db = db): Promise<Jawaban> {
  if (!/^\d{1,9}$/.test(absenEventIdTeks)) return galat(400, "absenEventId harus bilangan bulat.");
  const absenEventId = Number(absenEventIdTeks);
  const b = objek(data);
  const nama = teks(b?.nama)?.trim();
  if (!b || !nama || !("proyekId" in b) || (b.proyekId !== null && typeof b.proyekId !== "string")) return galat(400, "Badan acara tidak lengkap: proyekId, nama, mulai, selesai.");
  const mulai = bacaWaktu(b.mulai);
  const selesai = bacaWaktu(b.selesai);
  if (mulai === "salah" || selesai === "salah") return galat(400, "mulai dan selesai harus tanggal ISO 8601 atau null.");
  const proyekId = (b.proyekId as string | null) || null;
  if (proyekId && !(await klien.proyek.findUnique({ where: { id: proyekId }, select: { id: true } }))) return galat(404, "Proyek tidak ditemukan.");
  const lama = await klien.tautanAcaraAbsen.findUnique({ where: { absenEventId } });
  if (lama && lama.proyekId !== proyekId) {
    const dipakai = await rekapDipakai(klien, absenEventId);
    if (dipakai?.penggajian) return galat(409, `Rekap acara ini sudah dipakai Honor Event ${dipakai.penggajian.nomor}; batalkan dokumen itu dulu sebelum memindah proyek.`);
  }
  const isi = { proyekId, nama: nama.slice(0, 200), mulai, selesai };
  if (lama) await klien.tautanAcaraAbsen.update({ where: { absenEventId }, data: { ...isi, ...(lama.proyekId !== proyekId ? { caraCocok: "INTEGRASI" } : {}) } });
  else await klien.tautanAcaraAbsen.create({ data: { absenEventId, ...isi, caraCocok: "INTEGRASI" } });
  return jawab(200, { absenEventId, proyekId });
}

// ---------- POST /rekap-kehadiran ----------

/** JSON dengan kunci berurut (sama dengan jsonUrut di dproabsent), untuk hash isi rekap. */
export function jsonUrut(nilai: unknown): string {
  if (Array.isArray(nilai)) return `[${nilai.map(jsonUrut).join(",")}]`;
  if (nilai && typeof nilai === "object") {
    const o = nilai as Record<string, unknown>;
    return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${jsonUrut(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(nilai ?? null);
}

type BarisMasuk = { absenUserId: number; peran: string; menitDibayar: number; menitLembur: number; hariKapten: number; upah: number; alpa: number };

/**
 * Terima rekap upah yang disahkan di absen ke tabel penampung RekapKehadiranMasuk. Aturan versi:
 *  - versi yang sama dengan rekap aktif dan isinya sama: diterima ulang (200); isi berbeda atau versi itu sudah
 *    digantikan: 409;
 *  - versi lebih lama dari yang sudah ada: 409;
 *  - versi baru: rekap aktif sebelumnya ditandai diganti. Bila rekap itu dipakai Honor Event MENUNGGU atau DISETUJUI:
 *    409. Bila dipakai draf (DRAFT atau DITOLAK): draf itu dihapus (dicatat di log aktivitas) supaya petugas SDM
 *    membuat Honor Event baru dari rekap pengganti.
 * Rekap boleh tiba sebelum acaranya tertaut proyek; tautan dibaca saat Honor Event dibuat.
 */
export async function terimaRekap(data: unknown): Promise<Jawaban> {
  const b = objek(data);
  if (!b || !Number.isInteger(b.absenEventId) || !Number.isInteger(b.versi) || (b.versi as number) < 1 || !Array.isArray(b.baris)) {
    return galat(400, "Badan rekap tidak lengkap: absenEventId, versi, baris.");
  }
  const absenEventId = b.absenEventId as number;
  const versi = b.versi as number;
  const baris: BarisMasuk[] = [];
  const unik = new Set<string>();
  for (const r of b.baris as unknown[]) {
    const x = objek(r);
    const peran = teks(x?.peran)?.trim();
    if (
      !x || !Number.isInteger(x.absenUserId) || !peran || peran.length > 30 || !bulatNonNegatif(x.menitDibayar) || !bulatNonNegatif(x.menitLembur) ||
      !bulatNonNegatif(x.hariKapten) || !bulatNonNegatif(x.alpa) || typeof x.upah !== "number" || !Number.isFinite(x.upah) || x.upah < 0
    ) {
      return galat(400, "Baris rekap tidak sah: absenUserId, peran, menitDibayar, menitLembur, hariKapten, upah, alpa.");
    }
    const kunci = `${x.absenUserId}:${peran}`;
    if (unik.has(kunci)) return galat(400, `Crew #${x.absenUserId} muncul dua kali dengan peran ${peran}.`);
    unik.add(kunci);
    baris.push({ absenUserId: x.absenUserId as number, peran, menitDibayar: x.menitDibayar as number, menitLembur: x.menitLembur as number, hariKapten: x.hariKapten as number, upah: x.upah, alpa: x.alpa as number });
  }
  const hashIsi = sha256Hex(jsonUrut(baris));

  const hasil = await db.$transaction(async (tx) => {
    // satu acara diproses satu per satu
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('rekap-absen'), ${absenEventId})`;
    const sama = await tx.rekapKehadiranMasuk.findUnique({ where: { absenEventId_versi: { absenEventId, versi } } });
    if (sama) {
      if (sama.diganti) return galat(409, `Versi ${versi} sudah digantikan versi yang lebih baru.`);
      if (sama.hashIsi === hashIsi) return jawab(200, { absenEventId, versi, diganti: false, sudahAda: true });
      return galat(409, `Versi ${versi} sudah diterima dengan isi berbeda.`);
    }
    const terakhir = await tx.rekapKehadiranMasuk.findFirst({ where: { absenEventId }, orderBy: { versi: "desc" }, select: { versi: true } });
    if (terakhir && versi < terakhir.versi) return galat(409, `Versi ${versi} lebih lama dari versi ${terakhir.versi} yang sudah diterima.`);
    const aktif = await tx.rekapKehadiranMasuk.findMany({
      where: { absenEventId, diganti: false },
      select: { id: true, versi: true, penggajian: { select: { id: true, nomor: true, statusPersetujuan: true, dibatalkanPada: true } } },
    });
    for (const r of aktif) {
      const g = r.penggajian;
      if (g && !g.dibatalkanPada && (g.statusPersetujuan === "MENUNGGU" || g.statusPersetujuan === "DISETUJUI")) {
        return galat(409, `Rekap versi ${r.versi} sudah dipakai Honor Event ${g.nomor} yang ${g.statusPersetujuan === "DISETUJUI" ? "disetujui" : "menunggu persetujuan"}.`);
      }
    }
    for (const r of aktif) {
      const g = r.penggajian;
      if (g && !g.dibatalkanPada) {
        await tx.barisPenggajian.deleteMany({ where: { penggajianId: g.id } });
        await tx.penggajian.delete({ where: { id: g.id } });
        await tx.logAktivitas.create({
          data: { penggunaNama: "Integrasi absen", aksi: "HAPUS", jenis: "Penggajian", nomor: g.nomor, keterangan: `Draf Honor Event dihapus otomatis karena rekap acara #${absenEventId} diganti versi ${versi}`, modul: "sdm" },
        });
      }
    }
    if (aktif.length) await tx.rekapKehadiranMasuk.updateMany({ where: { id: { in: aktif.map((r) => r.id) } }, data: { diganti: true, penggajianId: null } });
    await tx.rekapKehadiranMasuk.create({
      data: { absenEventId, versi, hashIsi, totalUpah: jumlahkan(baris.map((x) => D(x.upah))), baris: { create: baris.map((x) => ({ ...x, upah: D(x.upah) })) } },
    });
    return jawab(201, { absenEventId, versi, diganti: aktif.length > 0 });
  });
  if (hasil.status === 409) {
    // catat penolakan supaya terlihat di halaman Penggajian; kiriman ulang yang sama hanya menambah hitungan
    const alasan = String((hasil.data as { galat?: string }).galat ?? "Ditolak").slice(0, 300);
    const totalUpah = jumlahkan(baris.map((x) => D(x.upah)));
    await db.rekapKehadiranDitolak.upsert({
      where: { absenEventId_versi_hashIsi: { absenEventId, versi, hashIsi } },
      create: { absenEventId, versi, hashIsi, alasan, jumlahCrew: new Set(baris.map((x) => x.absenUserId)).size, totalUpah },
      update: { alasan, terakhirPada: new Date(), jumlahKirim: { increment: 1 } },
    });
  }
  return hasil;
}
