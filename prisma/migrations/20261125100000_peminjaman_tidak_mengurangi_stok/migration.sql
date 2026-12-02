-- Atomik: gagal di tengah tidak meninggalkan enum, kolom, atau tabel setengah jadi (temuan tinjau T2 no. 5)
BEGIN;

-- Peminjaman Barang tidak lagi mengurangi StokBarang (KEBIJAKAN-AKUNTANSI 8c): barang yang dipinjam tetap milik
-- perusahaan dan tetap dinilai di Persediaan, yang berkurang hanya angka tersedia di gudang (dihitung dari dokumen).
-- Barang yang dulu dikurangkan saat peminjaman disetujui dikembalikan ke StokBarang gudang asalnya. Himpunan barisnya
-- sama persis dengan yang dulu ditambahkan balik oleh periksaSinkron (dokumen DISETUJUI, jenis BARANG,
-- jumlah - jumlahKembali), jadi nilai stok terhadap saldo akun Persediaan tidak berubah. Tidak ada jurnal.
INSERT INTO "StokBarang" ("barangId", "gudangId", "jumlah")
SELECT bp."barangId", p."gudangId", SUM(bp."jumlah" - bp."jumlahKembali")
FROM "BarisPeminjamanBarang" bp
JOIN "PeminjamanBarang" p ON p."id" = bp."peminjamanId"
JOIN "Barang" b ON b."id" = bp."barangId"
WHERE p."statusPersetujuan" = 'DISETUJUI' AND b."jenis" = 'BARANG'
GROUP BY bp."barangId", p."gudangId"
HAVING SUM(bp."jumlah" - bp."jumlahKembali") > 0
ON CONFLICT ("barangId", "gudangId") DO UPDATE SET "jumlah" = "StokBarang"."jumlah" + EXCLUDED."jumlah";

COMMIT;
