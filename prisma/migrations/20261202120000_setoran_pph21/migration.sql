-- Dokumen Setoran PPh 21 (keputusan user sesudah tahap 2 no. 4).
BEGIN;

-- CreateTable
CREATE TABLE "SetoranPph21" (
    "id" TEXT NOT NULL,
    "nomor" TEXT NOT NULL,
    "perusahaanId" TEXT NOT NULL DEFAULT 'utama',
    "masaPajak" TEXT NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL,
    "akunKasId" TEXT NOT NULL,
    "jumlah" DECIMAL(18,2) NOT NULL,
    "ntpn" TEXT,
    "bukti" TEXT,
    "keterangan" TEXT,
    "jurnalId" TEXT,
    "dibuatOlehId" TEXT,
    "dibuatOlehNama" TEXT NOT NULL,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "statusPersetujuan" "StatusPersetujuan" NOT NULL DEFAULT 'DRAFT',
    "diajukanOlehId" TEXT,
    "diajukanPada" TIMESTAMP(3),
    "disetujuiOlehId" TEXT,
    "disetujuiPada" TIMESTAMP(3),
    "ditolakOlehId" TEXT,
    "ditolakPada" TIMESTAMP(3),
    "catatanPenolakan" TEXT,
    "dibatalkanPada" TIMESTAMP(3),
    "dibatalkanOlehNama" TEXT,
    "jurnalPembalikId" TEXT,

    CONSTRAINT "SetoranPph21_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SetoranPph21_nomor_key" ON "SetoranPph21"("nomor");

-- CreateIndex
CREATE UNIQUE INDEX "SetoranPph21_jurnalId_key" ON "SetoranPph21"("jurnalId");

-- CreateIndex
CREATE UNIQUE INDEX "SetoranPph21_jurnalPembalikId_key" ON "SetoranPph21"("jurnalPembalikId");

-- CreateIndex
CREATE INDEX "SetoranPph21_perusahaanId_masaPajak_idx" ON "SetoranPph21"("perusahaanId", "masaPajak");

-- CreateIndex
CREATE INDEX "SetoranPph21_statusPersetujuan_idx" ON "SetoranPph21"("statusPersetujuan");

-- AddForeignKey
ALTER TABLE "SetoranPph21" ADD CONSTRAINT "SetoranPph21_perusahaanId_fkey" FOREIGN KEY ("perusahaanId") REFERENCES "Perusahaan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SetoranPph21" ADD CONSTRAINT "SetoranPph21_akunKasId_fkey" FOREIGN KEY ("akunKasId") REFERENCES "Akun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SetoranPph21" ADD CONSTRAINT "SetoranPph21_jurnalId_fkey" FOREIGN KEY ("jurnalId") REFERENCES "Jurnal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SetoranPph21" ADD CONSTRAINT "SetoranPph21_diajukanOlehId_fkey" FOREIGN KEY ("diajukanOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SetoranPph21" ADD CONSTRAINT "SetoranPph21_disetujuiOlehId_fkey" FOREIGN KEY ("disetujuiOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SetoranPph21" ADD CONSTRAINT "SetoranPph21_ditolakOlehId_fkey" FOREIGN KEY ("ditolakOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SetoranPph21" ADD CONSTRAINT "SetoranPph21_jurnalPembalikId_fkey" FOREIGN KEY ("jurnalPembalikId") REFERENCES "Jurnal"("id") ON DELETE SET NULL ON UPDATE CASCADE;


COMMIT;
