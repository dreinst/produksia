-- Acuan RAB per jenis event (src/lib/acuanEvent.ts), rancangan RAB yang disusun darinya, dan barang per pemasok menurut
-- RAB (src/lib/barangPemasok.ts). Hanya menambah tiga tabel; tabel lama tidak diubah. Idempoten: aman dijalankan ulang.
-- Isinya dimuat terpisah lewat skrip/impor-acuan-event.ts, tidak lewat migrasi, karena memuat harga asli.

-- CreateTable
CREATE TABLE IF NOT EXISTS "AcuanEvent" (
    "jenis" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "jumlahContoh" INTEGER NOT NULL,
    "contohDenganNet" INTEGER NOT NULL,
    "isi" JSONB NOT NULL,
    "sidik" TEXT NOT NULL,
    "diimporPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AcuanEvent_pkey" PRIMARY KEY ("jenis")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "RancanganEvent" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "jenis" TEXT NOT NULL,
    "peserta" INTEGER NOT NULL,
    "hari" INTEGER NOT NULL,
    "titik" INTEGER NOT NULL,
    "tanggalAcara" DATE,
    "dasarHarga" TEXT NOT NULL DEFAULT 'median',
    "gradeKode" TEXT,
    "butir" JSONB NOT NULL,
    "versi" INTEGER NOT NULL DEFAULT 1,
    "perusahaanId" TEXT NOT NULL,
    "proyekId" TEXT,
    "diterapkanPada" TIMESTAMP(3),
    "diterapkanOlehNama" TEXT,
    "dibuatOlehId" TEXT,
    "dibuatOlehNama" TEXT NOT NULL,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubahPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RancanganEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "BarangPemasok" (
    "id" TEXT NOT NULL,
    "pemasokId" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "kategori" TEXT NOT NULL,
    "satuan" TEXT,
    "jumlah" DECIMAL(18,2),
    "netSatuan" DECIMAL(18,2),
    "net" DECIMAL(18,2),
    "namaAcara" TEXT NOT NULL,
    "proyekId" TEXT,
    "barisAnggaranId" TEXT,
    "kunciSumber" TEXT NOT NULL,
    "tertulisDiRab" TEXT,
    "bersama" BOOLEAN NOT NULL DEFAULT false,
    "perluDicek" BOOLEAN NOT NULL DEFAULT false,
    "diimporPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BarangPemasok_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RancanganEvent_perusahaanId_idx" ON "RancanganEvent"("perusahaanId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RancanganEvent_proyekId_idx" ON "RancanganEvent"("proyekId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BarangPemasok_proyekId_idx" ON "BarangPemasok"("proyekId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BarangPemasok_barisAnggaranId_idx" ON "BarangPemasok"("barisAnggaranId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "BarangPemasok_pemasokId_kunciSumber_key" ON "BarangPemasok"("pemasokId", "kunciSumber");

-- AddForeignKey dan CHECK, masing-masing hanya bila belum ada
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RancanganEvent_jenis_fkey') THEN
    ALTER TABLE "RancanganEvent" ADD CONSTRAINT "RancanganEvent_jenis_fkey" FOREIGN KEY ("jenis") REFERENCES "AcuanEvent"("jenis") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RancanganEvent_gradeKode_fkey') THEN
    ALTER TABLE "RancanganEvent" ADD CONSTRAINT "RancanganEvent_gradeKode_fkey" FOREIGN KEY ("gradeKode") REFERENCES "GradeEvent"("kode") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RancanganEvent_perusahaanId_fkey') THEN
    ALTER TABLE "RancanganEvent" ADD CONSTRAINT "RancanganEvent_perusahaanId_fkey" FOREIGN KEY ("perusahaanId") REFERENCES "Perusahaan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RancanganEvent_proyekId_fkey') THEN
    ALTER TABLE "RancanganEvent" ADD CONSTRAINT "RancanganEvent_proyekId_fkey" FOREIGN KEY ("proyekId") REFERENCES "Proyek"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BarangPemasok_pemasokId_fkey') THEN
    ALTER TABLE "BarangPemasok" ADD CONSTRAINT "BarangPemasok_pemasokId_fkey" FOREIGN KEY ("pemasokId") REFERENCES "Pemasok"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BarangPemasok_proyekId_fkey') THEN
    ALTER TABLE "BarangPemasok" ADD CONSTRAINT "BarangPemasok_proyekId_fkey" FOREIGN KEY ("proyekId") REFERENCES "Proyek"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BarangPemasok_barisAnggaranId_fkey') THEN
    ALTER TABLE "BarangPemasok" ADD CONSTRAINT "BarangPemasok_barisAnggaranId_fkey" FOREIGN KEY ("barisAnggaranId") REFERENCES "BarisAnggaranProyek"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RancanganEvent_isian_check') THEN
    ALTER TABLE "RancanganEvent" ADD CONSTRAINT "RancanganEvent_isian_check" CHECK ("peserta" >= 0 AND "hari" >= 1 AND "titik" >= 0 AND "dasarHarga" IN ('terendah', 'median', 'tertinggi') AND jsonb_typeof("butir") = 'array');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BarangPemasok_angka_check') THEN
    ALTER TABLE "BarangPemasok" ADD CONSTRAINT "BarangPemasok_angka_check" CHECK (("jumlah" IS NULL OR "jumlah" >= 0) AND ("netSatuan" IS NULL OR "netSatuan" >= 0) AND ("net" IS NULL OR "net" >= 0));
  END IF;
END $$;
