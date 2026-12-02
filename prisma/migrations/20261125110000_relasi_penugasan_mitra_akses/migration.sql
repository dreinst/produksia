-- Atomik: gagal di tengah tidak meninggalkan enum, kolom, atau tabel setengah jadi (temuan tinjau T2 no. 5)
BEGIN;

-- Relasi baru (brief integrasi absen, keputusan 7.1 sampai 7.4). Aman untuk data yang ada: tabel baru, kolom baru
-- diisi dulu baru dijadikan NOT NULL, dan kunci unik baru dibuat sebelum yang lama dibuang.

-- 7.1 PenugasanProyek: M:N Karyawan dan Proyek
CREATE TABLE "PenugasanProyek" (
    "id" TEXT NOT NULL,
    "karyawanId" TEXT NOT NULL,
    "proyekId" TEXT NOT NULL,
    "peran" TEXT NOT NULL,
    "mulai" TIMESTAMP(3),
    "selesai" TIMESTAMP(3),
    "honor" DECIMAL(18,2),
    "catatan" TEXT,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubahPada" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PenugasanProyek_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PenugasanProyek_proyekId_idx" ON "PenugasanProyek"("proyekId");
CREATE UNIQUE INDEX "PenugasanProyek_karyawanId_proyekId_peran_key" ON "PenugasanProyek"("karyawanId", "proyekId", "peran");
ALTER TABLE "PenugasanProyek" ADD CONSTRAINT "PenugasanProyek_karyawanId_fkey" FOREIGN KEY ("karyawanId") REFERENCES "Karyawan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PenugasanProyek" ADD CONSTRAINT "PenugasanProyek_proyekId_fkey" FOREIGN KEY ("proyekId") REFERENCES "Proyek"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 7.2 Data induk Mitra, diisi dari nama mitra proyek yang ada. Nama yang sama sesudah huruf kecil dan spasi dirapikan
-- digabung menjadi satu mitra; ejaan yang dipakai adalah ejaan mitra proyek yang paling dulu dibuat.
CREATE TABLE "Mitra" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "namaKunci" TEXT NOT NULL,
    "telepon" TEXT,
    "catatan" TEXT,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "diubahPada" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Mitra_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Mitra_namaKunci_key" ON "Mitra"("namaKunci");

ALTER TABLE "MitraProyek" ADD COLUMN "mitraIndukId" TEXT;

INSERT INTO "Mitra" ("id", "nama", "namaKunci", "diubahPada")
SELECT 'mtr_' || md5(k."namaKunci"), k."nama", k."namaKunci", CURRENT_TIMESTAMP
FROM (
  SELECT DISTINCT ON (lower(regexp_replace(btrim("nama"), '\s+', ' ', 'g')))
         lower(regexp_replace(btrim("nama"), '\s+', ' ', 'g')) AS "namaKunci",
         regexp_replace(btrim("nama"), '\s+', ' ', 'g') AS "nama"
  FROM "MitraProyek"
  ORDER BY lower(regexp_replace(btrim("nama"), '\s+', ' ', 'g')), "dibuatPada", "id"
) k;

UPDATE "MitraProyek" mp SET "mitraIndukId" = m."id"
FROM "Mitra" m
WHERE m."namaKunci" = lower(regexp_replace(btrim(mp."nama"), '\s+', ' ', 'g'));

ALTER TABLE "MitraProyek" ALTER COLUMN "mitraIndukId" SET NOT NULL;
CREATE INDEX "MitraProyek_mitraIndukId_idx" ON "MitraProyek"("mitraIndukId");
ALTER TABLE "MitraProyek" ADD CONSTRAINT "MitraProyek_mitraIndukId_fkey" FOREIGN KEY ("mitraIndukId") REFERENCES "Mitra"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 7.3 AksesPerusahaan: diisi semua kombinasi pengguna dan perusahaan supaya perilaku sama dengan sebelumnya
CREATE TABLE "AksesPerusahaan" (
    "penggunaId" TEXT NOT NULL,
    "perusahaanId" TEXT NOT NULL,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AksesPerusahaan_pkey" PRIMARY KEY ("penggunaId","perusahaanId")
);
CREATE INDEX "AksesPerusahaan_perusahaanId_idx" ON "AksesPerusahaan"("perusahaanId");
ALTER TABLE "AksesPerusahaan" ADD CONSTRAINT "AksesPerusahaan_penggunaId_fkey" FOREIGN KEY ("penggunaId") REFERENCES "Pengguna"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AksesPerusahaan" ADD CONSTRAINT "AksesPerusahaan_perusahaanId_fkey" FOREIGN KEY ("perusahaanId") REFERENCES "Perusahaan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
INSERT INTO "AksesPerusahaan" ("penggunaId", "perusahaanId")
SELECT u."id", p."id" FROM "Pengguna" u CROSS JOIN "Perusahaan" p;

-- 7.4 Karyawan per perusahaan: satu pengguna paling banyak satu karyawan per perusahaan
CREATE UNIQUE INDEX "Karyawan_penggunaId_perusahaanId_key" ON "Karyawan"("penggunaId", "perusahaanId");
DROP INDEX "Karyawan_penggunaId_key";

COMMIT;
