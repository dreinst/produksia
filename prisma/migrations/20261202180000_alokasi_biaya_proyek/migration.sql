-- Dokumen Alokasi Biaya Proyek (tahap 3, maker-checker): memindahkan biaya tanpa proyek ke beberapa proyek lewat satu
-- jurnal JU-ALB. Tabel baru dan satu nilai enum baru, tidak menyentuh data yang ada. Nilai enum baru tidak dipakai di
-- transaksi ini, jadi aman di dalam BEGIN dan COMMIT (PostgreSQL 12 ke atas).
BEGIN;
-- AlterEnum
ALTER TYPE "SumberJurnal" ADD VALUE IF NOT EXISTS 'ALOKASI_PROYEK';
-- CreateTable
CREATE TABLE IF NOT EXISTS "AlokasiBiayaProyek" (
    "id" TEXT NOT NULL,
    "nomor" TEXT NOT NULL,
    "perusahaanId" TEXT NOT NULL DEFAULT 'utama',
    "tanggal" TIMESTAMP(3) NOT NULL,
    "akunBebanId" TEXT NOT NULL,
    "jumlah" DECIMAL(18,2) NOT NULL,
    "keterangan" TEXT,
    "jurnalId" TEXT,
    "dibuatOlehId" TEXT,
    "dibuatOlehNama" TEXT NOT NULL,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "statusPersetujuan" "StatusPersetujuan" NOT NULL DEFAULT 'DRAFT',
    "diajukanOlehId" TEXT,
    "diajukanPada" TIMESTAMP(3),
    "disetujuiOlehId" TEXT,
    "disetujuiPada" TIMESTAMP(3),
    "ditolakOlehId" TEXT,
    "ditolakPada" TIMESTAMP(3),
    "catatanPenolakan" TEXT,
    "dibatalkanPada" TIMESTAMP(3),
    "dibatalkanOlehNama" TEXT,
    "jurnalPembalikId" TEXT,
    CONSTRAINT "AlokasiBiayaProyek_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE IF NOT EXISTS "BarisAlokasiBiayaProyek" (
    "id" TEXT NOT NULL,
    "alokasiId" TEXT NOT NULL,
    "proyekId" TEXT NOT NULL,
    "jumlah" DECIMAL(18,2) NOT NULL,
    "keterangan" TEXT,
    "urutan" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "BarisAlokasiBiayaProyek_pkey" PRIMARY KEY ("id")
);
-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AlokasiBiayaProyek_nomor_key" ON "AlokasiBiayaProyek"("nomor");
-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AlokasiBiayaProyek_jurnalId_key" ON "AlokasiBiayaProyek"("jurnalId");
-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AlokasiBiayaProyek_jurnalPembalikId_key" ON "AlokasiBiayaProyek"("jurnalPembalikId");
-- CreateIndex
CREATE INDEX IF NOT EXISTS "AlokasiBiayaProyek_perusahaanId_tanggal_idx" ON "AlokasiBiayaProyek"("perusahaanId", "tanggal");
-- CreateIndex
CREATE INDEX IF NOT EXISTS "AlokasiBiayaProyek_statusPersetujuan_idx" ON "AlokasiBiayaProyek"("statusPersetujuan");
-- CreateIndex
CREATE INDEX IF NOT EXISTS "AlokasiBiayaProyek_akunBebanId_idx" ON "AlokasiBiayaProyek"("akunBebanId");
-- CreateIndex
CREATE INDEX IF NOT EXISTS "BarisAlokasiBiayaProyek_proyekId_idx" ON "BarisAlokasiBiayaProyek"("proyekId");
-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "BarisAlokasiBiayaProyek_alokasiId_proyekId_key" ON "BarisAlokasiBiayaProyek"("alokasiId", "proyekId");
-- AddForeignKey
ALTER TABLE "AlokasiBiayaProyek" ADD CONSTRAINT "AlokasiBiayaProyek_perusahaanId_fkey" FOREIGN KEY ("perusahaanId") REFERENCES "Perusahaan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "AlokasiBiayaProyek" ADD CONSTRAINT "AlokasiBiayaProyek_akunBebanId_fkey" FOREIGN KEY ("akunBebanId") REFERENCES "Akun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "AlokasiBiayaProyek" ADD CONSTRAINT "AlokasiBiayaProyek_jurnalId_fkey" FOREIGN KEY ("jurnalId") REFERENCES "Jurnal"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "AlokasiBiayaProyek" ADD CONSTRAINT "AlokasiBiayaProyek_diajukanOlehId_fkey" FOREIGN KEY ("diajukanOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "AlokasiBiayaProyek" ADD CONSTRAINT "AlokasiBiayaProyek_disetujuiOlehId_fkey" FOREIGN KEY ("disetujuiOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "AlokasiBiayaProyek" ADD CONSTRAINT "AlokasiBiayaProyek_ditolakOlehId_fkey" FOREIGN KEY ("ditolakOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "AlokasiBiayaProyek" ADD CONSTRAINT "AlokasiBiayaProyek_jurnalPembalikId_fkey" FOREIGN KEY ("jurnalPembalikId") REFERENCES "Jurnal"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "BarisAlokasiBiayaProyek" ADD CONSTRAINT "BarisAlokasiBiayaProyek_alokasiId_fkey" FOREIGN KEY ("alokasiId") REFERENCES "AlokasiBiayaProyek"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "BarisAlokasiBiayaProyek" ADD CONSTRAINT "BarisAlokasiBiayaProyek_proyekId_fkey" FOREIGN KEY ("proyekId") REFERENCES "Proyek"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Nominal positif di dokumen dan barisnya.
ALTER TABLE "AlokasiBiayaProyek" ADD CONSTRAINT "AlokasiBiayaProyek_jumlah_positif" CHECK ("jumlah" > 0);
ALTER TABLE "BarisAlokasiBiayaProyek" ADD CONSTRAINT "BarisAlokasiBiayaProyek_jumlah_positif" CHECK ("jumlah" > 0);
COMMIT;
