-- Katalog Biaya (src/lib/katalogBiaya.ts): item biaya baku dengan harga paten, kategori banyak ke banyak lewat
-- KategoriItemBiaya, riwayat harga, dua jenis pengajuan ke Pemilik, dan salinan item di Baris Anggaran proyek.
-- Hanya menambah enum, tabel, dan kolom opsional; data lama tidak disentuh. CHECK dan indeks unik parsial yang memakai
-- nilai enum baru ada di migrasi berikutnya (20261210120100_katalog_biaya_aturan), karena nilai enum yang baru
-- ditambahkan belum boleh dipakai di transaksi yang sama.

-- CreateEnum
CREATE TYPE "StatusItemBiaya" AS ENUM ('MENUNGGU', 'TERVERIFIKASI', 'DITOLAK');

-- AlterEnum

ALTER TYPE "JenisPengajuanPerubahan" ADD VALUE 'HARGA_ITEM_BIAYA';
ALTER TYPE "JenisPengajuanPerubahan" ADD VALUE 'ITEM_BIAYA_BARU';

-- AlterTable
ALTER TABLE "BarisAnggaranProyek" ADD COLUMN     "hargaSatuan" DECIMAL(18,2),
ADD COLUMN     "itemBiayaId" TEXT,
ADD COLUMN     "jumlah" DECIMAL(18,2),
ADD COLUMN     "satuan" TEXT;

-- AlterTable
ALTER TABLE "PengajuanPerubahan" ADD COLUMN     "itemBiayaId" TEXT;

-- CreateTable
CREATE TABLE "ItemBiaya" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "namaKunci" TEXT NOT NULL,
    "satuan" TEXT NOT NULL,
    "harga" DECIMAL(18,2) NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "status" "StatusItemBiaya" NOT NULL DEFAULT 'TERVERIFIKASI',
    "catatan" TEXT,
    "dibuatOlehId" TEXT,
    "dibuatOleh" TEXT,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubahPada" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ItemBiaya_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KategoriItemBiaya" (
    "kategoriId" TEXT NOT NULL,
    "itemBiayaId" TEXT NOT NULL,

    CONSTRAINT "KategoriItemBiaya_pkey" PRIMARY KEY ("kategoriId","itemBiayaId")
);

-- CreateTable
CREATE TABLE "RiwayatHargaItemBiaya" (
    "id" TEXT NOT NULL,
    "itemBiayaId" TEXT NOT NULL,
    "hargaLama" DECIMAL(18,2),
    "hargaBaru" DECIMAL(18,2) NOT NULL,
    "penggunaId" TEXT,
    "penggunaNama" TEXT NOT NULL,
    "pengajuanId" TEXT,
    "keterangan" TEXT,
    "waktu" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RiwayatHargaItemBiaya_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ItemBiaya_namaKunci_key" ON "ItemBiaya"("namaKunci");

-- CreateIndex
CREATE INDEX "ItemBiaya_status_aktif_idx" ON "ItemBiaya"("status", "aktif");

-- CreateIndex
CREATE INDEX "KategoriItemBiaya_itemBiayaId_idx" ON "KategoriItemBiaya"("itemBiayaId");

-- CreateIndex
CREATE INDEX "RiwayatHargaItemBiaya_itemBiayaId_waktu_idx" ON "RiwayatHargaItemBiaya"("itemBiayaId", "waktu");

-- CreateIndex
CREATE INDEX "RiwayatHargaItemBiaya_pengajuanId_idx" ON "RiwayatHargaItemBiaya"("pengajuanId");

-- CreateIndex
CREATE INDEX "BarisAnggaranProyek_itemBiayaId_idx" ON "BarisAnggaranProyek"("itemBiayaId");

-- CreateIndex
CREATE INDEX "PengajuanPerubahan_itemBiayaId_idx" ON "PengajuanPerubahan"("itemBiayaId");

-- AddForeignKey
ALTER TABLE "KategoriItemBiaya" ADD CONSTRAINT "KategoriItemBiaya_kategoriId_fkey" FOREIGN KEY ("kategoriId") REFERENCES "KategoriAnggaran"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KategoriItemBiaya" ADD CONSTRAINT "KategoriItemBiaya_itemBiayaId_fkey" FOREIGN KEY ("itemBiayaId") REFERENCES "ItemBiaya"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiwayatHargaItemBiaya" ADD CONSTRAINT "RiwayatHargaItemBiaya_itemBiayaId_fkey" FOREIGN KEY ("itemBiayaId") REFERENCES "ItemBiaya"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiwayatHargaItemBiaya" ADD CONSTRAINT "RiwayatHargaItemBiaya_pengajuanId_fkey" FOREIGN KEY ("pengajuanId") REFERENCES "PengajuanPerubahan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarisAnggaranProyek" ADD CONSTRAINT "BarisAnggaranProyek_itemBiayaId_fkey" FOREIGN KEY ("itemBiayaId") REFERENCES "ItemBiaya"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PengajuanPerubahan" ADD CONSTRAINT "PengajuanPerubahan_itemBiayaId_fkey" FOREIGN KEY ("itemBiayaId") REFERENCES "ItemBiaya"("id") ON DELETE SET NULL ON UPDATE CASCADE;
