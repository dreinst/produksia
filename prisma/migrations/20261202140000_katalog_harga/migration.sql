-- Katalog harga: kolom katalog di Barang dan KelompokBarang, komponen paket, dan riwayat harga jual.
-- Semua kolom baru nullable atau berbawaan konstan, jadi aman untuk baris yang sudah ada (tanpa tulis ulang tabel).
BEGIN;
-- AlterTable
ALTER TABLE "Barang" ADD COLUMN     "aktif" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "hargaBelumDitetapkan" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "satuanDurasi" TEXT,
ADD COLUMN     "sumber" TEXT,
ADD COLUMN     "urutan" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "KelompokBarang" ADD COLUMN     "aktif" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "urutan" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "KomponenPaketBarang" (
    "id" TEXT NOT NULL,
    "paketId" TEXT NOT NULL,
    "komponenId" TEXT NOT NULL,
    "jumlah" DECIMAL(18,2) NOT NULL DEFAULT 1,
    "urutan" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "KomponenPaketBarang_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RiwayatHargaBarang" (
    "id" TEXT NOT NULL,
    "barangId" TEXT NOT NULL,
    "hargaLama" DECIMAL(18,2),
    "hargaBaru" DECIMAL(18,2) NOT NULL,
    "penggunaId" TEXT,
    "penggunaNama" TEXT NOT NULL,
    "keterangan" TEXT,
    "waktu" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RiwayatHargaBarang_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "KomponenPaketBarang_komponenId_idx" ON "KomponenPaketBarang"("komponenId");

-- CreateIndex
CREATE UNIQUE INDEX "KomponenPaketBarang_paketId_komponenId_key" ON "KomponenPaketBarang"("paketId", "komponenId");

-- CreateIndex
CREATE INDEX "RiwayatHargaBarang_barangId_waktu_idx" ON "RiwayatHargaBarang"("barangId", "waktu");

-- AddForeignKey
ALTER TABLE "KomponenPaketBarang" ADD CONSTRAINT "KomponenPaketBarang_paketId_fkey" FOREIGN KEY ("paketId") REFERENCES "Barang"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KomponenPaketBarang" ADD CONSTRAINT "KomponenPaketBarang_komponenId_fkey" FOREIGN KEY ("komponenId") REFERENCES "Barang"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiwayatHargaBarang" ADD CONSTRAINT "RiwayatHargaBarang_barangId_fkey" FOREIGN KEY ("barangId") REFERENCES "Barang"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Paket tidak boleh memuat dirinya sendiri dan jumlah komponen wajib positif.
ALTER TABLE "KomponenPaketBarang" ADD CONSTRAINT "KomponenPaketBarang_bukan_diri_sendiri" CHECK ("paketId" <> "komponenId");
ALTER TABLE "KomponenPaketBarang" ADD CONSTRAINT "KomponenPaketBarang_jumlah_positif" CHECK ("jumlah" > 0);
COMMIT;
