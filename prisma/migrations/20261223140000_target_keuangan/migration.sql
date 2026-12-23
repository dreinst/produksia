CREATE TABLE "TargetKeuangan" (
 "id" TEXT NOT NULL PRIMARY KEY, "lingkup" TEXT NOT NULL, "perusahaanId" TEXT REFERENCES "Perusahaan"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "tahun" INTEGER NOT NULL CHECK ("tahun" BETWEEN 2000 AND 2200), "periode" TEXT NOT NULL CHECK ("periode" IN ('BULAN','KUARTAL','TAHUN')),
 "nomorPeriode" INTEGER NOT NULL, "dasar" TEXT NOT NULL CHECK ("dasar" IN ('PROYEK','BERSIH')),
 "laba" DECIMAL(18,2) NOT NULL CHECK ("laba" >= 0), "margin" DECIMAL(5,2) NOT NULL CHECK ("margin" >= 0 AND "margin" < 100),
 "batasKas" DECIMAL(18,2) NOT NULL CHECK ("batasKas" >= 0), "revisi" INTEGER NOT NULL DEFAULT 1, "diubahPada" TIMESTAMP(3) NOT NULL,
 CHECK (("lingkup" = 'semua' AND "perusahaanId" IS NULL) OR ("perusahaanId" IS NOT NULL AND "lingkup" = "perusahaanId")),
 CHECK (("periode" = 'BULAN' AND "nomorPeriode" BETWEEN 1 AND 12) OR ("periode" = 'KUARTAL' AND "nomorPeriode" BETWEEN 1 AND 4) OR ("periode" = 'TAHUN' AND "nomorPeriode" = 1))
);
CREATE UNIQUE INDEX "TargetKeuangan_lingkup_tahun_periode_nomorPeriode_dasar_key" ON "TargetKeuangan"("lingkup","tahun","periode","nomorPeriode","dasar");
