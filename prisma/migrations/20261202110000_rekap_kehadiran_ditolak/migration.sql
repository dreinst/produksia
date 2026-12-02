-- Rekap kehadiran yang ditolak 409, untuk ditampilkan di halaman Penggajian.
BEGIN;

CREATE TABLE IF NOT EXISTS "RekapKehadiranDitolak" (
    "id" TEXT NOT NULL,
    "absenEventId" INTEGER NOT NULL,
    "versi" INTEGER NOT NULL,
    "hashIsi" TEXT NOT NULL,
    "alasan" TEXT NOT NULL,
    "jumlahCrew" INTEGER NOT NULL,
    "totalUpah" DECIMAL(18,2) NOT NULL,
    "pertamaPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "terakhirPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "jumlahKirim" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "RekapKehadiranDitolak_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "RekapKehadiranDitolak_absenEventId_versi_hashIsi_key" ON "RekapKehadiranDitolak"("absenEventId", "versi", "hashIsi");
CREATE INDEX IF NOT EXISTS "RekapKehadiranDitolak_terakhirPada_idx" ON "RekapKehadiranDitolak"("terakhirPada");

COMMIT;
