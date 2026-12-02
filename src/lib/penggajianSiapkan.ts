import type { PrismaClient, Prisma } from "@/prisma-klien/client";
import { D, jumlahkan, type Desimal } from "@/lib/uang";
import { akhirBulan, bacaTabelPph } from "@/lib/penggajianTarif";
import { PERUSAHAAN_UTAMA } from "@/lib/perusahaan";
import { hitungGajiBulanan, hitungHonor, type HasilGajiBulanan, type HasilHonor, type RiwayatTahunIni } from "@/lib/penggajianHitung";

type Klien = PrismaClient | Prisma.TransactionClient;
const NOL = D(0);

/*
 * Penyiapan baris Penggajian dari data: komponen gaji versi berlaku, riwayat setahun untuk masa pajak terakhir,
 * saldo kasbon, honor event karyawan inhouse yang belum dilunasi, dan baris Honor Event dari rekap kehadiran. Alpa gaji
 * bulanan TIDAK diambil dari rekap event absen (temuan tinjau T2 no. 1): rekap menghitung SESI tanpa absen sah di satu
 * acara, bukan hari kerja kantor. Alpa diisi SDM per bulan dengan alasan. Bila kelak absen punya presensi kantor,
 * sumbernya wajib dihitung per tanggal unik, bukan per sesi. Dipakai halaman (pratinjau) dan aksi simpan, jadi angka yang tampil sama dengan yang disimpan.
 */

/** Dokumen penggajian yang dihitung sebagai "sudah terjadi": tidak dibatalkan dan tidak ditolak. */
const dokumenHidup = { dibatalkanPada: null, statusPersetujuan: { not: "DITOLAK" as const } };

/** Versi komponen gaji berlaku di bulan itu per karyawan (DISETUJUI, berlakuMulai <= bulan, paling akhir). */
export async function komponenBerlaku(klien: Klien, karyawanIds: string[], bulan: string) {
  const semua = await klien.komponenGaji.findMany({
    where: { karyawanId: { in: karyawanIds }, status: "DISETUJUI", berlakuMulai: { lte: bulan } },
    orderBy: [{ berlakuMulai: "desc" }, { diputuskanPada: "desc" }],
  });
  const peta = new Map<string, (typeof semua)[number]>();
  for (const k of semua) if (!peta.has(k.karyawanId)) peta.set(k.karyawanId, k);
  return peta;
}

/**
 * Kunci baris karyawan (urut id supaya tidak saling menunggu) sebelum saldoKasbon dibaca di transaksi yang memotong
 * kasbon (temuan tinjau T2 no. 9). Dua penggajian serentak untuk karyawan yang sama jadi berurutan, sehingga yang kedua
 * membaca saldo sesudah potongan yang pertama dan tidak memotong saldo yang sama dua kali.
 */
export async function kunciKaryawan(tx: Prisma.TransactionClient, karyawanIds: string[]): Promise<void> {
  const ids = [...new Set(karyawanIds)].sort();
  if (ids.length) await tx.$queryRaw`SELECT 1 FROM "Karyawan" WHERE "id" = ANY(${ids}) ORDER BY "id" FOR UPDATE`;
}

/** Saldo kasbon per karyawan: kas keluar 1-1700 disetujui - kas masuk 1-1700 disetujui - potongan kasbon dokumen hidup. */
export async function saldoKasbon(klien: Klien, karyawanIds: string[], kecualiPenggajianId?: string): Promise<Map<string, Desimal>> {
  const [kas, potong] = await Promise.all([
    klien.dokumenKas.findMany({ where: { karyawanId: { in: karyawanIds }, statusPersetujuan: "DISETUJUI" }, select: { karyawanId: true, jenis: true, jumlah: true } }),
    klien.barisPenggajian.findMany({
      where: { karyawanId: { in: karyawanIds }, kasbon: { gt: 0 }, penggajian: { ...dokumenHidup, ...(kecualiPenggajianId ? { id: { not: kecualiPenggajianId } } : {}) } },
      select: { karyawanId: true, kasbon: true },
    }),
  ]);
  const peta = new Map<string, Desimal>(karyawanIds.map((id) => [id, NOL]));
  for (const k of kas) peta.set(k.karyawanId!, (peta.get(k.karyawanId!) ?? NOL)[k.jenis === "KELUAR" ? "plus" : "minus"](k.jumlah));
  for (const p of potong) peta.set(p.karyawanId, (peta.get(p.karyawanId) ?? NOL).minus(p.kasbon));
  return peta;
}

