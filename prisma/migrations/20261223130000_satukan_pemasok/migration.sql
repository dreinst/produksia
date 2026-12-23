-- Asal vendor atau usaha, nama kontak, bidang usaha, jumlah acara menurut RAB, dan nama lain pemasok (src/lib/pemasok.ts), keadaan sebelum penyatuan
-- (skrip/satukan-pemasok.ts), serta pesanan vendor dari WhatsApp (skrip/impor-pesanan-wa.ts).
-- Hanya menambah kolom kosong dan tabel baru; data lama tidak diubah.

-- AlterTable
ALTER TABLE "Pemasok" ADD COLUMN     "bidang" TEXT,
ADD COLUMN     "jumlahAcara" INTEGER,
ADD COLUMN     "tahunAcara" INTEGER,
ADD COLUMN     "usaha" TEXT,
ADD COLUMN     "kontak" TEXT;

-- CreateTable
CREATE TABLE "AliasPemasok" (
    "id" TEXT NOT NULL,
    "pemasokId" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "kunci" TEXT NOT NULL,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AliasPemasok_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PenyatuanPemasok" (
    "id" TEXT NOT NULL,
    "isi" JSONB NOT NULL,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PenyatuanPemasok_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PesananWaPemasok" (
    "id" TEXT NOT NULL,
    "periode" TEXT NOT NULL,
    "chat" TEXT NOT NULL,
    "urutan" INTEGER NOT NULL,
    "vendor" TEXT NOT NULL,
    "diSheet" BOOLEAN NOT NULL,
    "pemasokId" TEXT,
    "barang" TEXT,
    "jumlah" TEXT,
    "acara" TEXT,
    "status" TEXT,
    "pesanTerakhir" TEXT,
    "diimporPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PesananWaPemasok_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AliasPemasok_kunci_key" ON "AliasPemasok"("kunci");

-- CreateIndex
CREATE INDEX "AliasPemasok_pemasokId_idx" ON "AliasPemasok"("pemasokId");

-- CreateIndex
CREATE INDEX "PesananWaPemasok_pemasokId_idx" ON "PesananWaPemasok"("pemasokId");

-- CreateIndex
CREATE UNIQUE INDEX "PesananWaPemasok_periode_chat_urutan_key" ON "PesananWaPemasok"("periode", "chat", "urutan");

-- AddForeignKey
ALTER TABLE "AliasPemasok" ADD CONSTRAINT "AliasPemasok_pemasokId_fkey" FOREIGN KEY ("pemasokId") REFERENCES "Pemasok"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PesananWaPemasok" ADD CONSTRAINT "PesananWaPemasok_pemasokId_fkey" FOREIGN KEY ("pemasokId") REFERENCES "Pemasok"("id") ON DELETE SET NULL ON UPDATE CASCADE;

