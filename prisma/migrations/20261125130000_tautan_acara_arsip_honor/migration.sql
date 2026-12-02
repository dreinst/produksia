-- Atomik: gagal di tengah tidak meninggalkan enum, kolom, atau tabel setengah jadi (temuan tinjau T2 no. 5)
BEGIN;

-- Tautan acara dproabsent ke Proyek dan arsip honor crew lama dari dproduction (baca saja, NONAKTIF, tanpa jurnal).
-- Tabel baru saja, aman untuk data yang ada.
-- CreateTable
CREATE TABLE "TautanAcaraAbsen" (
    "absenEventId" INTEGER NOT NULL,
    "proyekId" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "mulai" TIMESTAMP(3),
    "selesai" TIMESTAMP(3),
    "caraCocok" TEXT NOT NULL DEFAULT 'INTEGRASI',
    "catatan" TEXT,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubahPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TautanAcaraAbsen_pkey" PRIMARY KEY ("absenEventId")
);
-- CreateTable
CREATE TABLE "ArsipHonorLama" (
    "id" INTEGER NOT NULL,
    "sumberEventId" INTEGER NOT NULL,
    "sumberCrewId" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NONAKTIF',
    "karyawanId" TEXT,
    "proyekId" TEXT,
    "namaCrew" TEXT NOT NULL,
    "namaEvent" TEXT NOT NULL,
    "klienEvent" TEXT,
    "lokasiEvent" TEXT,
    "tanggalEvent" TIMESTAMP(3),
    "jobdesc" TEXT,
    "honor" DECIMAL(18,2) NOT NULL,
    "dibayar" BOOLEAN NOT NULL,
    "dibayarPada" TIMESTAMP(3),
    "caraTaut" TEXT,
    "diimporPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ArsipHonorLama_pkey" PRIMARY KEY ("id")
);
-- CreateIndex
CREATE INDEX "TautanAcaraAbsen_proyekId_idx" ON "TautanAcaraAbsen"("proyekId");
-- CreateIndex
CREATE INDEX "ArsipHonorLama_karyawanId_idx" ON "ArsipHonorLama"("karyawanId");
-- CreateIndex
CREATE INDEX "ArsipHonorLama_proyekId_idx" ON "ArsipHonorLama"("proyekId");
-- CreateIndex
CREATE INDEX "ArsipHonorLama_sumberEventId_idx" ON "ArsipHonorLama"("sumberEventId");
-- AddForeignKey
ALTER TABLE "TautanAcaraAbsen" ADD CONSTRAINT "TautanAcaraAbsen_proyekId_fkey" FOREIGN KEY ("proyekId") REFERENCES "Proyek"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "ArsipHonorLama" ADD CONSTRAINT "ArsipHonorLama_karyawanId_fkey" FOREIGN KEY ("karyawanId") REFERENCES "Karyawan"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- AddForeignKey
ALTER TABLE "ArsipHonorLama" ADD CONSTRAINT "ArsipHonorLama_proyekId_fkey" FOREIGN KEY ("proyekId") REFERENCES "Proyek"("id") ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
