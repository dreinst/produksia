-- Pengajuan ubah nama, satuan, dan status aktif item Katalog Biaya dari selain Pemilik/Superadmin. Nilai enum baru
-- dipakai CHECK dan indeks di 20261210130100_katalog_biaya_ubah_item_aturan (tidak boleh di transaksi yang sama).
ALTER TYPE "JenisPengajuanPerubahan" ADD VALUE 'NAMA_ITEM_BIAYA';
ALTER TYPE "JenisPengajuanPerubahan" ADD VALUE 'SATUAN_ITEM_BIAYA';
ALTER TYPE "JenisPengajuanPerubahan" ADD VALUE 'AKTIF_ITEM_BIAYA';

ALTER TABLE "PengajuanPerubahan" ADD COLUMN "teksLama" TEXT,
ADD COLUMN "teksBaru" TEXT;
