-- Dimensi proyek per baris jurnal (tahap 3, perubahan relasi no. 5 di brief integrasi).
-- BarisJurnal.proyekId diisi dari kepala jurnal, lalu laporan proyek membaca baris. Jurnal.proyekId tetap ada selama
-- transisi dan hanya terisi bila semua baris memakai proyek yang sama (lihat KEBIJAKAN-AKUNTANSI.md "Dimensi proyek").
-- Satu transaksi: kolom, isi, validasi, dan penjaga DB jadi bersama atau batal bersama.
BEGIN;

ALTER TABLE "BarisJurnal" ADD COLUMN IF NOT EXISTS "proyekId" TEXT;

-- Isi dari kepala jurnal. Hanya baris yang masih kosong, jadi aman dijalankan ulang.
UPDATE "BarisJurnal" b
SET "proyekId" = j."proyekId"
FROM "Jurnal" j
WHERE j."id" = b."jurnalId" AND j."proyekId" IS NOT NULL AND b."proyekId" IS NULL;

CREATE INDEX IF NOT EXISTS "BarisJurnal_proyekId_idx" ON "BarisJurnal"("proyekId");
ALTER TABLE "BarisJurnal" DROP CONSTRAINT IF EXISTS "BarisJurnal_proyekId_fkey";
ALTER TABLE "BarisJurnal" ADD CONSTRAINT "BarisJurnal_proyekId_fkey" FOREIGN KEY ("proyekId") REFERENCES "Proyek"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Validasi kepemilikan: proyek kepala dan proyek baris wajib milik perusahaan jurnal. Data yang melanggar membatalkan
-- seluruh migrasi (betulkan dulu lewat halaman Integritas, aturan PROYEK_DOKUMEN).
DO $$
DECLARE
  n_kepala integer;
  n_baris integer;
BEGIN
  SELECT count(*) INTO n_kepala FROM "Jurnal" j JOIN "Proyek" p ON p."id" = j."proyekId" WHERE p."perusahaanId" <> j."perusahaanId";
  SELECT count(*) INTO n_baris
  FROM "BarisJurnal" b JOIN "Jurnal" j ON j."id" = b."jurnalId" JOIN "Proyek" p ON p."id" = b."proyekId"
  WHERE p."perusahaanId" <> j."perusahaanId";
  IF n_kepala > 0 OR n_baris > 0 THEN
    RAISE EXCEPTION 'Migrasi dimensi proyek dibatalkan: % jurnal dan % baris jurnal memakai proyek milik perusahaan lain', n_kepala, n_baris;
  END IF;
END $$;

-- Penjaga 1 (BarisJurnal): baris baru tanpa proyek mewarisi proyek kepala (penulis lama yang hanya mengisi kepala tetap
-- benar selama transisi), lalu proyek baris wajib milik perusahaan jurnal.
CREATE OR REPLACE FUNCTION "baris_jurnal_proyek_sah"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  milik_jurnal text;
  milik_proyek text;
  proyek_kepala text;
BEGIN
  SELECT "perusahaanId", "proyekId" INTO milik_jurnal, proyek_kepala FROM "Jurnal" WHERE "id" = NEW."jurnalId";
  IF TG_OP = 'INSERT' AND NEW."proyekId" IS NULL THEN
    NEW."proyekId" := proyek_kepala;
  END IF;
  IF NEW."proyekId" IS NOT NULL THEN
    SELECT "perusahaanId" INTO milik_proyek FROM "Proyek" WHERE "id" = NEW."proyekId";
    IF milik_proyek IS NOT NULL AND milik_proyek <> milik_jurnal THEN
      RAISE EXCEPTION 'Proyek baris jurnal milik perusahaan lain (proyek milik %, jurnal milik %)', milik_proyek, milik_jurnal
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS "baris_jurnal_proyek_sah" ON "BarisJurnal";
CREATE TRIGGER "baris_jurnal_proyek_sah" BEFORE INSERT OR UPDATE OF "proyekId", "jurnalId" ON "BarisJurnal"
  FOR EACH ROW EXECUTE FUNCTION "baris_jurnal_proyek_sah"();

