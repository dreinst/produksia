# Leo membaca data

Aturan jawaban angka Leo untuk Superadmin dan Pemilik. Kodenya di `src/lib/ai/leoData.ts` (alur), `bentukData.ts` (daftar bentuk), `alatData.ts` (pembacaan basis data), dan `periodeData.ts` (waktu).

Leo hanya menulis angka bila seluruh kalimat cocok dengan satu bentuk terdaftar dan artinya satu. Kalimat dengan lebih dari satu arti mendapat tombol. Kalimat lain ditolak tanpa angka. Kimi hanya mengenali jenis pertanyaan di luar daftar dan tidak pernah menerima hasil bacaan.

## Aturan nama

- Nama yang ditulis utuh menang. "Lunas Semua" berarti CV Lunas Semua, tidak ikut CV Lunas Semua Jaya. Urutan kata boleh berbeda, dan PT, CV, atau UD dibandingkan hanya bila ditulis.
- Nama yang hanya sebagian cocok dijawab langsung bila calonnya satu di seluruh klien, vendor, acara, dan perusahaan. Jawabannya menulis nama lengkap. Calon yang lebih dari satu menjadi satu tombol per nama.
- Nama perusahaan sendiri tidak dipadankan ke nama rekanan atau acara yang lebih panjang untuk jawaban langsung. Bila SMARA Night ada, "piutang acara SMARA" mendapat tombol untuk SMARA dan SMARA Night.
- Kata jenis di depan nama perusahaan tidak boleh diabaikan. Bila tidak ada nama yang mirip, "piutang acara SMARA" berarti piutang SMARA yang dibatasi ke proyeknya, sedangkan "piutang klien SMARA" dan "utang vendor SMARA" ditolak.
- "berapa klien SMARA" dan "piutang SMARA per klien" menanyakan klien milik SMARA, jadi aturan kata jenis tidak berlaku.

## Arah utang

- "utang kita" adalah utang ke vendor. "utang ke kita" adalah piutang dari klien. "siapa utang kita" bisa berarti keduanya, jadi bertombol.
- "utang SMARA ke Tenda Makmur" dijawab bila Tenda Makmur tercatat sebagai vendor.
- Utang, piutang, dan transaksi antarperusahaan sendiri ditolak.

## Susulan

- Cakupan (perusahaan, nama, waktu, dan dasar) dari pertanyaan data terakhir diingat 15 menit, juga bila pertanyaan itu ditolak.
- Susulan seperti "omzetnya?" atau "kalau oktober?" tidak pernah langsung dijawab angka. Tombolnya berisi pertanyaan lengkap.
- Kalimat utuh yang tidak menyebut perusahaan, acara, atau waktu mendapat tombol cakupan bawaan dan cakupan tadi bila keduanya berbeda. Bila sama, dijawab langsung.
- "klien sudah bayar berapa" sesudah satu acara juga menawarkan uang yang sudah diterima dari acara itu.
- "dibanding tahun lalu?" sesudah satu bulan membandingkan bulan yang sama di tahun lalu. Rentang lain ditolak. Tahun lalu dihitung dari hari ini, jadi pada Januari 2027 susulan itu ditolak sesudah pertanyaan tentang November 2026.

## Tombol

- Paling banyak tiga. Tiap tombol menulis ukuran, nama atau perusahaan, dan waktunya.
- Arti yang tidak punya angka tidak menjadi tombol. Bila tinggal satu, teksnya menyebut arti mana yang belum punya angka.
- Nama mirip yang tidak menjadi tombol disebut belum punya angka. Bila tombolnya sudah tiga, Leo meminta nama lengkap.
- Isian tombol diperiksa lagi oleh server, termasuk hak dan perusahaan.

## Nilai kontrak dan laba acara

Laba acara memakai kolom "Kontrak / penawaran" di halaman Keuangan Proyek, sama dengan jawaban nilai kontrak. Angka yang masih penawaran disebut di catatan jawaban.

## Uji

- `skrip/jam-uji.ts` menetapkan jam semua uji Leo data ke 24 Desember 2026 pukul 10.00 WIB dan harus diimpor paling awal. Ganti harinya dengan `JAM_UJI=2027-01-01`. Acuan tanggal dihitung dari hari itu tanpa memakai pembaca waktu yang diuji.
- Pada 1 Januari tahun berjalan belum punya transaksi, jadi beberapa pertanyaan kehilangan tombol cakupan bawaan. Ujinya sudah memperhitungkan ini. Target contoh hanya ada untuk 2026.
- `skrip/uji-nama-leo-data.ts` menguji tiap perusahaan, kata jenis, ukuran, dan perusahaan aktif, tanpa dan dengan nama mirip. Nama mirip disisipkan lalu dihapus, jadi jangan dijalankan bersamaan dengan uji Leo data lain. Argumennya satu perusahaan aktif atau `semua`.
- Bentuk baru dicatat di `skrip/leo-bentuk-katalog.ts`.
