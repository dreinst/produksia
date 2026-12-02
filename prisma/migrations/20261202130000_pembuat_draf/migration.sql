-- Pembuat draf dokumen berpersetujuan (temuan tinjau T2 no. 10): pemisahan tugas juga memeriksa pembuat, bukan hanya pengaju.
BEGIN;
ALTER TABLE "FakturPenjualan" ADD COLUMN IF NOT EXISTS "dibuatOlehId" TEXT;
ALTER TABLE "FakturPembelian" ADD COLUMN IF NOT EXISTS "dibuatOlehId" TEXT;
ALTER TABLE "DokumenKas" ADD COLUMN IF NOT EXISTS "dibuatOlehId" TEXT;
ALTER TABLE "PenyesuaianPersediaan" ADD COLUMN IF NOT EXISTS "dibuatOlehId" TEXT;
ALTER TABLE "PeminjamanBarang" ADD COLUMN IF NOT EXISTS "dibuatOlehId" TEXT;
ALTER TABLE "LaporanKerusakanBarang" ADD COLUMN IF NOT EXISTS "dibuatOlehId" TEXT;
ALTER TABLE "AsetTetap" ADD COLUMN IF NOT EXISTS "dibuatOlehId" TEXT;
ALTER TABLE "Penggajian" ADD COLUMN IF NOT EXISTS "dibuatOlehId" TEXT;
ALTER TABLE "TalanganMitra" ADD COLUMN IF NOT EXISTS "dibuatOlehId" TEXT;
ALTER TABLE "PembayaranMitra" ADD COLUMN IF NOT EXISTS "dibuatOlehId" TEXT;
COMMIT;