-- Penjaga 2 (Jurnal, sebelum tulis): proyek kepala wajib milik perusahaan jurnal.
CREATE OR REPLACE FUNCTION "jurnal_proyek_sah"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  milik_proyek text;
BEGIN
  IF NEW."proyekId" IS NOT NULL THEN
    SELECT "perusahaanId" INTO milik_proyek FROM "Proyek" WHERE "id" = NEW."proyekId";
    IF milik_proyek IS NOT NULL AND milik_proyek <> NEW."perusahaanId" THEN
      RAISE EXCEPTION 'Proyek jurnal milik perusahaan lain (proyek milik %, jurnal milik %)', milik_proyek, NEW."perusahaanId"
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS "jurnal_proyek_sah" ON "Jurnal";
CREATE TRIGGER "jurnal_proyek_sah" BEFORE INSERT OR UPDATE OF "proyekId", "perusahaanId" ON "Jurnal"
  FOR EACH ROW EXECUTE FUNCTION "jurnal_proyek_sah"();

-- Penjaga 3 (Jurnal, sesudah ubah): proyek kepala yang berganti ikut ke baris yang masih memakai proyek kepala lama;
-- perusahaan jurnal yang berganti ditolak bila ada baris berproyek milik perusahaan lain.
CREATE OR REPLACE FUNCTION "jurnal_proyek_ke_baris"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."proyekId" IS DISTINCT FROM OLD."proyekId" THEN
    UPDATE "BarisJurnal" SET "proyekId" = NEW."proyekId"
    WHERE "jurnalId" = NEW."id" AND "proyekId" IS NOT DISTINCT FROM OLD."proyekId";
  END IF;
  IF NEW."perusahaanId" <> OLD."perusahaanId" AND EXISTS (
    SELECT 1 FROM "BarisJurnal" b JOIN "Proyek" p ON p."id" = b."proyekId"
    WHERE b."jurnalId" = NEW."id" AND p."perusahaanId" <> NEW."perusahaanId"
  ) THEN
    RAISE EXCEPTION 'Jurnal % punya baris berproyek milik perusahaan lain; perusahaannya tidak bisa diganti', NEW."nomor"
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS "jurnal_proyek_ke_baris" ON "Jurnal";
CREATE TRIGGER "jurnal_proyek_ke_baris" AFTER UPDATE OF "proyekId", "perusahaanId" ON "Jurnal"
  FOR EACH ROW EXECUTE FUNCTION "jurnal_proyek_ke_baris"();

-- Penjaga 4 (Proyek): perusahaan proyek tidak bisa diganti selama ada jurnal atau baris jurnal perusahaan lain yang
-- memakainya (aturan yang sama dengan pastikanPemilikBolehBerganti di src/lib/aksi/dataInduk.ts).
CREATE OR REPLACE FUNCTION "proyek_pemilik_jurnal_sah"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."perusahaanId" <> OLD."perusahaanId" AND (
    EXISTS (SELECT 1 FROM "Jurnal" j WHERE j."proyekId" = NEW."id" AND j."perusahaanId" <> NEW."perusahaanId")
    OR EXISTS (
      SELECT 1 FROM "BarisJurnal" b JOIN "Jurnal" j ON j."id" = b."jurnalId"
      WHERE b."proyekId" = NEW."id" AND j."perusahaanId" <> NEW."perusahaanId"
    )
  ) THEN
    RAISE EXCEPTION 'Proyek % sudah dipakai jurnal perusahaan lain; perusahaan pemiliknya tidak bisa diganti', NEW."kode"
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS "proyek_pemilik_jurnal_sah" ON "Proyek";
CREATE TRIGGER "proyek_pemilik_jurnal_sah" AFTER UPDATE OF "perusahaanId" ON "Proyek"
  FOR EACH ROW EXECUTE FUNCTION "proyek_pemilik_jurnal_sah"();

COMMIT;