/** Gaji Januari sampai bulan sebelumnya (tahun yang sama) yang sudah disetujui, untuk masa pajak terakhir. */
export async function riwayatTahunIni(klien: Klien, perusahaanId: string, karyawanIds: string[], bulan: string) {
  const tahun = bulan.slice(0, 4);
  const baris = await klien.barisPenggajian.findMany({
    where: {
      karyawanId: { in: karyawanIds },
      penggajian: { jenis: "GAJI_BULANAN", perusahaanId, statusPersetujuan: "DISETUJUI", dibatalkanPada: null, bulan: { gte: `${tahun}-01`, lt: bulan } },
    },
    select: { karyawanId: true, metodePph: true, brutoPajak: true, gajiPokok: true, tunjangan: true, pph21: true, penggajian: { select: { bulan: true } } },
  });
  const peta = new Map<string, RiwayatTahunIni & { bulanSet: Set<string> }>();
  for (const id of karyawanIds) peta.set(id, { bruto: NOL, pph21: NOL, iuranPensiun: NOL, jumlahBulan: 0, bulanSet: new Set() });
  for (const b of baris) {
    const r = peta.get(b.karyawanId)!;
    // baris lama tanpa rincian: bruto = gaji pokok + tunjangan
    r.bruto = r.bruto.plus(b.metodePph ? b.brutoPajak : D(b.gajiPokok).plus(b.tunjangan));
    r.pph21 = r.pph21.plus(b.pph21);
    r.bulanSet.add(b.penggajian.bulan);
    r.jumlahBulan = r.bulanSet.size;
  }
  const tertunda = await klien.penggajian.findMany({
    where: { jenis: "GAJI_BULANAN", perusahaanId, dibatalkanPada: null, statusPersetujuan: { in: ["DRAFT", "MENUNGGU"] }, bulan: { gte: `${tahun}-01`, lt: bulan } },
    select: { nomor: true, bulan: true },
  });
  return { peta, tertunda };
}

/** Baris honor event karyawan INHOUSE yang sudah disetujui dan belum dilunasi lewat gaji, bertanggal sampai akhir bulan. */
export async function honorInhouseTertunda(klien: Klien, perusahaanId: string, bulan: string, karyawanIds?: string[]) {
  const baris = await klien.barisPenggajian.findMany({
    where: {
      jenisKaryawan: "INHOUSE",
      lunasLewatGajiId: null,
      ...(karyawanIds ? { karyawanId: { in: karyawanIds } } : {}),
      penggajian: { jenis: "HONOR_EVENT", perusahaanId, statusPersetujuan: "DISETUJUI", dibatalkanPada: null, tanggal: { lte: akhirBulan(bulan) } },
    },
    select: { id: true, karyawanId: true, diterima: true, penggajian: { select: { nomor: true } } },
  });
  const peta = new Map<string, { total: Desimal; barisIds: string[]; nomor: string[] }>();
  for (const b of baris) {
    const r = peta.get(b.karyawanId) ?? { total: NOL, barisIds: [], nomor: [] };
    r.total = r.total.plus(b.diterima);
    r.barisIds.push(b.id);
    if (!r.nomor.includes(b.penggajian.nomor)) r.nomor.push(b.penggajian.nomor);
    peta.set(b.karyawanId, r);
  }
  return peta;
}

export type IsianGaji = {
  karyawanId: string;
  /** Hari kerja kantor tidak hadir tanpa keterangan, diisi SDM */
  alpa?: number;
  /** Alasan alpa, wajib bila alpa > 0 */
  catatanAlpa?: string | null;
  bonus?: string | number;
  potonganLain?: string | number;
  keteranganPotongan?: string | null;
  kasbon?: string | number;
  bulanTerakhir?: boolean;
};

export type BarisGajiSiap = {
  karyawan: { id: string; kode: string; nama: string; jabatan: string | null; statusPtkp: string | null; tanpaNpwp: boolean };
  komponenGajiId: string | null;
  hasil: HasilGajiBulanan;
  keteranganPotongan: string | null;
  catatanAlpa: string | null;
  saldoKasbon: Desimal;
  honorBarisIds: string[];
  honorNomor: string[];
};

