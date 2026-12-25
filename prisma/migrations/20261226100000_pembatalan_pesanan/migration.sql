CREATE TABLE "PembatalanPesanan" (
    "id" TEXT NOT NULL,
    "nomor" TEXT NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pesananId" TEXT NOT NULL,
    "statusSebelum" "StatusDokumen" NOT NULL,
    "alasan" TEXT NOT NULL,
    "jumlah" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "jurnalId" TEXT,
    "dibuatOlehId" TEXT,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "perusahaanId" TEXT NOT NULL DEFAULT 'utama',

    CONSTRAINT "PembatalanPesanan_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "UangMukaHangus" (
    "id" TEXT NOT NULL,
    "pembatalanId" TEXT NOT NULL,
    "uangMukaId" TEXT NOT NULL,
    "jumlah" DECIMAL(18,2) NOT NULL,

    CONSTRAINT "UangMukaHangus_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PembatalanPesanan_nomor_key" ON "PembatalanPesanan"("nomor");

CREATE UNIQUE INDEX "PembatalanPesanan_pesananId_key" ON "PembatalanPesanan"("pesananId");

CREATE UNIQUE INDEX "PembatalanPesanan_jurnalId_key" ON "PembatalanPesanan"("jurnalId");

CREATE INDEX "PembatalanPesanan_tanggal_idx" ON "PembatalanPesanan"("tanggal");

CREATE INDEX "PembatalanPesanan_perusahaanId_idx" ON "PembatalanPesanan"("perusahaanId");

CREATE INDEX "PembatalanPesanan_dibuatOlehId_idx" ON "PembatalanPesanan"("dibuatOlehId");

CREATE UNIQUE INDEX "UangMukaHangus_uangMukaId_key" ON "UangMukaHangus"("uangMukaId");

CREATE INDEX "UangMukaHangus_pembatalanId_idx" ON "UangMukaHangus"("pembatalanId");

ALTER TABLE "PembatalanPesanan" ADD CONSTRAINT "PembatalanPesanan_pesananId_fkey" FOREIGN KEY ("pesananId") REFERENCES "PesananPenjualan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PembatalanPesanan" ADD CONSTRAINT "PembatalanPesanan_jurnalId_fkey" FOREIGN KEY ("jurnalId") REFERENCES "Jurnal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PembatalanPesanan" ADD CONSTRAINT "PembatalanPesanan_dibuatOlehId_fkey" FOREIGN KEY ("dibuatOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PembatalanPesanan" ADD CONSTRAINT "PembatalanPesanan_perusahaanId_fkey" FOREIGN KEY ("perusahaanId") REFERENCES "Perusahaan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "UangMukaHangus" ADD CONSTRAINT "UangMukaHangus_pembatalanId_fkey" FOREIGN KEY ("pembatalanId") REFERENCES "PembatalanPesanan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "UangMukaHangus" ADD CONSTRAINT "UangMukaHangus_uangMukaId_fkey" FOREIGN KEY ("uangMukaId") REFERENCES "UangMukaPelanggan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PembatalanPesanan" ADD CONSTRAINT "PembatalanPesanan_jumlah_tidak_negatif" CHECK ("jumlah" >= 0);
ALTER TABLE "UangMukaHangus" ADD CONSTRAINT "UangMukaHangus_jumlah_positif" CHECK ("jumlah" > 0);
