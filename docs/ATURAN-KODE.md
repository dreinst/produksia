# Aturan kode

## Kode tanpa komentar

Berkas kode dan konfigurasi tidak memuat komentar. Nama fungsi, variabel, tipe, dan berkas harus menjelaskan dirinya sendiri. Aturan akuntansi, alasan teknis, dan catatan lain ditulis di berkas .md.

## Tempat menulis penjelasan

- Catatan yang menempel pada satu berkas kode: `docs/kode/<area>.md`, di bawah judul `## path/berkas`, satu butir per catatan: ``- `namaFungsi`: isi catatan``. Tulis satu paragraf; daftar, tabel, dan rumus menjorok dua spasi di bawah butirnya. `Pada ...` (kutipan baris kode) hanya dipakai bila tidak ada nama fungsi atau tipe. Tiap berkas area dibuka dengan ringkasan singkat dan daftar berkas kode yang dibahas.
- Jangan menulis catatan yang hanya mengulang nama atau isi kode.
- Kebijakan akuntansi, arsitektur, dan deploy: `KEBIJAKAN-AKUNTANSI.md`, `ARCHITECTURE.md`, `DEPLOY.md`.
- Dokumen rancangan fitur: `docs/`.

Daftar semua dokumen ada di `docs/README.md`. Tambahkan barisnya saat membuat berkas .md baru.

## Pengecualian

- Penanda yang dibaca alat: `eslint-disable`, `@ts-expect-error`, `@ts-ignore`, `/// <reference`, shebang, `# shellcheck`, `# syntax=` di Dockerfile. Tulis penandanya saja. Khusus `@ts-expect-error`, eslint mewajibkan keterangan, jadi tulis `@ts-expect-error uji-tipe`.
- `prisma/migrations/` tidak boleh diubah satu byte pun, termasuk komentarnya, karena Prisma mencocokkan checksum dengan basis data produksi.
- `src/prisma-klien/` dibangkitkan `npm run siapkan` dari `prisma/schema.prisma`, tidak ikut git, dan tidak disunting tangan.
- Isi heredoc di skrip shell adalah data, jadi tidak diperiksa.

## Memeriksa dan memindahkan

```bash
node skrip/pindah-komentar.mjs --cek
node skrip/pindah-komentar.mjs
```

Perintah pertama gagal dan menyebut berkas serta baris bila masih ada komentar. Perintah kedua memindahkan komentar ke `docs/kode/` lalu menghapusnya dari kode. Ia bisa dijalankan ulang, misalnya sesudah menggabungkan cabang lain: catatan lama tidak dihapus, hanya yang baru ditambahkan di akhir bagian berkasnya, dan daftar berkas diperbarui. Komentar yang tampak memuat rahasia atau data pribadi dihapus dari kode tanpa disalin, dan nama berkasnya dicetak.

Sesudah komentar di `prisma/schema.prisma` terhapus, bangkitkan ulang klien dengan `npm run siapkan`.