/**
 * Baris gaji bulanan. Tanpa isian: semua karyawan aktif perusahaan itu yang punya komponen gaji berlaku atau honor
 * inhouse tertunda, dengan isian bawaan (alpa 0, bulan terakhir = Desember). Dengan isian: hanya
 * karyawan di isian, dengan nilai isian. Galat bila isian tidak sah (kasbon melebihi saldo, karyawan tanpa komponen).
 */
export async function siapkanGajiBulanan(klien: Klien, perusahaanId: string, bulan: string, isian?: IsianGaji[]) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(bulan)) throw new Error("Periode harus bulan dan tahun (YYYY-MM)");
  const acuan = akhirBulan(bulan);
  const tabel = await bacaTabelPph(acuan, klien);
  const kandidat = await klien.karyawan.findMany({
    where: { perusahaanId, status: "AKTIF", ...(isian ? { id: { in: isian.map((i) => i.karyawanId) } } : { jenis: "INHOUSE" }) },
    orderBy: { nama: "asc" },
    select: { id: true, kode: true, nama: true, jabatan: true, statusPtkp: true, npwp: true, nik: true, jenis: true },
  });
  if (isian && kandidat.length !== new Set(isian.map((i) => i.karyawanId)).size) throw new Error("Karyawan tidak ditemukan, tidak aktif, atau bukan milik perusahaan ini");
  const ids = kandidat.map((k) => k.id);
  const [komponen, { peta: riwayat, tertunda }, kasbon, honor] = await Promise.all([
    komponenBerlaku(klien, ids, bulan),
    riwayatTahunIni(klien, perusahaanId, ids, bulan),
    saldoKasbon(klien, ids),
    honorInhouseTertunda(klien, perusahaanId, bulan, ids),
  ]);
  const peringatan: string[] = [];
  const petaIsian = new Map((isian ?? []).map((i) => [i.karyawanId, i]));
  const baris: BarisGajiSiap[] = [];
  for (const k of kandidat) {
    const kg = komponen.get(k.id) ?? null;
    const h = honor.get(k.id);
    if (!kg && !h) {
      if (isian) throw new Error(`${k.kode} - ${k.nama} belum punya komponen gaji yang disetujui Owner untuk ${bulan}`);
      continue;
    }
    if (k.jenis !== "INHOUSE") {
      if (isian) throw new Error(`${k.kode} - ${k.nama} bukan karyawan inhouse; honor crew lepas lewat Honor Event`);
      continue;
    }
    const i = petaIsian.get(k.id);
    const bulanTerakhir = i?.bulanTerakhir ?? bulan.endsWith("-12");
    const kasbonIsian = D(i?.kasbon ?? 0);
    const saldo = kasbon.get(k.id) ?? NOL;
    if (kasbonIsian.gt(saldo)) throw new Error(`${k.kode} - ${k.nama}: potongan kasbon ${kasbonIsian.toFixed(0)} melebihi saldo kasbon ${saldo.toFixed(0)}`);
    if (i && D(i.potonganLain ?? 0).gt(0) && !String(i.keteranganPotongan ?? "").trim()) throw new Error(`${k.kode} - ${k.nama}: keterangan potongan lain wajib diisi`);
    const alpa = Math.max(0, Math.trunc(Number(i?.alpa ?? 0)) || 0);
    const catatanAlpa = String(i?.catatanAlpa ?? "").trim().slice(0, 300) || null;
    if (alpa > 0 && !catatanAlpa) throw new Error(`${k.kode} - ${k.nama}: alasan alpa ${alpa} hari wajib diisi`);
    const hasil = hitungGajiBulanan(
      {
        gajiPokok: D(kg?.gajiPokok ?? 0),
        tunjJabatan: D(kg?.tunjJabatan ?? 0),
        tunjKeluarga: D(kg?.tunjKeluarga ?? 0),
        tunjLain: D(kg?.tunjLain ?? 0),
        hariKerja: kg?.hariKerja ?? 22,
        alpa,
        upahEvent: h?.total ?? NOL,
        bonus: D(i?.bonus ?? 0),
        kasbon: kasbonIsian,
        potonganLain: D(i?.potonganLain ?? 0),
        statusPtkp: k.statusPtkp,
        tanpaNpwp: !k.npwp && !k.nik,
        bulanTerakhir,
        riwayat: riwayat.get(k.id)!,
      },
      tabel,
    );
    if (hasil.diterima.isNegative()) throw new Error(`${k.kode} - ${k.nama}: potongan melebihi penghasilan bulan ini`);
    if (bulanTerakhir && tertunda.length) throw new Error(`Masa pajak terakhir butuh gaji bulan sebelumnya yang sudah disetujui; ${tertunda.map((t) => `${t.nomor} (${t.bulan})`).join(", ")} belum disetujui`);
    if (!k.statusPtkp) peringatan.push(`${k.nama}: status PTKP kosong, dihitung TK/0`);
    baris.push({
      karyawan: { id: k.id, kode: k.kode, nama: k.nama, jabatan: k.jabatan, statusPtkp: k.statusPtkp, tanpaNpwp: !k.npwp && !k.nik },
      komponenGajiId: kg?.id ?? null,
      hasil,
      keteranganPotongan: i?.keteranganPotongan ? String(i.keteranganPotongan).trim() || null : null,
      catatanAlpa: alpa > 0 ? catatanAlpa : null,
      saldoKasbon: saldo,
      honorBarisIds: h?.barisIds ?? [],
      honorNomor: h?.nomor ?? [],
    });
  }
  return { baris, peringatan };
}

