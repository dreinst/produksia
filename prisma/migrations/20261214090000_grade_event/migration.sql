-- Grade event (src/lib/gradeEvent.ts): margin yang dicari per grade A sampai D, dihitung dari harga jual, dan grade
-- yang ditetapkan ke proyek. Hanya menambah dua tabel; tabel Proyek dan data lama tidak disentuh. Grade proyek sengaja
-- di tabel sendiri, bukan kolom Proyek, supaya tidak ikut terbaca kueri Proyek tanpa select dan tidak menggeser
-- Proyek.diubahPada. Idempoten: aman dijalankan ulang di basis data yang sudah berisi tabel ini (nilai margin yang sudah
-- diubah Pemilik tidak ditimpa).

-- CreateTable
CREATE TABLE IF NOT EXISTS "GradeEvent" (
    "kode" TEXT NOT NULL,
    "margin" DECIMAL(5,2) NOT NULL,
    "diubahOlehId" TEXT,
    "diubahOlehNama" TEXT,
    "diubahPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GradeEvent_pkey" PRIMARY KEY ("kode")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "GradeProyek" (
    "proyekId" TEXT NOT NULL,
    "kode" TEXT NOT NULL,
    "diubahOlehId" TEXT,
    "diubahOlehNama" TEXT,
    "diubahPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GradeProyek_pkey" PRIMARY KEY ("proyekId")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "GradeProyek_kode_idx" ON "GradeProyek"("kode");

-- AddForeignKey dan CHECK, masing-masing hanya bila belum ada
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'GradeProyek_proyekId_fkey') THEN
    ALTER TABLE "GradeProyek" ADD CONSTRAINT "GradeProyek_proyekId_fkey" FOREIGN KEY ("proyekId") REFERENCES "Proyek"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'GradeProyek_kode_fkey') THEN
    ALTER TABLE "GradeProyek" ADD CONSTRAINT "GradeProyek_kode_fkey" FOREIGN KEY ("kode") REFERENCES "GradeEvent"("kode") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  -- Kode grade A sampai D; margin 0 sampai kurang dari 100 (100% membuat harga jual tak terhingga). Dua desimal dijaga tipe kolom.
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'GradeEvent_isian_check') THEN
    ALTER TABLE "GradeEvent" ADD CONSTRAINT "GradeEvent_isian_check" CHECK ("kode" IN ('A', 'B', 'C', 'D') AND "margin" >= 0 AND "margin" < 100);
  END IF;
END $$;

-- Nilai awal acuan (keputusan Andrew 14 Des 2026): A 20%, B 15%, C 10%, D 5%. Baris yang sudah ada tidak diubah.
INSERT INTO "GradeEvent" ("kode", "margin") VALUES
('A', 20),
('B', 15),
('C', 10),
('D', 5)
ON CONFLICT ("kode") DO NOTHING;
