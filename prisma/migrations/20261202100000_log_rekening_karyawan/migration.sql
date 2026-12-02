-- Log dan verifikasi rekening karyawan (temuan tinjau T2 no. 4). Rekening yang sudah ada dianggap dasar
-- (tidak perlu verifikasi); perubahan sesudah migrasi ini menandai perlu verifikasi.
BEGIN;

ALTER TABLE "Karyawan" ADD COLUMN IF NOT EXISTS "rekeningPerluVerifikasi" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Karyawan" ADD COLUMN IF NOT EXISTS "rekeningDiubahOlehId" TEXT;
ALTER TABLE "Karyawan" ADD COLUMN IF NOT EXISTS "rekeningDiverifikasiOleh" TEXT;
ALTER TABLE "Karyawan" ADD COLUMN IF NOT EXISTS "rekeningDiverifikasiPada" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "LogRekeningKaryawan" (
    "id" TEXT NOT NULL,
    "karyawanId" TEXT NOT NULL,
    "waktu" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sumber" TEXT NOT NULL,
    "penggunaId" TEXT,
    "penggunaNama" TEXT NOT NULL,
    "akhirLama" TEXT,
    "akhirBaru" TEXT,
    "rincian" TEXT,
    CONSTRAINT "LogRekeningKaryawan_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "LogRekeningKaryawan_karyawanId_waktu_idx" ON "LogRekeningKaryawan"("karyawanId", "waktu");
ALTER TABLE "LogRekeningKaryawan" ADD CONSTRAINT "LogRekeningKaryawan_karyawanId_fkey" FOREIGN KEY ("karyawanId") REFERENCES "Karyawan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
