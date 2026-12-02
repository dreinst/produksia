-- Atomik: gagal di tengah tidak meninggalkan enum, kolom, atau tabel setengah jadi (temuan tinjau T2 no. 5)
BEGIN;

-- Pembatalan Penggajian yang sudah disetujui lewat jurnal pembalik (dokumen dan jurnal asal tetap tersimpan).
-- Aman untuk data yang ada: kolom baru nullable atau berbawaan 0, dan kunci unik baru dibuat sebelum yang lama dibuang.
ALTER TABLE "Penggajian" ADD COLUMN "batalKe" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "dibatalkanOlehNama" TEXT,
ADD COLUMN "dibatalkanPada" TIMESTAMP(3),
ADD COLUMN "jurnalPembalikId" TEXT;

CREATE UNIQUE INDEX "Penggajian_perusahaanId_bulan_batalKe_key" ON "Penggajian"("perusahaanId", "bulan", "batalKe");
DROP INDEX "Penggajian_perusahaanId_bulan_key";

CREATE UNIQUE INDEX "Penggajian_jurnalPembalikId_key" ON "Penggajian"("jurnalPembalikId");

ALTER TABLE "Penggajian" ADD CONSTRAINT "Penggajian_jurnalPembalikId_fkey" FOREIGN KEY ("jurnalPembalikId") REFERENCES "Jurnal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
