-- Atomik: gagal di tengah tidak meninggalkan enum, kolom, atau tabel setengah jadi (temuan tinjau T2 no. 5)
BEGIN;

-- Kolom identitas, pajak, kontak, rekening, dan kunci absen untuk Karyawan (brief integrasi). Semua kolom baru nullable
-- atau berbawaan, jadi aman untuk baris yang ada.
CREATE TYPE "JenisKaryawan" AS ENUM ('INHOUSE', 'FREELANCE');

ALTER TABLE "Karyawan" ADD COLUMN "absenUserId" INTEGER,
ADD COLUMN "bankAtasNama" TEXT,
ADD COLUMN "bankNama" TEXT,
ADD COLUMN "bankRekening" TEXT,
ADD COLUMN "diubahPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN "jenis" "JenisKaryawan" NOT NULL DEFAULT 'INHOUSE',
ADD COLUMN "nik" TEXT,
ADD COLUMN "npwp" TEXT,
ADD COLUMN "statusPtkp" TEXT,
ADD COLUMN "telepon" TEXT;

CREATE UNIQUE INDEX "Karyawan_absenUserId_key" ON "Karyawan"("absenUserId");

COMMIT;
