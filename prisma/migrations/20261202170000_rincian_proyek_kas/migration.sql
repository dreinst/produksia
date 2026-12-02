-- Rincian Kas Keluar per proyek (tahap 3): satu pembayaran dibagi ke beberapa proyek, tiap rincian menjadi satu baris
-- jurnal akun lawan berproyek. Tabel baru, tidak menyentuh data yang ada.
BEGIN;
-- CreateTable
CREATE TABLE IF NOT EXISTS "RincianProyekDokumenKas" (
    "id" TEXT NOT NULL,
    "dokumenKasId" TEXT NOT NULL,
    "proyekId" TEXT,
    "jumlah" DECIMAL(18,2) NOT NULL,
    "keterangan" TEXT,
    "urutan" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "RincianProyekDokumenKas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RincianProyekDokumenKas_dokumenKasId_idx" ON "RincianProyekDokumenKas"("dokumenKasId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RincianProyekDokumenKas_proyekId_idx" ON "RincianProyekDokumenKas"("proyekId");

-- AddForeignKey
ALTER TABLE "RincianProyekDokumenKas" ADD CONSTRAINT "RincianProyekDokumenKas_dokumenKasId_fkey" FOREIGN KEY ("dokumenKasId") REFERENCES "DokumenKas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RincianProyekDokumenKas" ADD CONSTRAINT "RincianProyekDokumenKas_proyekId_fkey" FOREIGN KEY ("proyekId") REFERENCES "Proyek"("id") ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
