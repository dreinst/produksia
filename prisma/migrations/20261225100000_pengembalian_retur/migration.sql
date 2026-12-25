CREATE TABLE "PengembalianReturPenjualan" (
    "id" TEXT NOT NULL,
    "nomor" TEXT NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "returId" TEXT NOT NULL,
    "fakturId" TEXT NOT NULL,
    "akunId" TEXT NOT NULL,
    "jumlah" DECIMAL(18,2) NOT NULL,
    "catatan" TEXT,
    "jurnalId" TEXT,
    "statusPersetujuan" "StatusPersetujuan" NOT NULL DEFAULT 'DRAFT',
    "diajukanOlehId" TEXT,
    "diajukanPada" TIMESTAMP(3),
    "disetujuiOlehId" TEXT,
    "disetujuiPada" TIMESTAMP(3),
    "ditolakOlehId" TEXT,
    "ditolakPada" TIMESTAMP(3),
    "catatanPenolakan" TEXT,
    "perusahaanId" TEXT NOT NULL DEFAULT 'utama',

    CONSTRAINT "PengembalianReturPenjualan_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PengembalianReturPembelian" (
    "id" TEXT NOT NULL,
    "nomor" TEXT NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "returId" TEXT NOT NULL,
    "fakturId" TEXT NOT NULL,
    "akunId" TEXT NOT NULL,
    "jumlah" DECIMAL(18,2) NOT NULL,
    "catatan" TEXT,
    "jurnalId" TEXT,
    "statusPersetujuan" "StatusPersetujuan" NOT NULL DEFAULT 'DRAFT',
    "diajukanOlehId" TEXT,
    "diajukanPada" TIMESTAMP(3),
    "disetujuiOlehId" TEXT,
    "disetujuiPada" TIMESTAMP(3),
    "ditolakOlehId" TEXT,
    "ditolakPada" TIMESTAMP(3),
    "catatanPenolakan" TEXT,
    "perusahaanId" TEXT NOT NULL DEFAULT 'utama',

    CONSTRAINT "PengembalianReturPembelian_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PengembalianReturPenjualan_nomor_key" ON "PengembalianReturPenjualan"("nomor");

CREATE UNIQUE INDEX "PengembalianReturPenjualan_jurnalId_key" ON "PengembalianReturPenjualan"("jurnalId");

CREATE INDEX "PengembalianReturPenjualan_returId_idx" ON "PengembalianReturPenjualan"("returId");

CREATE INDEX "PengembalianReturPenjualan_fakturId_idx" ON "PengembalianReturPenjualan"("fakturId");

CREATE INDEX "PengembalianReturPenjualan_akunId_idx" ON "PengembalianReturPenjualan"("akunId");

CREATE INDEX "PengembalianReturPenjualan_tanggal_idx" ON "PengembalianReturPenjualan"("tanggal");

CREATE INDEX "PengembalianReturPenjualan_statusPersetujuan_idx" ON "PengembalianReturPenjualan"("statusPersetujuan");

CREATE INDEX "PengembalianReturPenjualan_perusahaanId_idx" ON "PengembalianReturPenjualan"("perusahaanId");

CREATE UNIQUE INDEX "PengembalianReturPembelian_nomor_key" ON "PengembalianReturPembelian"("nomor");

CREATE UNIQUE INDEX "PengembalianReturPembelian_jurnalId_key" ON "PengembalianReturPembelian"("jurnalId");

CREATE INDEX "PengembalianReturPembelian_returId_idx" ON "PengembalianReturPembelian"("returId");

CREATE INDEX "PengembalianReturPembelian_fakturId_idx" ON "PengembalianReturPembelian"("fakturId");

CREATE INDEX "PengembalianReturPembelian_akunId_idx" ON "PengembalianReturPembelian"("akunId");

CREATE INDEX "PengembalianReturPembelian_tanggal_idx" ON "PengembalianReturPembelian"("tanggal");

CREATE INDEX "PengembalianReturPembelian_statusPersetujuan_idx" ON "PengembalianReturPembelian"("statusPersetujuan");

CREATE INDEX "PengembalianReturPembelian_perusahaanId_idx" ON "PengembalianReturPembelian"("perusahaanId");

ALTER TABLE "PengembalianReturPenjualan" ADD CONSTRAINT "PengembalianReturPenjualan_returId_fkey" FOREIGN KEY ("returId") REFERENCES "ReturPenjualan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PengembalianReturPenjualan" ADD CONSTRAINT "PengembalianReturPenjualan_fakturId_fkey" FOREIGN KEY ("fakturId") REFERENCES "FakturPenjualan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PengembalianReturPenjualan" ADD CONSTRAINT "PengembalianReturPenjualan_akunId_fkey" FOREIGN KEY ("akunId") REFERENCES "Akun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PengembalianReturPenjualan" ADD CONSTRAINT "PengembalianReturPenjualan_jurnalId_fkey" FOREIGN KEY ("jurnalId") REFERENCES "Jurnal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PengembalianReturPenjualan" ADD CONSTRAINT "PengembalianReturPenjualan_diajukanOlehId_fkey" FOREIGN KEY ("diajukanOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PengembalianReturPenjualan" ADD CONSTRAINT "PengembalianReturPenjualan_disetujuiOlehId_fkey" FOREIGN KEY ("disetujuiOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PengembalianReturPenjualan" ADD CONSTRAINT "PengembalianReturPenjualan_ditolakOlehId_fkey" FOREIGN KEY ("ditolakOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PengembalianReturPenjualan" ADD CONSTRAINT "PengembalianReturPenjualan_perusahaanId_fkey" FOREIGN KEY ("perusahaanId") REFERENCES "Perusahaan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PengembalianReturPembelian" ADD CONSTRAINT "PengembalianReturPembelian_returId_fkey" FOREIGN KEY ("returId") REFERENCES "ReturPembelian"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PengembalianReturPembelian" ADD CONSTRAINT "PengembalianReturPembelian_fakturId_fkey" FOREIGN KEY ("fakturId") REFERENCES "FakturPembelian"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PengembalianReturPembelian" ADD CONSTRAINT "PengembalianReturPembelian_akunId_fkey" FOREIGN KEY ("akunId") REFERENCES "Akun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PengembalianReturPembelian" ADD CONSTRAINT "PengembalianReturPembelian_jurnalId_fkey" FOREIGN KEY ("jurnalId") REFERENCES "Jurnal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PengembalianReturPembelian" ADD CONSTRAINT "PengembalianReturPembelian_diajukanOlehId_fkey" FOREIGN KEY ("diajukanOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PengembalianReturPembelian" ADD CONSTRAINT "PengembalianReturPembelian_disetujuiOlehId_fkey" FOREIGN KEY ("disetujuiOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PengembalianReturPembelian" ADD CONSTRAINT "PengembalianReturPembelian_ditolakOlehId_fkey" FOREIGN KEY ("ditolakOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PengembalianReturPembelian" ADD CONSTRAINT "PengembalianReturPembelian_perusahaanId_fkey" FOREIGN KEY ("perusahaanId") REFERENCES "Perusahaan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE "PengembalianReturPenjualan" ADD CONSTRAINT "PengembalianReturPenjualan_jumlah_positif" CHECK ("jumlah" > 0);
ALTER TABLE "PengembalianReturPembelian" ADD CONSTRAINT "PengembalianReturPembelian_jumlah_positif" CHECK ("jumlah" > 0);
