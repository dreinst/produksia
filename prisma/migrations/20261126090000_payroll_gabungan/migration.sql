-- Atomik: gagal di tengah tidak meninggalkan enum, kolom, atau tabel setengah jadi (temuan tinjau T2 no. 5)
BEGIN;

-- Payroll gabungan (tahap 2 integrasi): rincian gaji, PPh 21 TER dan Pasal 17, BPJS, kasbon, komponen gaji berversi,
-- Honor Event per proyek, penampung rekap kehadiran dari dproabsent, dan idempotensi API integrasi.
-- Semuanya penambahan: kolom baru nullable atau berbawaan, tabel baru, dan satu kunci unik yang diganti kunci parsial
-- yang setara untuk dokumen lama (semua baris lama berjenis GAJI_BULANAN). Aman dijalankan pada data yang ada.

-- CreateEnum
CREATE TYPE "JenisPenggajian" AS ENUM ('GAJI_BULANAN', 'HONOR_EVENT');

-- DropIndex
DROP INDEX "Penggajian_perusahaanId_bulan_batalKe_key";

-- AlterTable
ALTER TABLE "TautanAcaraAbsen" ALTER COLUMN "proyekId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Proyek" ADD COLUMN     "diubahPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "DokumenKas" ADD COLUMN     "karyawanId" TEXT;

