-- Katalog harga: tanda titipan klien dan keterangan sumber di Barang.
-- Kolom berbawaan konstan dan nullable, jadi aman untuk baris yang sudah ada.
BEGIN;
-- AlterTable
ALTER TABLE "Barang" ADD COLUMN     "keteranganSumber" TEXT,
ADD COLUMN     "titipanKlien" BOOLEAN NOT NULL DEFAULT false;
COMMIT;
