-- Aturan untuk tiga jenis pengajuan item Katalog Biaya dari 20261210130000_katalog_biaya_ubah_item. Hanya CHECK dan
-- indeks; data lama tidak berubah (kolom teks baru masih kosong untuk semua pengajuan lama).

-- Isian wajib per jenis, menggantikan CHECK dari 20261210120100_katalog_biaya_aturan. Jenis lama tidak memakai kolom
-- teks; jenis baru memakai teks dan tidak memakai nilai uang.
ALTER TABLE "PengajuanPerubahan" DROP CONSTRAINT "PengajuanPerubahan_isian_jenis_check";
ALTER TABLE "PengajuanPerubahan" ADD CONSTRAINT "PengajuanPerubahan_isian_jenis_check" CHECK (
  ("jenis" = 'HARGA_MINIMUM' AND "nilaiLama" IS NOT NULL AND "nilaiBaru" IS NOT NULL AND "nilaiLama" >= 0 AND "nilaiBaru" >= 0 AND "tahun" IS NULL AND "itemBiayaId" IS NULL AND "teksLama" IS NULL AND "teksBaru" IS NULL)
  OR ("jenis" IN ('TUTUP_BUKU', 'BUKA_BUKU') AND "tahun" BETWEEN 2000 AND 2100 AND "barangId" IS NULL AND "itemBiayaId" IS NULL AND "teksLama" IS NULL AND "teksBaru" IS NULL)
  OR ("jenis" = 'HARGA_ITEM_BIAYA' AND "nilaiLama" IS NOT NULL AND "nilaiBaru" IS NOT NULL AND "nilaiLama" >= 0 AND "nilaiBaru" >= 0 AND "tahun" IS NULL AND "barangId" IS NULL AND "teksLama" IS NULL AND "teksBaru" IS NULL)
  OR ("jenis" = 'ITEM_BIAYA_BARU' AND "nilaiLama" IS NULL AND "nilaiBaru" IS NOT NULL AND "nilaiBaru" >= 0 AND "tahun" IS NULL AND "barangId" IS NULL AND "teksLama" IS NULL AND "teksBaru" IS NULL)
  OR ("jenis" IN ('NAMA_ITEM_BIAYA', 'SATUAN_ITEM_BIAYA') AND "nilaiLama" IS NULL AND "nilaiBaru" IS NULL AND "tahun" IS NULL AND "barangId" IS NULL
      AND char_length("teksLama") BETWEEN 1 AND 150 AND char_length("teksBaru") BETWEEN 1 AND 150 AND "teksLama" <> "teksBaru")
  OR ("jenis" = 'AKTIF_ITEM_BIAYA' AND "nilaiLama" IS NULL AND "nilaiBaru" IS NULL AND "tahun" IS NULL AND "barangId" IS NULL
      AND "teksLama" IN ('aktif', 'nonaktif') AND "teksBaru" IN ('aktif', 'nonaktif') AND "teksLama" <> "teksBaru")
);

-- Satu pengajuan MENUNGGU per item per jenis perubahan (sebelumnya satu per item untuk harga dan item baru)
DROP INDEX "PengajuanPerubahan_menunggu_item_biaya_key";
CREATE UNIQUE INDEX "PengajuanPerubahan_menunggu_item_biaya_key" ON "PengajuanPerubahan" ("itemBiayaId", "jenis")
  WHERE "statusPersetujuan" = 'MENUNGGU'
    AND "jenis" IN ('HARGA_ITEM_BIAYA', 'ITEM_BIAYA_BARU', 'NAMA_ITEM_BIAYA', 'SATUAN_ITEM_BIAYA', 'AKTIF_ITEM_BIAYA');
