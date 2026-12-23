-- Persetujuan Pemilik atas rancangan acuan event dan potret harga resminya (src/lib/persetujuanAcuan.ts).
-- Hanya menambah: kolom berbawaan di RancanganEvent dan satu tabel baru. Rancangan yang sudah ada menjadi DRAFT dengan
-- isi yang sama; yang sudah diterapkan tetap terkunci lewat diterapkanPada. Idempoten: aman dijalankan ulang.

-- AlterTable
ALTER TABLE "RancanganEvent" ADD COLUMN IF NOT EXISTS "penerapan" JSONB;
ALTER TABLE "RancanganEvent" ADD COLUMN IF NOT EXISTS "statusPersetujuan" "StatusPersetujuan" NOT NULL DEFAULT 'DRAFT';
ALTER TABLE "RancanganEvent" ADD COLUMN IF NOT EXISTS "diajukanOlehId" TEXT;
ALTER TABLE "RancanganEvent" ADD COLUMN IF NOT EXISTS "diajukanPada" TIMESTAMP(3);
ALTER TABLE "RancanganEvent" ADD COLUMN IF NOT EXISTS "disetujuiOlehId" TEXT;
ALTER TABLE "RancanganEvent" ADD COLUMN IF NOT EXISTS "disetujuiPada" TIMESTAMP(3);
ALTER TABLE "RancanganEvent" ADD COLUMN IF NOT EXISTS "ditolakOlehId" TEXT;
ALTER TABLE "RancanganEvent" ADD COLUMN IF NOT EXISTS "ditolakPada" TIMESTAMP(3);
ALTER TABLE "RancanganEvent" ADD COLUMN IF NOT EXISTS "catatanPenolakan" TEXT;

-- CreateTable
CREATE TABLE IF NOT EXISTS "PersetujuanRancangan" (
    "id" TEXT NOT NULL,
    "rancanganId" TEXT NOT NULL,
    "versi" INTEGER NOT NULL,
    "nama" TEXT NOT NULL,
    "peserta" INTEGER NOT NULL,
    "hari" INTEGER NOT NULL,
    "titik" INTEGER NOT NULL,
    "tanggalAcara" DATE,
    "dasarHarga" TEXT NOT NULL,
    "gradeKode" TEXT NOT NULL,
    "marginPersen" DECIMAL(5,2) NOT NULL,
    "butir" JSONB NOT NULL,
    "totalNet" DECIMAL(18,2) NOT NULL,
    "totalHarga" DECIMAL(18,2) NOT NULL,
    "disetujuiOlehId" TEXT,
    "disetujuiOlehNama" TEXT NOT NULL,
    "disetujuiPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PersetujuanRancangan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "PersetujuanRancangan_rancanganId_versi_key" ON "PersetujuanRancangan"("rancanganId", "versi");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RancanganEvent_statusPersetujuan_idx" ON "RancanganEvent"("statusPersetujuan");

-- AddForeignKey dan CHECK, masing-masing hanya bila belum ada
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RancanganEvent_diajukanOlehId_fkey') THEN
    ALTER TABLE "RancanganEvent" ADD CONSTRAINT "RancanganEvent_diajukanOlehId_fkey" FOREIGN KEY ("diajukanOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RancanganEvent_disetujuiOlehId_fkey') THEN
    ALTER TABLE "RancanganEvent" ADD CONSTRAINT "RancanganEvent_disetujuiOlehId_fkey" FOREIGN KEY ("disetujuiOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RancanganEvent_ditolakOlehId_fkey') THEN
    ALTER TABLE "RancanganEvent" ADD CONSTRAINT "RancanganEvent_ditolakOlehId_fkey" FOREIGN KEY ("ditolakOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PersetujuanRancangan_rancanganId_fkey') THEN
    ALTER TABLE "PersetujuanRancangan" ADD CONSTRAINT "PersetujuanRancangan_rancanganId_fkey" FOREIGN KEY ("rancanganId") REFERENCES "RancanganEvent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PersetujuanRancangan_isi_check') THEN
    ALTER TABLE "PersetujuanRancangan" ADD CONSTRAINT "PersetujuanRancangan_isi_check" CHECK ("marginPersen" >= 0 AND "marginPersen" < 100 AND "totalNet" >= 0 AND "totalHarga" >= "totalNet" AND jsonb_typeof("butir") = 'array' AND jsonb_array_length("butir") > 0);
  END IF;
END $$;

-- Penjaga: potret persetujuan hanya boleh ditambah. Berlaku juga untuk perubahan lewat psql atau skrip.
CREATE OR REPLACE FUNCTION "persetujuan_rancangan_tetap"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Potret persetujuan rancangan tidak bisa diubah atau dihapus' USING ERRCODE = 'restrict_violation';
END $$;
DROP TRIGGER IF EXISTS "persetujuan_rancangan_tetap" ON "PersetujuanRancangan";
CREATE TRIGGER "persetujuan_rancangan_tetap" BEFORE UPDATE OR DELETE ON "PersetujuanRancangan"
  FOR EACH ROW EXECUTE FUNCTION "persetujuan_rancangan_tetap"();
DROP TRIGGER IF EXISTS "persetujuan_rancangan_tetap_kosongkan" ON "PersetujuanRancangan";
CREATE TRIGGER "persetujuan_rancangan_tetap_kosongkan" BEFORE TRUNCATE ON "PersetujuanRancangan"
  FOR EACH STATEMENT EXECUTE FUNCTION "persetujuan_rancangan_tetap"();
