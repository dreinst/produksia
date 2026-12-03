-- Tinjauan akhir no. 8. Penjaga 3 (jurnal_proyek_ke_baris, migrasi 20261202160000) menyalin proyek kepala yang
-- berganti ke baris yang masih memakai proyek kepala lama, termasuk saat kepala menjadi kosong. Kepala jurnal hanya
-- ringkasan (terisi bila semua baris seragam), jadi kepala yang dikosongkan karena barisnya campuran (tandaiProyek)
-- menghapus proyek baris lama. Sekarang hanya proyek kepala yang TERISI yang disalin; kepala kosong tidak menyentuh
-- baris. Penjaga perusahaan di bagian kedua tidak berubah. Migrasi lama tidak diubah.
CREATE OR REPLACE FUNCTION "jurnal_proyek_ke_baris"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."proyekId" IS NOT NULL AND NEW."proyekId" IS DISTINCT FROM OLD."proyekId" THEN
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
