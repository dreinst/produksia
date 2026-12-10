-- Aturan Katalog Biaya yang memakai nilai enum baru dari 20261210120000_katalog_biaya (dipisah karena nilai enum yang
-- baru ditambahkan belum boleh dipakai di transaksi yang sama). Hanya CHECK dan indeks; data lama tidak berubah.

-- Item: nama dan satuan terisi, harga tidak negatif
ALTER TABLE "ItemBiaya" ADD CONSTRAINT "ItemBiaya_isian_check" CHECK (
  char_length("nama") BETWEEN 1 AND 150
  AND char_length("satuan") BETWEEN 1 AND 20
  AND "harga" >= 0
);

-- Baris anggaran: kolom salinan item terisi semua atau kosong semua. Bila berisi item, rencana = jumlah × harga satuan
-- (dibulatkan 2 desimal setengah ke atas, sama dengan kali() di src/lib/uang.ts) supaya harga paten tidak bisa
-- dilewati lewat isian rencana.
ALTER TABLE "BarisAnggaranProyek" ADD CONSTRAINT "BarisAnggaranProyek_item_check" CHECK (
  ("itemBiayaId" IS NULL AND "satuan" IS NULL AND "jumlah" IS NULL AND "hargaSatuan" IS NULL)
  OR (
    "itemBiayaId" IS NOT NULL AND "satuan" IS NOT NULL AND "jumlah" > 0 AND "hargaSatuan" >= 0
    AND "rencana" = round("jumlah" * "hargaSatuan", 2)
  )
);

-- Isian wajib per jenis pengajuan, menggantikan CHECK dari 20261208100000_pengajuan_perubahan dengan dua jenis baru
ALTER TABLE "PengajuanPerubahan" DROP CONSTRAINT "PengajuanPerubahan_isian_jenis_check";
ALTER TABLE "PengajuanPerubahan" ADD CONSTRAINT "PengajuanPerubahan_isian_jenis_check" CHECK (
  ("jenis" = 'HARGA_MINIMUM' AND "nilaiLama" IS NOT NULL AND "nilaiBaru" IS NOT NULL AND "nilaiLama" >= 0 AND "nilaiBaru" >= 0 AND "tahun" IS NULL AND "itemBiayaId" IS NULL)
  OR ("jenis" IN ('TUTUP_BUKU', 'BUKA_BUKU') AND "tahun" BETWEEN 2000 AND 2100 AND "barangId" IS NULL AND "itemBiayaId" IS NULL)
  OR ("jenis" = 'HARGA_ITEM_BIAYA' AND "nilaiLama" IS NOT NULL AND "nilaiBaru" IS NOT NULL AND "nilaiLama" >= 0 AND "nilaiBaru" >= 0 AND "tahun" IS NULL AND "barangId" IS NULL)
  OR ("jenis" = 'ITEM_BIAYA_BARU' AND "nilaiLama" IS NULL AND "nilaiBaru" IS NOT NULL AND "nilaiBaru" >= 0 AND "tahun" IS NULL AND "barangId" IS NULL)
);

-- Paling banyak satu pengajuan MENUNGGU per item Katalog Biaya (harga atau verifikasi item baru)
CREATE UNIQUE INDEX "PengajuanPerubahan_menunggu_item_biaya_key" ON "PengajuanPerubahan" ("itemBiayaId")
  WHERE "statusPersetujuan" = 'MENUNGGU' AND "jenis" IN ('HARGA_ITEM_BIAYA', 'ITEM_BIAYA_BARU');