// ---------- Honor Event ----------

const tanggalWib = (d: Date) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);

/** Jumlah hari kalender WIB acara (mulai sampai selesai), paling sedikit 1. */
export function hariAcara(mulai: Date | null, selesai: Date | null): number {
  if (!mulai) return 1;
  const a = Date.parse(`${tanggalWib(mulai)}T00:00:00Z`);
  const b = Date.parse(`${tanggalWib(selesai ?? mulai)}T00:00:00Z`);
  return Math.max(1, Math.round((b - a) / 86_400_000) + 1);
}

export type IsianHonor = { karyawanId: string; hari?: number; kasbon?: string | number };

export type BarisHonorSiap = {
  karyawan: { id: string; kode: string; nama: string; jenis: "INHOUSE" | "FREELANCE"; tanpaNpwp: boolean } | null;
  absenUserId: number;
  peran: string;
  menitDibayar: number;
  menitLembur: number;
  hariKapten: number;
  alpa: number;
  hari: number;
  saldoKasbon: Desimal;
  hasil: HasilHonor | null;
};

/**
 * Bahan Honor Event satu proyek: rekap kehadiran yang belum dipakai (tidak diganti, belum masuk dokumen) dari semua
 * acara absen yang tertaut ke proyek itu. Satu baris per crew (gabungan semua acara). Hari kerja bawaan: hari kapten
 * untuk kapten, jumlah hari kalender acara yang diikuti untuk crew (rekap tidak memuat tanggal per sesi). Tanggal
 * bawaan = tanggal selesai acara terakhir (WIB), paling lambat hari ini; bulanAcara = bulan tanggal itu, dan tanggal
 * dokumen wajib di bulan itu (temuan tinjau T2 no. 6). Tarif PPh dibaca per tanggal dokumen, bukan per hari ini.
 *
 * Honor selalu dibukukan di DPRO (keputusan user sesudah tahap 2 no. 1), jadi crew wajib karyawan DPRO walau proyeknya
 * milik perusahaan lain.
 */
