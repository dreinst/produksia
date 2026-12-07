-- Catatan log SDM lama (gaji, honor, komponen gaji, setoran PPh 21, karyawan, rekening karyawan) ditulis tanpa modul,
-- sehingga nilainya terlihat bagi semua pemegang log-aktivitas.lihat, termasuk Admin yang tidak punya hak SDM.
-- Catatan itu dipindah ke modul "sdm" yang hanya terlihat bagi pemegang sdm.lihat (MODUL_LOG di src/lib/log.ts).
-- Daftar jenis sama dengan JENIS_LOG_SDM. Aman diulang: hanya baris bermodul null yang disentuh.
UPDATE "LogAktivitas"
SET "modul" = 'sdm'
WHERE "modul" IS NULL
  AND "jenis" IN ('Penggajian', 'KomponenGaji', 'Setoran PPh 21', 'Karyawan', 'Rekening Karyawan');
