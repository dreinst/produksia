-- Rancangan acuan event berbentuk tabel RAB (src/lib/tabelRab.ts): contoh RAB acara lama, bagian, Management Fee, dan PPN.
-- Hanya menambah: satu tabel baru, kolom boleh kosong, dan kolom berbawaan. Kode sebelum migrasi ini tetap jalan, dan
-- rancangan yang sudah ada tetap berbentuk lama (tabel NULL). Idempoten: aman dijalankan ulang.

-- CreateTable
CREATE TABLE IF NOT EXISTS "ContohRab" (
    "kunci" TEXT NOT NULL,
    "jenis" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "tanggal" TEXT,
    "peserta" INTEGER,
    "hari" INTEGER,
    "titik" INTEGER,
    "jumlahBarang" INTEGER NOT NULL,
    "barangBerNet" INTEGER NOT NULL,
    "ditahan" BOOLEAN NOT NULL DEFAULT false,
    "tanda" TEXT,
    "urut" INTEGER NOT NULL DEFAULT 0,
    "isi" JSONB NOT NULL,
    "sidik" TEXT NOT NULL,
    "diimporPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContohRab_pkey" PRIMARY KEY ("kunci")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ContohRab_jenis_idx" ON "ContohRab"("jenis");

-- AlterTable
ALTER TABLE "RancanganEvent" ADD COLUMN IF NOT EXISTS "tabel" JSONB;
ALTER TABLE "RancanganEvent" ADD COLUMN IF NOT EXISTS "feePersen" DECIMAL(5,2) NOT NULL DEFAULT 10;
ALTER TABLE "RancanganEvent" ADD COLUMN IF NOT EXISTS "ppnPersen" DECIMAL(5,2) NOT NULL DEFAULT 11;

-- AlterTable
ALTER TABLE "PersetujuanRancangan" ADD COLUMN IF NOT EXISTS "tabel" JSONB;
ALTER TABLE "PersetujuanRancangan" ADD COLUMN IF NOT EXISTS "feePersen" DECIMAL(5,2);
ALTER TABLE "PersetujuanRancangan" ADD COLUMN IF NOT EXISTS "ppnPersen" DECIMAL(5,2);
ALTER TABLE "PersetujuanRancangan" ADD COLUMN IF NOT EXISTS "totalFee" DECIMAL(18,2);
ALTER TABLE "PersetujuanRancangan" ADD COLUMN IF NOT EXISTS "totalPpn" DECIMAL(18,2);

-- AddForeignKey dan CHECK, masing-masing hanya bila belum ada
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ContohRab_jenis_fkey') THEN
    ALTER TABLE "ContohRab" ADD CONSTRAINT "ContohRab_jenis_fkey" FOREIGN KEY ("jenis") REFERENCES "AcuanEvent"("jenis") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RancanganEvent_persen_check') THEN
    ALTER TABLE "RancanganEvent" ADD CONSTRAINT "RancanganEvent_persen_check" CHECK ("feePersen" >= 0 AND "feePersen" <= 100 AND "ppnPersen" >= 0 AND "ppnPersen" <= 100);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'PersetujuanRancangan_tabel_check') THEN
    ALTER TABLE "PersetujuanRancangan" ADD CONSTRAINT "PersetujuanRancangan_tabel_check" CHECK ("tabel" IS NULL OR ("feePersen" IS NOT NULL AND "ppnPersen" IS NOT NULL AND "totalFee" >= 0 AND "totalPpn" >= 0));
  END IF;
END $$;