-- AlterTable
ALTER TABLE "Penggajian" ADD COLUMN     "dilunasiOlehNama" TEXT,
ADD COLUMN     "dilunasiPada" TIMESTAMP(3),
ADD COLUMN     "honorKe" INTEGER,
ADD COLUMN     "jenis" "JenisPenggajian" NOT NULL DEFAULT 'GAJI_BULANAN',
ADD COLUMN     "jurnalPelunasanId" TEXT,
ADD COLUMN     "totalBonus" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "totalBpjsKaryawan" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "totalBpjsPerusahaan" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "totalKasbon" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "totalPph21" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "totalUpahEvent" DECIMAL(18,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "BarisPenggajian" ADD COLUMN     "alpa" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "bonus" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "bpjsJhtKaryawan" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "bpjsJhtPerusahaan" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "bpjsJkkPerusahaan" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "bpjsJkmPerusahaan" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "bpjsJpKaryawan" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "bpjsJpPerusahaan" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "bpjsKesKaryawan" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "bpjsKesPerusahaan" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "brutoPajak" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "bulanTerakhir" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hariKapten" INTEGER,
ADD COLUMN     "hariKerja" INTEGER,
ADD COLUMN     "jenisKaryawan" "JenisKaryawan",
ADD COLUMN     "kasbon" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "komponenGajiId" TEXT,
ADD COLUMN     "lunasLewatGajiId" TEXT,
ADD COLUMN     "menitDibayar" INTEGER,
ADD COLUMN     "menitLembur" INTEGER,
ADD COLUMN     "metodePph" TEXT,
ADD COLUMN     "peran" TEXT,
ADD COLUMN     "potonganAbsen" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "potonganLain" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "pph21" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "tunjJabatan" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "tunjKeluarga" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "tunjLain" DECIMAL(18,2) NOT NULL DEFAULT 0,
ADD COLUMN     "upahEvent" DECIMAL(18,2) NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "KomponenGaji" (
    "id" TEXT NOT NULL,
    "karyawanId" TEXT NOT NULL,
    "berlakuMulai" TEXT NOT NULL,
    "gajiPokok" DECIMAL(18,2) NOT NULL,
    "tunjJabatan" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "tunjKeluarga" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "tunjLain" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "hariKerja" INTEGER NOT NULL DEFAULT 22,
    "ikutBpjsKesehatan" BOOLEAN NOT NULL DEFAULT true,
    "ikutBpjsTk" BOOLEAN NOT NULL DEFAULT true,
    "alasan" TEXT NOT NULL,
    "status" "StatusPersetujuan" NOT NULL DEFAULT 'MENUNGGU',
    "diajukanOlehId" TEXT,
    "diajukanOlehNama" TEXT NOT NULL,
    "diajukanPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diputuskanOlehId" TEXT,
    "diputuskanOlehNama" TEXT,
    "diputuskanPada" TIMESTAMP(3),
    "catatanPenolakan" TEXT,

    CONSTRAINT "KomponenGaji_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TarifBpjs" (
    "id" TEXT NOT NULL,
    "program" TEXT NOT NULL,
    "berlakuMulai" DATE NOT NULL,
    "persenKaryawan" DECIMAL(7,4) NOT NULL,
    "persenPerusahaan" DECIMAL(7,4) NOT NULL,
    "batasUpah" DECIMAL(18,2),
    "keterangan" TEXT,

    CONSTRAINT "TarifBpjs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LapisanTarifPph" (
    "id" TEXT NOT NULL,
    "tabel" TEXT NOT NULL,
    "berlakuMulai" DATE NOT NULL,
    "urutan" INTEGER NOT NULL,
    "batasAtas" DECIMAL(18,2),
    "persen" DECIMAL(7,4) NOT NULL,

    CONSTRAINT "LapisanTarifPph_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParameterPph21" (
    "kunci" TEXT NOT NULL,
    "berlakuMulai" DATE NOT NULL,
    "nilai" DECIMAL(18,4) NOT NULL,
    "keterangan" TEXT,

    CONSTRAINT "ParameterPph21_pkey" PRIMARY KEY ("kunci","berlakuMulai")
);

-- CreateTable
CREATE TABLE "RekapKehadiranMasuk" (
    "id" TEXT NOT NULL,
    "absenEventId" INTEGER NOT NULL,
    "versi" INTEGER NOT NULL,
    "diganti" BOOLEAN NOT NULL DEFAULT false,
    "totalUpah" DECIMAL(18,2) NOT NULL,
    "hashIsi" TEXT NOT NULL,
    "penggajianId" TEXT,
    "diterimaPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RekapKehadiranMasuk_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BarisRekapKehadiran" (
    "id" TEXT NOT NULL,
    "rekapId" TEXT NOT NULL,
    "absenUserId" INTEGER NOT NULL,
    "peran" TEXT NOT NULL,
    "menitDibayar" INTEGER NOT NULL,
    "menitLembur" INTEGER NOT NULL,
    "hariKapten" INTEGER NOT NULL,
    "upah" DECIMAL(18,2) NOT NULL,
    "alpa" INTEGER NOT NULL,

    CONSTRAINT "BarisRekapKehadiran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KunciIdempotensi" (
    "kunci" TEXT NOT NULL,
    "klien" TEXT NOT NULL,
    "metode" TEXT NOT NULL,
    "jalur" TEXT NOT NULL,
    "hashPermintaan" TEXT NOT NULL,
    "status" INTEGER NOT NULL,
    "jawaban" JSONB,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KunciIdempotensi_pkey" PRIMARY KEY ("kunci")
);

-- CreateTable
CREATE TABLE "StatusIntegrasi" (
    "kunci" TEXT NOT NULL,
    "nilai" TEXT NOT NULL,
    "diubahPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StatusIntegrasi_pkey" PRIMARY KEY ("kunci")
);

-- CreateIndex
CREATE INDEX "KomponenGaji_karyawanId_status_berlakuMulai_idx" ON "KomponenGaji"("karyawanId", "status", "berlakuMulai");

-- CreateIndex
CREATE INDEX "KomponenGaji_status_idx" ON "KomponenGaji"("status");

-- CreateIndex
CREATE UNIQUE INDEX "TarifBpjs_program_berlakuMulai_key" ON "TarifBpjs"("program", "berlakuMulai");

-- CreateIndex
CREATE UNIQUE INDEX "LapisanTarifPph_tabel_berlakuMulai_urutan_key" ON "LapisanTarifPph"("tabel", "berlakuMulai", "urutan");

-- CreateIndex
CREATE INDEX "RekapKehadiranMasuk_penggajianId_idx" ON "RekapKehadiranMasuk"("penggajianId");

-- CreateIndex
CREATE INDEX "RekapKehadiranMasuk_absenEventId_diganti_idx" ON "RekapKehadiranMasuk"("absenEventId", "diganti");

-- CreateIndex
CREATE UNIQUE INDEX "RekapKehadiranMasuk_absenEventId_versi_key" ON "RekapKehadiranMasuk"("absenEventId", "versi");

-- CreateIndex
CREATE INDEX "BarisRekapKehadiran_rekapId_idx" ON "BarisRekapKehadiran"("rekapId");

-- CreateIndex
CREATE INDEX "BarisRekapKehadiran_absenUserId_idx" ON "BarisRekapKehadiran"("absenUserId");

-- CreateIndex
CREATE INDEX "KunciIdempotensi_dibuatPada_idx" ON "KunciIdempotensi"("dibuatPada");

-- CreateIndex
CREATE INDEX "DokumenKas_karyawanId_idx" ON "DokumenKas"("karyawanId");

-- CreateIndex
CREATE UNIQUE INDEX "Penggajian_jurnalPelunasanId_key" ON "Penggajian"("jurnalPelunasanId");

-- CreateIndex
CREATE INDEX "Penggajian_jenis_idx" ON "Penggajian"("jenis");

-- CreateIndex
CREATE INDEX "BarisPenggajian_lunasLewatGajiId_idx" ON "BarisPenggajian"("lunasLewatGajiId");

-- AddForeignKey
ALTER TABLE "DokumenKas" ADD CONSTRAINT "DokumenKas_karyawanId_fkey" FOREIGN KEY ("karyawanId") REFERENCES "Karyawan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Penggajian" ADD CONSTRAINT "Penggajian_jurnalPelunasanId_fkey" FOREIGN KEY ("jurnalPelunasanId") REFERENCES "Jurnal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarisPenggajian" ADD CONSTRAINT "BarisPenggajian_komponenGajiId_fkey" FOREIGN KEY ("komponenGajiId") REFERENCES "KomponenGaji"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarisPenggajian" ADD CONSTRAINT "BarisPenggajian_lunasLewatGajiId_fkey" FOREIGN KEY ("lunasLewatGajiId") REFERENCES "Penggajian"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KomponenGaji" ADD CONSTRAINT "KomponenGaji_karyawanId_fkey" FOREIGN KEY ("karyawanId") REFERENCES "Karyawan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RekapKehadiranMasuk" ADD CONSTRAINT "RekapKehadiranMasuk_penggajianId_fkey" FOREIGN KEY ("penggajianId") REFERENCES "Penggajian"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarisRekapKehadiran" ADD CONSTRAINT "BarisRekapKehadiran_rekapId_fkey" FOREIGN KEY ("rekapId") REFERENCES "RekapKehadiranMasuk"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Kunci unik Penggajian: gaji bulanan tetap satu per (perusahaan, bulan, batalKe); Honor Event satu per
-- (proyek, honorKe, batalKe), jadi honor proyek tidak bentrok dengan gaji bulanan perusahaan yang sama.
CREATE UNIQUE INDEX "Penggajian_gaji_bulanan_unik" ON "Penggajian"("perusahaanId", "bulan", "batalKe") WHERE "jenis" = 'GAJI_BULANAN';
CREATE UNIQUE INDEX "Penggajian_honor_event_unik" ON "Penggajian"("proyekId", "honorKe", "batalKe") WHERE "jenis" = 'HONOR_EVENT';
ALTER TABLE "Penggajian" ADD CONSTRAINT "Penggajian_honor_lengkap" CHECK ("jenis" <> 'HONOR_EVENT' OR ("proyekId" IS NOT NULL AND "honorKe" IS NOT NULL));

-- Akun baru di Bagan Akun Standar (kode lama tidak diubah). Hanya ditambahkan bila bagan standar sudah diterapkan
-- (induk 2-1000 ada); kalau belum, ikut tertambah saat bagan standar diterapkan dari Pengaturan.
INSERT INTO "Akun" ("id", "kode", "nama", "jenis", "kelompok", "kasBank", "keterangan", "indukId")
SELECT 'akun-2-1450', '2-1450', 'Hutang Gaji dan Upah', 'KEWAJIBAN', false, false, 'Honor event crew dan upah yang sudah diakui tetapi belum dibayar; dikredit Honor Event, didebit saat dilunasi', i."id"
FROM "Akun" i WHERE i."kode" = '2-1000' AND NOT EXISTS (SELECT 1 FROM "Akun" WHERE "kode" = '2-1450');
INSERT INTO "Akun" ("id", "kode", "nama", "jenis", "kelompok", "kasBank", "keterangan", "indukId")
SELECT 'akun-2-1460', '2-1460', 'Hutang BPJS', 'KEWAJIBAN', false, false, 'Iuran BPJS Kesehatan dan Ketenagakerjaan (bagian karyawan dan perusahaan) yang belum disetor', i."id"
FROM "Akun" i WHERE i."kode" = '2-1000' AND NOT EXISTS (SELECT 1 FROM "Akun" WHERE "kode" = '2-1460');

-- Tabel tarif sebagai data. TER bulanan dan harian: lampiran PP 58/2023 (batas dicocokkan dengan salinan JDIH
-- Kemenkeu). Pasal 17 ayat (1) huruf a UU HPP. Baris baru ditambahkan dengan berlakuMulai baru, tidak menimpa.
INSERT INTO "LapisanTarifPph" ("id", "tabel", "berlakuMulai", "urutan", "batasAtas", "persen") VALUES
('lap-ter_a-2024-01-01-01', 'TER_A', DATE '2024-01-01', 1, 5400000, 0),
('lap-ter_a-2024-01-01-02', 'TER_A', DATE '2024-01-01', 2, 5650000, 0.25),
('lap-ter_a-2024-01-01-03', 'TER_A', DATE '2024-01-01', 3, 5950000, 0.5),
('lap-ter_a-2024-01-01-04', 'TER_A', DATE '2024-01-01', 4, 6300000, 0.75),
('lap-ter_a-2024-01-01-05', 'TER_A', DATE '2024-01-01', 5, 6750000, 1),
('lap-ter_a-2024-01-01-06', 'TER_A', DATE '2024-01-01', 6, 7500000, 1.25),
('lap-ter_a-2024-01-01-07', 'TER_A', DATE '2024-01-01', 7, 8550000, 1.5),
('lap-ter_a-2024-01-01-08', 'TER_A', DATE '2024-01-01', 8, 9650000, 1.75),
('lap-ter_a-2024-01-01-09', 'TER_A', DATE '2024-01-01', 9, 10050000, 2),
('lap-ter_a-2024-01-01-10', 'TER_A', DATE '2024-01-01', 10, 10350000, 2.25),
('lap-ter_a-2024-01-01-11', 'TER_A', DATE '2024-01-01', 11, 10700000, 2.5),
('lap-ter_a-2024-01-01-12', 'TER_A', DATE '2024-01-01', 12, 11050000, 3),
('lap-ter_a-2024-01-01-13', 'TER_A', DATE '2024-01-01', 13, 11600000, 3.5),
('lap-ter_a-2024-01-01-14', 'TER_A', DATE '2024-01-01', 14, 12500000, 4),
('lap-ter_a-2024-01-01-15', 'TER_A', DATE '2024-01-01', 15, 13750000, 5),
('lap-ter_a-2024-01-01-16', 'TER_A', DATE '2024-01-01', 16, 15100000, 6),
('lap-ter_a-2024-01-01-17', 'TER_A', DATE '2024-01-01', 17, 16950000, 7),
('lap-ter_a-2024-01-01-18', 'TER_A', DATE '2024-01-01', 18, 19750000, 8),
('lap-ter_a-2024-01-01-19', 'TER_A', DATE '2024-01-01', 19, 24150000, 9),
('lap-ter_a-2024-01-01-20', 'TER_A', DATE '2024-01-01', 20, 26450000, 10),
('lap-ter_a-2024-01-01-21', 'TER_A', DATE '2024-01-01', 21, 28000000, 11),
('lap-ter_a-2024-01-01-22', 'TER_A', DATE '2024-01-01', 22, 30050000, 12),
('lap-ter_a-2024-01-01-23', 'TER_A', DATE '2024-01-01', 23, 32400000, 13),
('lap-ter_a-2024-01-01-24', 'TER_A', DATE '2024-01-01', 24, 35400000, 14),
('lap-ter_a-2024-01-01-25', 'TER_A', DATE '2024-01-01', 25, 39100000, 15),
('lap-ter_a-2024-01-01-26', 'TER_A', DATE '2024-01-01', 26, 43850000, 16),
('lap-ter_a-2024-01-01-27', 'TER_A', DATE '2024-01-01', 27, 47800000, 17),
('lap-ter_a-2024-01-01-28', 'TER_A', DATE '2024-01-01', 28, 51400000, 18),
('lap-ter_a-2024-01-01-29', 'TER_A', DATE '2024-01-01', 29, 56300000, 19),
('lap-ter_a-2024-01-01-30', 'TER_A', DATE '2024-01-01', 30, 62200000, 20),
('lap-ter_a-2024-01-01-31', 'TER_A', DATE '2024-01-01', 31, 68600000, 21),
('lap-ter_a-2024-01-01-32', 'TER_A', DATE '2024-01-01', 32, 77500000, 22),
('lap-ter_a-2024-01-01-33', 'TER_A', DATE '2024-01-01', 33, 89000000, 23),
('lap-ter_a-2024-01-01-34', 'TER_A', DATE '2024-01-01', 34, 103000000, 24),
('lap-ter_a-2024-01-01-35', 'TER_A', DATE '2024-01-01', 35, 125000000, 25),
('lap-ter_a-2024-01-01-36', 'TER_A', DATE '2024-01-01', 36, 157000000, 26),
('lap-ter_a-2024-01-01-37', 'TER_A', DATE '2024-01-01', 37, 206000000, 27),
('lap-ter_a-2024-01-01-38', 'TER_A', DATE '2024-01-01', 38, 337000000, 28),
('lap-ter_a-2024-01-01-39', 'TER_A', DATE '2024-01-01', 39, 454000000, 29),
('lap-ter_a-2024-01-01-40', 'TER_A', DATE '2024-01-01', 40, 550000000, 30),
('lap-ter_a-2024-01-01-41', 'TER_A', DATE '2024-01-01', 41, 695000000, 31),
('lap-ter_a-2024-01-01-42', 'TER_A', DATE '2024-01-01', 42, 910000000, 32),
('lap-ter_a-2024-01-01-43', 'TER_A', DATE '2024-01-01', 43, 1400000000, 33),
('lap-ter_a-2024-01-01-44', 'TER_A', DATE '2024-01-01', 44, NULL, 34),
('lap-ter_b-2024-01-01-01', 'TER_B', DATE '2024-01-01', 1, 6200000, 0),
('lap-ter_b-2024-01-01-02', 'TER_B', DATE '2024-01-01', 2, 6500000, 0.25),
('lap-ter_b-2024-01-01-03', 'TER_B', DATE '2024-01-01', 3, 6850000, 0.5),
('lap-ter_b-2024-01-01-04', 'TER_B', DATE '2024-01-01', 4, 7300000, 0.75),
('lap-ter_b-2024-01-01-05', 'TER_B', DATE '2024-01-01', 5, 9200000, 1),
('lap-ter_b-2024-01-01-06', 'TER_B', DATE '2024-01-01', 6, 10750000, 1.5),
('lap-ter_b-2024-01-01-07', 'TER_B', DATE '2024-01-01', 7, 11250000, 2),
('lap-ter_b-2024-01-01-08', 'TER_B', DATE '2024-01-01', 8, 11600000, 2.5),
('lap-ter_b-2024-01-01-09', 'TER_B', DATE '2024-01-01', 9, 12600000, 3),
('lap-ter_b-2024-01-01-10', 'TER_B', DATE '2024-01-01', 10, 13600000, 4),
('lap-ter_b-2024-01-01-11', 'TER_B', DATE '2024-01-01', 11, 14950000, 5),
('lap-ter_b-2024-01-01-12', 'TER_B', DATE '2024-01-01', 12, 16400000, 6),
('lap-ter_b-2024-01-01-13', 'TER_B', DATE '2024-01-01', 13, 18450000, 7),
('lap-ter_b-2024-01-01-14', 'TER_B', DATE '2024-01-01', 14, 21850000, 8),
('lap-ter_b-2024-01-01-15', 'TER_B', DATE '2024-01-01', 15, 26000000, 9),
('lap-ter_b-2024-01-01-16', 'TER_B', DATE '2024-01-01', 16, 27700000, 10),
('lap-ter_b-2024-01-01-17', 'TER_B', DATE '2024-01-01', 17, 29350000, 11),
('lap-ter_b-2024-01-01-18', 'TER_B', DATE '2024-01-01', 18, 31450000, 12),
('lap-ter_b-2024-01-01-19', 'TER_B', DATE '2024-01-01', 19, 33950000, 13),
('lap-ter_b-2024-01-01-20', 'TER_B', DATE '2024-01-01', 20, 37100000, 14),
('lap-ter_b-2024-01-01-21', 'TER_B', DATE '2024-01-01', 21, 41100000, 15),
('lap-ter_b-2024-01-01-22', 'TER_B', DATE '2024-01-01', 22, 45800000, 16),
('lap-ter_b-2024-01-01-23', 'TER_B', DATE '2024-01-01', 23, 49500000, 17),
('lap-ter_b-2024-01-01-24', 'TER_B', DATE '2024-01-01', 24, 53800000, 18),
('lap-ter_b-2024-01-01-25', 'TER_B', DATE '2024-01-01', 25, 58500000, 19),
('lap-ter_b-2024-01-01-26', 'TER_B', DATE '2024-01-01', 26, 64000000, 20),
('lap-ter_b-2024-01-01-27', 'TER_B', DATE '2024-01-01', 27, 71000000, 21),
('lap-ter_b-2024-01-01-28', 'TER_B', DATE '2024-01-01', 28, 80000000, 22),
('lap-ter_b-2024-01-01-29', 'TER_B', DATE '2024-01-01', 29, 93000000, 23),
('lap-ter_b-2024-01-01-30', 'TER_B', DATE '2024-01-01', 30, 109000000, 24),
('lap-ter_b-2024-01-01-31', 'TER_B', DATE '2024-01-01', 31, 129000000, 25),
('lap-ter_b-2024-01-01-32', 'TER_B', DATE '2024-01-01', 32, 163000000, 26),
('lap-ter_b-2024-01-01-33', 'TER_B', DATE '2024-01-01', 33, 211000000, 27),
('lap-ter_b-2024-01-01-34', 'TER_B', DATE '2024-01-01', 34, 374000000, 28),
('lap-ter_b-2024-01-01-35', 'TER_B', DATE '2024-01-01', 35, 459000000, 29),
('lap-ter_b-2024-01-01-36', 'TER_B', DATE '2024-01-01', 36, 555000000, 30),
('lap-ter_b-2024-01-01-37', 'TER_B', DATE '2024-01-01', 37, 704000000, 31),
('lap-ter_b-2024-01-01-38', 'TER_B', DATE '2024-01-01', 38, 957000000, 32),
('lap-ter_b-2024-01-01-39', 'TER_B', DATE '2024-01-01', 39, 1405000000, 33),
('lap-ter_b-2024-01-01-40', 'TER_B', DATE '2024-01-01', 40, NULL, 34),
('lap-ter_c-2024-01-01-01', 'TER_C', DATE '2024-01-01', 1, 6600000, 0),
('lap-ter_c-2024-01-01-02', 'TER_C', DATE '2024-01-01', 2, 6950000, 0.25),
('lap-ter_c-2024-01-01-03', 'TER_C', DATE '2024-01-01', 3, 7350000, 0.5),
('lap-ter_c-2024-01-01-04', 'TER_C', DATE '2024-01-01', 4, 7800000, 0.75),
('lap-ter_c-2024-01-01-05', 'TER_C', DATE '2024-01-01', 5, 8850000, 1),
('lap-ter_c-2024-01-01-06', 'TER_C', DATE '2024-01-01', 6, 9800000, 1.25),
('lap-ter_c-2024-01-01-07', 'TER_C', DATE '2024-01-01', 7, 10950000, 1.5),
('lap-ter_c-2024-01-01-08', 'TER_C', DATE '2024-01-01', 8, 11200000, 1.75),
('lap-ter_c-2024-01-01-09', 'TER_C', DATE '2024-01-01', 9, 12050000, 2),
('lap-ter_c-2024-01-01-10', 'TER_C', DATE '2024-01-01', 10, 12950000, 3),
('lap-ter_c-2024-01-01-11', 'TER_C', DATE '2024-01-01', 11, 14150000, 4),
('lap-ter_c-2024-01-01-12', 'TER_C', DATE '2024-01-01', 12, 15550000, 5),
('lap-ter_c-2024-01-01-13', 'TER_C', DATE '2024-01-01', 13, 17050000, 6),
('lap-ter_c-2024-01-01-14', 'TER_C', DATE '2024-01-01', 14, 19500000, 7),
('lap-ter_c-2024-01-01-15', 'TER_C', DATE '2024-01-01', 15, 22700000, 8),
('lap-ter_c-2024-01-01-16', 'TER_C', DATE '2024-01-01', 16, 26600000, 9),
('lap-ter_c-2024-01-01-17', 'TER_C', DATE '2024-01-01', 17, 28100000, 10),
('lap-ter_c-2024-01-01-18', 'TER_C', DATE '2024-01-01', 18, 30100000, 11),
('lap-ter_c-2024-01-01-19', 'TER_C', DATE '2024-01-01', 19, 32600000, 12),
('lap-ter_c-2024-01-01-20', 'TER_C', DATE '2024-01-01', 20, 35400000, 13),
('lap-ter_c-2024-01-01-21', 'TER_C', DATE '2024-01-01', 21, 38900000, 14),
('lap-ter_c-2024-01-01-22', 'TER_C', DATE '2024-01-01', 22, 43000000, 15),
('lap-ter_c-2024-01-01-23', 'TER_C', DATE '2024-01-01', 23, 47400000, 16),
('lap-ter_c-2024-01-01-24', 'TER_C', DATE '2024-01-01', 24, 51200000, 17),
('lap-ter_c-2024-01-01-25', 'TER_C', DATE '2024-01-01', 25, 55800000, 18),
('lap-ter_c-2024-01-01-26', 'TER_C', DATE '2024-01-01', 26, 60400000, 19),
('lap-ter_c-2024-01-01-27', 'TER_C', DATE '2024-01-01', 27, 66700000, 20),
('lap-ter_c-2024-01-01-28', 'TER_C', DATE '2024-01-01', 28, 74500000, 21),
('lap-ter_c-2024-01-01-29', 'TER_C', DATE '2024-01-01', 29, 83200000, 22),
('lap-ter_c-2024-01-01-30', 'TER_C', DATE '2024-01-01', 30, 95600000, 23),
('lap-ter_c-2024-01-01-31', 'TER_C', DATE '2024-01-01', 31, 110000000, 24),
('lap-ter_c-2024-01-01-32', 'TER_C', DATE '2024-01-01', 32, 134000000, 25),
('lap-ter_c-2024-01-01-33', 'TER_C', DATE '2024-01-01', 33, 169000000, 26),
('lap-ter_c-2024-01-01-34', 'TER_C', DATE '2024-01-01', 34, 221000000, 27),
('lap-ter_c-2024-01-01-35', 'TER_C', DATE '2024-01-01', 35, 390000000, 28),
('lap-ter_c-2024-01-01-36', 'TER_C', DATE '2024-01-01', 36, 463000000, 29),
('lap-ter_c-2024-01-01-37', 'TER_C', DATE '2024-01-01', 37, 561000000, 30),
('lap-ter_c-2024-01-01-38', 'TER_C', DATE '2024-01-01', 38, 709000000, 31),
('lap-ter_c-2024-01-01-39', 'TER_C', DATE '2024-01-01', 39, 965000000, 32),
('lap-ter_c-2024-01-01-40', 'TER_C', DATE '2024-01-01', 40, 1419000000, 33),
('lap-ter_c-2024-01-01-41', 'TER_C', DATE '2024-01-01', 41, NULL, 34),
('lap-ter_harian-2024-01-01-01', 'TER_HARIAN', DATE '2024-01-01', 1, 450000, 0),
('lap-ter_harian-2024-01-01-02', 'TER_HARIAN', DATE '2024-01-01', 2, 2500000, 0.5),
('lap-pasal17-2022-01-01-01', 'PASAL17', DATE '2022-01-01', 1, 60000000, 5),
('lap-pasal17-2022-01-01-02', 'PASAL17', DATE '2022-01-01', 2, 250000000, 15),
('lap-pasal17-2022-01-01-03', 'PASAL17', DATE '2022-01-01', 3, 500000000, 25),
('lap-pasal17-2022-01-01-04', 'PASAL17', DATE '2022-01-01', 4, 5000000000, 30),
('lap-pasal17-2022-01-01-05', 'PASAL17', DATE '2022-01-01', 5, NULL, 35)
ON CONFLICT DO NOTHING;

INSERT INTO "ParameterPph21" ("kunci", "berlakuMulai", "nilai", "keterangan") VALUES
('PTKP_DIRI', DATE '2024-01-01', 54000000, 'PTKP wajib pajak sendiri setahun (PMK 101/2016)'),
('PTKP_KAWIN', DATE '2024-01-01', 4500000, 'Tambahan kawin setahun'),
('PTKP_TANGGUNGAN', DATE '2024-01-01', 4500000, 'Tambahan per tanggungan setahun, paling banyak 3'),
('PTKP_ISTRI_DIGABUNG', DATE '2024-01-01', 54000000, 'Tambahan penghasilan istri digabung (status K/I)'),
('BIAYA_JABATAN_PERSEN', DATE '2024-01-01', 5, 'Biaya jabatan persen dari bruto'),
('BIAYA_JABATAN_MAKS_BULAN', DATE '2024-01-01', 500000, 'Biaya jabatan paling banyak per bulan (6 juta setahun)'),
('AMBANG_HARIAN_LEPAS', DATE '2024-01-01', 2500000, 'PMK 168/2023: di atas rata-rata ini sehari, pekerja lepas memakai tarif Pasal 17 x 50% bruto'),
('DPP_LEPAS_PERSEN', DATE '2024-01-01', 50, 'Dasar pengenaan pekerja lepas di atas ambang harian'),
('PENGALI_TANPA_NPWP_PERSEN', DATE '2024-01-01', 120, 'Tarif 20% lebih tinggi bila tanpa NPWP dan tanpa NIK')
ON CONFLICT DO NOTHING;

INSERT INTO "TarifBpjs" ("id", "program", "berlakuMulai", "persenKaryawan", "persenPerusahaan", "batasUpah", "keterangan") VALUES
('bpjs-kesehatan-2020-01-01', 'KESEHATAN', DATE '2020-01-01', 1, 4, 12000000, 'Perpres 64/2020, batas upah Rp12.000.000'),
('bpjs-jht-2015-07-01', 'JHT', DATE '2015-07-01', 2, 3.7, NULL, 'PP 46/2015'),
('bpjs-jp-2024-03-01', 'JP', DATE '2024-03-01', 1, 2, 10042300, 'Batas upah JP Maret 2024'),
('bpjs-jp-2025-03-01', 'JP', DATE '2025-03-01', 1, 2, 10547400, 'Batas upah JP Maret 2025 (bpjsketenagakerjaan.go.id); tambahkan baris baru tiap Maret'),
('bpjs-jkk-2015-07-01', 'JKK', DATE '2015-07-01', 0, 0.24, NULL, 'Kelompok risiko sangat rendah; sesuaikan dengan kelompok usaha'),
('bpjs-jkm-2015-07-01', 'JKM', DATE '2015-07-01', 0, 0.3, NULL, 'PP 44/2015')
ON CONFLICT DO NOTHING;

-- Versi awal komponen gaji dari kolom Karyawan.gajiPokok dan tunjangan yang sudah ada, berstatus DISETUJUI supaya
-- proses gaji berperilaku sama seperti sebelumnya. BPJS tidak diikutkan (sebelumnya tidak dihitung); ubah lewat
-- pengajuan versi baru yang disetujui Owner.
INSERT INTO "KomponenGaji" ("id", "karyawanId", "berlakuMulai", "gajiPokok", "tunjLain", "hariKerja", "ikutBpjsKesehatan", "ikutBpjsTk", "alasan", "status", "diajukanOlehNama", "diputuskanOlehNama", "diputuskanPada")
SELECT 'kg-awal-' || k."id", k."id", '2000-01', k."gajiPokok", k."tunjangan", 22, false, false, 'Versi awal dari data karyawan sebelum komponen gaji berversi', 'DISETUJUI', 'migrasi', 'migrasi', CURRENT_TIMESTAMP
FROM "Karyawan" k WHERE (k."gajiPokok" > 0 OR k."tunjangan" > 0) AND NOT EXISTS (SELECT 1 FROM "KomponenGaji" g WHERE g."karyawanId" = k."id");

COMMIT;
