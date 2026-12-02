-- Alpa gaji bulanan diisi SDM dengan alasan, tidak lagi dari rekap event absen (temuan tinjau T2 no. 1).
BEGIN;

ALTER TABLE "BarisPenggajian" ADD COLUMN IF NOT EXISTS "catatanAlpa" TEXT;

COMMIT;