export async function siapkanHonorEvent(klien: Klien, proyekId: string, isian?: IsianHonor[], untukPenggajianId?: string, tanggalDokumen?: Date) {
  const proyek = await klien.proyek.findUnique({ where: { id: proyekId }, select: { id: true, kode: true, nama: true, perusahaanId: true } });
  if (!proyek) throw new Error("Proyek tidak ditemukan");
  const acara = await klien.tautanAcaraAbsen.findMany({ where: { proyekId }, select: { absenEventId: true, nama: true, mulai: true, selesai: true } });
  const rekap = await klien.rekapKehadiranMasuk.findMany({
    where: { absenEventId: { in: acara.map((a) => a.absenEventId) }, diganti: false, penggajianId: untukPenggajianId ?? null },
    include: { baris: true },
    orderBy: { absenEventId: "asc" },
  });
  const petaAcara = new Map(acara.map((a) => [a.absenEventId, a]));
  const kumpul = new Map<number, Omit<BarisHonorSiap, "karyawan" | "hari" | "saldoKasbon" | "hasil"> & { upah: Desimal; hariCrew: number }>();
  for (const r of rekap) {
    const a = petaAcara.get(r.absenEventId);
    for (const b of r.baris) {
      const x = kumpul.get(b.absenUserId) ?? { absenUserId: b.absenUserId, peran: "", menitDibayar: 0, menitLembur: 0, hariKapten: 0, alpa: 0, upah: NOL, hariCrew: 0 };
      x.peran = x.peran && x.peran !== b.peran ? `${x.peran}, ${b.peran}` : b.peran;
      x.menitDibayar += b.menitDibayar;
      x.menitLembur += b.menitLembur;
      x.hariKapten += b.hariKapten;
      x.alpa += b.alpa;
      x.upah = x.upah.plus(b.upah);
      x.hariCrew += b.peran === "KAPTEN" ? b.hariKapten : hariAcara(a?.mulai ?? null, a?.selesai ?? null);
      kumpul.set(b.absenUserId, x);
    }
  }
  const karyawan = await klien.karyawan.findMany({
    where: { absenUserId: { in: [...kumpul.keys()] } },
    select: { id: true, kode: true, nama: true, jenis: true, npwp: true, nik: true, absenUserId: true, perusahaanId: true },
  });
  const petaKaryawan = new Map(karyawan.map((k) => [k.absenUserId!, k]));
  const kasbon = await saldoKasbon(klien, karyawan.map((k) => k.id), untukPenggajianId);
  const petaIsian = new Map((isian ?? []).map((i) => [i.karyawanId, i]));
  const akhirAcara = acara
    .filter((a) => rekap.some((r) => r.absenEventId === a.absenEventId))
    .map((a) => a.selesai ?? a.mulai)
    .filter((d): d is Date => d != null)
    .sort((a, b) => b.getTime() - a.getTime())[0];
  const hariIni = tanggalWib(new Date());
  const tanggal = akhirAcara && tanggalWib(akhirAcara) < hariIni ? tanggalWib(akhirAcara) : hariIni;
  const bulanAcara = akhirAcara ? tanggalWib(akhirAcara).slice(0, 7) : null;
  const tabel = await bacaTabelPph(tanggalDokumen ?? new Date(`${tanggal}T12:00:00Z`), klien);
  const peringatan: string[] = [];
  const baris: BarisHonorSiap[] = [];
  for (const x of [...kumpul.values()].sort((a, b) => a.absenUserId - b.absenUserId)) {
    const k = petaKaryawan.get(x.absenUserId) ?? null;
    if (!k) peringatan.push(`Crew absen #${x.absenUserId} belum ada di Produksia (tunggu sinkron crew dari absen)`);
    else if (k.perusahaanId !== PERUSAHAAN_UTAMA) peringatan.push(`${k.kode} - ${k.nama} bukan karyawan DPRO; honor event selalu dibayar DPRO`);
    const i = k ? petaIsian.get(k.id) : undefined;
    const hari = Math.max(1, Math.trunc(Number(i?.hari ?? x.hariCrew)) || 1);
    const saldo = k ? (kasbon.get(k.id) ?? NOL) : NOL;
    const kasbonIsian = D(i?.kasbon ?? 0);
    if (k && kasbonIsian.gt(saldo)) throw new Error(`${k.kode} - ${k.nama}: potongan kasbon ${kasbonIsian.toFixed(0)} melebihi saldo kasbon ${saldo.toFixed(0)}`);
    const hasil = k ? hitungHonor({ upah: x.upah, hari, jenis: k.jenis, tanpaNpwp: !k.npwp && !k.nik, kasbon: kasbonIsian }, tabel) : null;
    baris.push({
      karyawan: k ? { id: k.id, kode: k.kode, nama: k.nama, jenis: k.jenis, tanpaNpwp: !k.npwp && !k.nik } : null,
      absenUserId: x.absenUserId,
      peran: x.peran,
      menitDibayar: x.menitDibayar,
      menitLembur: x.menitLembur,
      hariKapten: x.hariKapten,
      alpa: x.alpa,
      hari,
      saldoKasbon: saldo,
      hasil,
    });
  }
  return { proyek, acara, rekap, baris, peringatan, tanggal, bulanAcara, total: jumlahkan(baris.map((b) => b.hasil?.bruto ?? NOL)) };
}
