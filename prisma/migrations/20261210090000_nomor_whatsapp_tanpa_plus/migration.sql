-- Nomor WhatsApp disimpan langsung berawalan 62 tanpa plus (mis. 6281585713990), sesuai src/lib/identitasPengguna.ts.
-- Hanya nilai berawalan '+62' yang diubah (plus di depan dibuang), jadi aman dijalankan ulang. Kolom bebas seperti
-- Lead.whatsapp dan telepon pelanggan tidak memakai fungsi bacaNomorTelepon, jadi tidak disentuh.

UPDATE "Pengguna" SET "nomorTelepon" = substring("nomorTelepon" FROM 2) WHERE "nomorTelepon" LIKE '+62%';
UPDATE "PeminjamanBarang" SET "nomorTelepon" = substring("nomorTelepon" FROM 2) WHERE "nomorTelepon" LIKE '+62%';
UPDATE "PeminjamanBarang" SET "nomorTeleponKembali" = substring("nomorTeleponKembali" FROM 2) WHERE "nomorTeleponKembali" LIKE '+62%';
