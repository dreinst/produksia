-- Pengajuan perubahan ke Pemilik: Harga Minimum barang dan tutup/buka tahun buku oleh selain Pemilik/Superadmin
-- baru berlaku setelah disetujui (model PengajuanPerubahan, src/lib/pengajuanPerubahan.ts). Tabel baru, data lama tidak disentuh.

-- CreateEnum
CREATE TYPE "JenisPengajuanPerubahan" AS ENUM ('HARGA_MINIMUM', 'TUTUP_BUKU', 'BUKA_BUKU');

-- CreateTable
CREATE TABLE "PengajuanPerubahan" (
    "id" TEXT NOT NULL,
    "nomor" TEXT NOT NULL,
    "jenis" "JenisPengajuanPerubahan" NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "barangId" TEXT,
    "sasaran" TEXT NOT NULL,
    "tahun" INTEGER,
    "nilaiLama" DECIMAL(18,2),
    "nilaiBaru" DECIMAL(18,2),
    "perusahaanId" TEXT NOT NULL DEFAULT 'utama',
    "statusPersetujuan" "StatusPersetujuan" NOT NULL DEFAULT 'MENUNGGU',
    "dibuatOlehId" TEXT,
    "diajukanOlehId" TEXT,
    "diajukanPada" TIMESTAMP(3),
    "disetujuiOlehId" TEXT,
    "disetujuiPada" TIMESTAMP(3),
    "ditolakOlehId" TEXT,
    "ditolakPada" TIMESTAMP(3),
    "catatanPenolakan" TEXT,

    CONSTRAINT "PengajuanPerubahan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PengajuanPerubahan_nomor_key" ON "PengajuanPerubahan"("nomor");

-- CreateIndex
CREATE INDEX "PengajuanPerubahan_statusPersetujuan_tanggal_idx" ON "PengajuanPerubahan"("statusPersetujuan", "tanggal");

-- CreateIndex
CREATE INDEX "PengajuanPerubahan_barangId_idx" ON "PengajuanPerubahan"("barangId");

-- CreateIndex
CREATE INDEX "PengajuanPerubahan_perusahaanId_idx" ON "PengajuanPerubahan"("perusahaanId");

-- CreateIndex
CREATE INDEX "PengajuanPerubahan_diajukanOlehId_idx" ON "PengajuanPerubahan"("diajukanOlehId");

-- CreateIndex
CREATE INDEX "PengajuanPerubahan_disetujuiOlehId_idx" ON "PengajuanPerubahan"("disetujuiOlehId");

-- CreateIndex
CREATE INDEX "PengajuanPerubahan_ditolakOlehId_idx" ON "PengajuanPerubahan"("ditolakOlehId");

-- AddForeignKey
ALTER TABLE "PengajuanPerubahan" ADD CONSTRAINT "PengajuanPerubahan_barangId_fkey" FOREIGN KEY ("barangId") REFERENCES "Barang"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PengajuanPerubahan" ADD CONSTRAINT "PengajuanPerubahan_perusahaanId_fkey" FOREIGN KEY ("perusahaanId") REFERENCES "Perusahaan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PengajuanPerubahan" ADD CONSTRAINT "PengajuanPerubahan_diajukanOlehId_fkey" FOREIGN KEY ("diajukanOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PengajuanPerubahan" ADD CONSTRAINT "PengajuanPerubahan_disetujuiOlehId_fkey" FOREIGN KEY ("disetujuiOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PengajuanPerubahan" ADD CONSTRAINT "PengajuanPerubahan_ditolakOlehId_fkey" FOREIGN KEY ("ditolakOlehId") REFERENCES "Pengguna"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Isian wajib per jenis: Harga Minimum butuh nilai lama dan baru (tidak negatif), tahun buku butuh tahun
ALTER TABLE "PengajuanPerubahan" ADD CONSTRAINT "PengajuanPerubahan_isian_jenis_check" CHECK (
  ("jenis" = 'HARGA_MINIMUM' AND "nilaiLama" IS NOT NULL AND "nilaiBaru" IS NOT NULL AND "nilaiLama" >= 0 AND "nilaiBaru" >= 0 AND "tahun" IS NULL)
  OR ("jenis" IN ('TUTUP_BUKU', 'BUKA_BUKU') AND "tahun" BETWEEN 2000 AND 2100 AND "barangId" IS NULL)
);

-- Pengajuan ganda: paling banyak satu MENUNGGU per barang (Harga Minimum) dan satu MENUNGGU per tahun buku (tutup atau
-- buka). Prisma tidak mengenal indeks unik bersyarat, jadi ditulis di sini (pola sama dengan 20261126090000_payroll_gabungan).
CREATE UNIQUE INDEX "PengajuanPerubahan_menunggu_barang_key" ON "PengajuanPerubahan" ("barangId")
  WHERE "statusPersetujuan" = 'MENUNGGU' AND "jenis" = 'HARGA_MINIMUM';
CREATE UNIQUE INDEX "PengajuanPerubahan_menunggu_tahun_key" ON "PengajuanPerubahan" ("tahun")
  WHERE "statusPersetujuan" = 'MENUNGGU' AND "jenis" IN ('TUTUP_BUKU', 'BUKA_BUKU');
