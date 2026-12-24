# Catatan kode: deploy

## .github/workflows/ci.yml

### UJI_TANPA_SESI

Pada `UJI_TANPA_SESI: "1"`

```text
Skrip regresi memanggil aksi server di luar HTTP (lihat penggunaSaatIni di src/lib/otentikasi.ts)
```

### run

Pada `run: npx next typegen`

```text
tsc butuh LayoutProps/PageProps dkk. yang di-generate Next.js ke .next/types;
di checkout baru (tanpa .next/ dari dev/build sebelumnya) itu belum ada,
jadi tsc gagal dengan "Cannot find name 'LayoutProps'" tanpa langkah ini.
```

Pada `run: npm run uji`

```text
Daftar skrip TIDAK di-hardcode di sini, supaya skrip uji baru otomatis ikut
dijalankan tanpa perlu mengedit workflow ini (lihat "uji" di package.json).
```

## .github/workflows/deploy.yml

### on

Pada `on:`

```text
Terpicu otomatis setelah workflow CI di cabang main sukses, atau manual lewat tombol "Run workflow",
TAPI job-nya menunggu persetujuan manual dulu (environment "produksi", lihat di bawah) sebelum
benar-benar menyentuh server. Kelola/hapus reviewer di Settings → Environments → produksi.
Rahasia yang dibutuhkan (Settings → Secrets and variables → Actions):
  VPS_HOST     : alamat IP / nama host server
  VPS_SSH_KEY  : kunci privat OpenSSH (ed25519) yang kunci publiknya ada di /srv/produksia/.ssh/authorized_keys
  VPS_SSH_PORT : opsional, bawaan 22
Variabel opsional (Settings → Secrets and variables → Actions → Variables):
  VPS_USER   : pengguna SSH, bawaan `produksia` (server Docker/Coolify: `root`)
  DEPLOY_CMD : perintah di server, bawaan `bash /srv/produksia/app/deploy/deploy.sh`
               (server Docker/Coolify: `bash /data/produksia/app/deploy/docker/deploy.sh`)
```

### environment

Pada `environment: produksi`

```text
Gerbang persetujuan manual: environment "produksi" (Settings → Environments) mewajibkan
reviewer menyetujui run ini sebelum job benar-benar jalan, walau CI sukses otomatis
memicu workflow ini. Kelola daftar reviewer di Settings → Environments → produksi.
```

## .gitignore

### Tingkat berkas

Pada `/node_modules`

```text
See https://help.github.com/articles/ignoring-files/ for more about ignoring files.
```

Pada `/node_modules`

```text
dependencies
```

Pada `/coverage`

```text
testing
```

Pada `/.next/`

```text
next.js
```

Pada `/build`

```text
production
```

Pada `.DS_Store`

```text
misc
```

Pada `npm-debug.log*`

```text
debug
```

Pada `.env*`

```text
env files (can opt-in for committing if needed)
```

Pada `*.tsbuildinfo`

```text
typescript
```

Pada `out*/`

```text
hasil tangkapan layar uji browser
```

Pada `/.claude/`

```text
berkas alat bantu pengembangan lokal (tidak ikut repo)
```

Pada `.env.docker`

```text
konfigurasi docker compose di server
```

Pada `/Produksia-logo/`

```text
folder aset logo lokal (bukan bagian aplikasi)
```

Pada `/cadangan/`

```text
hasil cadangan basis data lokal (skrip/cadangkan-basis-data.sh)
```

## Dockerfile

### Tingkat berkas

Pada `FROM node:22-alpine AS deps`

```text
Produksia: image produksi multi-tahap (Next.js standalone). Image runtime (tahap terakhir, yang dibangun Coolify)
tidak berisi Prisma CLI, folder migrasi, maupun skrip. Migrasi dan skrip impor dijalankan dari image tahap
`migrasi`: docker build --target migrasi -t produksia-migrasi:<commit> .  (lihat DEPLOY.md bagian 11).
```

Pada `ENV DATABASE_URL=postgresql://build:build@localhost:5432/build`

```text
URL tiruan: generate & build tidak menyentuh basis data (semua halaman dinamis), hanya butuh variabelnya ada
```

Pada `FROM node:22-alpine AS migrasi`

```text
Alat rilis sekali jalan: Prisma CLI, prisma/migrations, skrip/ (impor-integrasi-absen, impor-katalog beserta
skrip/data), dan tsx. Tanpa next build supaya cepat dibangun. DATABASE_URL wajib diberikan saat docker run (lewat --env-file, jangan di baris perintah).
Perintah bawaan = migrate deploy; skrip impor dijalankan dengan mengganti perintahnya, mis.
  docker run --rm --network coolify --env-file db.env produksia-migrasi:<commit> npx tsx skrip/impor-katalog.ts
```

## deploy/Caddyfile

### Tingkat berkas

Pada `DOMAIN_PRODUKSIA {`

```text
Reverse proxy Produksia. DOMAIN_PRODUKSIA diganti oleh deploy/pasang-server.sh.
```

Pada `reverse_proxy 127.0.0.1:3000 {`

```text
X-Real-IP menandai permintaan dari luar: API integrasi absen (/api/integrasi/v1) menolak header ini dengan 403,
sama seperti di belakang Traefik Coolify (temuan tinjau T2 no. 8). Panggilan internal tidak lewat Caddy.
```

## deploy/backup.sh

### Berkas

```text
Backup harian basis data Produksia: pg_dump format custom (terkompresi) ke /srv/produksia/backup,
simpan 30 hari terakhir. Bila /srv/produksia/backup.env berisi RCLONE_REMOTE (mis. "gdrive:produksia-backup"),
berkas juga disalin ke sana dengan rclone.
```

## deploy/deploy.sh

### Berkas

```text
Memperbarui Produksia di server (dijalankan sebagai pengguna `produksia`, juga oleh GitHub Actions):
tarik kode terbaru, pasang dependensi, build (migrasi basis data otomatis lewat prebuild),
salin aset ke keluaran standalone, restart layanan, lalu cek kesehatan.
```

## deploy/docker/backup.sh

### Berkas

```text
Backup harian basis data Produksia (kontainer): pg_dump format custom ke <dir app>/backup, simpan 30 hari.
Pasang di cron root: 30 2 * * * /data/produksia/app/deploy/docker/backup.sh >> /var/log/produksia-backup.log 2>&1
Bila RCLONE_REMOTE diisi di .env.docker (mis. gdrive:produksia-backup), berkas juga disalin dengan rclone.
```

## deploy/docker/deploy.sh

### Berkas

```text
Memperbarui Produksia di server Docker/Coolify: tarik kode, build image, jalankan migrasi, ganti kontainer
tanpa menyentuh data (volume produksia-db), lalu cek /api/sehat dari dalam jaringan.
```

## deploy/docker/firewall.sh

### Berkas

```text
Firewall server Docker/Coolify: ufw + integrasi ufw-docker supaya port yang dipublikasikan kontainer TIDAK
menembus ufw (bawaan Docker memasang aturan iptables sendiri). Aman diulang.
  Publik      : 22 (rate-limit), 80, 443 (tcp+udp/HTTP3). PgBouncer (6432) hanya di 127.0.0.1 server, tidak publik
  Tailscale   : 100.64.0.0/10 boleh ke semua kontainer (Coolify UI, realtime, dsb.)
  IP tepercaya: TRUSTED_IPS="1.2.3.4 5.6.7.8" bash firewall.sh → boleh ke Coolify UI (8080 kontainer) & realtime (6001-6002)
```

### Tingkat berkas

Pada `ufw delete allow 6432/tcp >/dev/null 2>&1 || true`

```text
PgBouncer 6432 tidak lagi dibuka ke internet (Des 2026): hapus aturan lama bila ada
```

Pada `ufw route allow proto tcp from any to any port 80 comment 'Traefik HTTP' >/dev/null`

```text
lalu lintas yang diteruskan ke kontainer (dicek di rantai DOCKER-USER setelah DNAT: port = port kontainer)
```

Pada `if ! grep -q "BEGIN UFW AND DOCKER" /etc/ufw/after.rules; then`

```text
pasang rantai DOCKER-USER milik ufw-docker (menolak akses luar ke kontainer kecuali aturan route di atas)
```

## deploy/docker/pasang-fail2ban.sh

### Berkas

```text
Pasang jail fail2ban Produksia di server (aman diulang): PgBouncer (ban di DOCKER-USER) + recidive,
dan matikan X11Forwarding sshd. Butuh PgBouncer sudah logging ke file (pasang-pgbouncer.sh terbaru).
```

## deploy/docker/pasang-pgbouncer.sh

### Berkas

```text
Menyiapkan direktori konfigurasi PgBouncer di server (sekali jalan, aman diulang):
sertifikat TLS self-signed 10 tahun (SAN = IP server + nama sslip), userlist dari DB_PASSWORD di .env.docker,
salinan pgbouncer.ini, izin berkas untuk uid pengguna di dalam image, lalu menulis nilai lingkungan untuk klien luar
ke /data/produksia/klien-luar-env.txt (hanya root).
```

### Tingkat berkas

Pada `HOST_DB="${DB_HOST_PUBLIK:-produksia.$IP.sslip.io}"`

```text
Host yang dipakai klien HARUS nama DNS (bukan IP): driver pg tidak mengirim nama server untuk host IP sehingga
verifikasi sertifikat gagal. Bawaan nama sslip.io (selalu mengarah ke IP ini); isi DB_HOST_PUBLIK bila punya domain sendiri
(nama itu ikut dimasukkan ke SAN sertifikat saat pertama dibuat).
```

## deploy/docker/unban.sh

### Berkas

```text
Alat superadmin: lihat & buka blokir IP di semua lapisan proteksi (fail2ban, crowdsec, psad, iptables).
Jalankan sebagai root di server.

  bash unban.sh <IP>            → tampilkan status & BUKTI (read-only; aman) untuk menilai hacker vs bukan
  bash unban.sh <IP> lepas      → buka blokir IP dari semua lapisan
  bash unban.sh <IP> percaya    → buka blokir + masukkan ke daftar tepercaya (tak akan diblokir lagi)
  bash unban.sh daftar          → daftar semua IP yang sedang diblokir

"kecuali hacker": alat ini TIDAK menebak sendiri. Ia menampilkan berapa kali & di mana IP gagal
plus contoh barisnya, lalu Anda yang memutuskan. IP kantor/rumah karyawan biasanya sedikit gagal
dan dari lokasi wajar; peretas = ratusan percobaan, banyak user, dari IP asing.
```

### Tingkat berkas

Pada `terban=0`

```text
--- status di tiap lapisan ---
```

Pada `g "BUKTI (untuk menilai hacker vs bukan)"`

```text
--- BUKTI untuk menilai ---
```

Pada `g "MEMBUKA BLOKIR $ip"`

```text
--- aksi buka blokir ---
```

## deploy/fail2ban/action.d/iptables-docker.conf

### Tingkat berkas

Pada `[Definition]`

```text
Ban masuk rantai DOCKER-USER: trafik ke port yang dipublikasikan kontainer tidak lewat INPUT,
jadi action fail2ban bawaan (INPUT) tidak akan memblokirnya.
```

## deploy/pasang-server.sh

### Berkas

```text
Pasang Produksia di VPS Ubuntu 24.04 LTS yang masih kosong. Jalankan sebagai root, sekali saja
(boleh diulang; skrip ini aman dijalankan lagi):
  curl -fsSL https://raw.githubusercontent.com/dreinst/produksia/main/deploy/pasang-server.sh -o pasang.sh
  bash pasang.sh produksia.contoh.id
Hasil: Node 22, PostgreSQL 16, Caddy (HTTPS otomatis), pengguna sistem `produksia`, aplikasi di
/srv/produksia/app sebagai layanan systemd di 127.0.0.1:3000, backup harian, firewall.
```

## deploy/pgbouncer/pgbouncer.ini

### Tingkat berkas

Pada `[databases]`

```text
PgBouncer di depan PostgreSQL Produksia (dipakai klien luar). Disalin ke /data/produksia/pgbouncer oleh
deploy/docker/pasang-pgbouncer.sh bersama userlist.txt dan sertifikat TLS.
```

Pada `produksia = host=db port=5432 dbname=produksia`

```text
aplikasi: pool mode transaksi (hemat koneksi untuk serverless)
```

Pada `produksia_migrasi = host=db port=5432 dbname=produksia pool_mode=session`

```text
migrasi Prisma: mode session (advisory lock & banyak pernyataan dalam satu koneksi)
```

Pada `client_tls_sslmode = require`

```text
TLS wajib untuk klien di internet; ke PostgreSQL di jaringan docker internal tanpa TLS
```

## deploy/produksia.service

### Tingkat berkas

Pada `LimitNOFILE=65536`

```text
batas & pengerasan ringan
```

## docker-compose.yml

### name

Pada `name: produksia`

```text
Produksia di server Docker/Coolify: PostgreSQL sendiri (volume), migrasi sekali jalan, aplikasi dirutekan Traefik
(proxy Coolify) lewat jaringan `coolify` dengan HTTPS Let's Encrypt otomatis.
  cp .env.docker.example .env.docker  (isi DOMAIN & DB_PASSWORD)
  docker compose --env-file .env.docker up -d --build
```

### image

Pada `image: edoburu/pgbouncer:v1.25.2-p0`

```text
pooler untuk klien di luar server: TLS wajib, mode transaksi; konfigurasi di ${PGBOUNCER_DIR}
(dibuat oleh deploy/docker/pasang-pgbouncer.sh). Port 6432 hanya dibuka di 127.0.0.1 server (sejak Des 2026,
tidak lagi ke internet); klien luar memakai tailnet atau terowongan SSH.
```

### traefik.enable

Pada `traefik.enable: "true"`

```text
meniru label yang dipasang Coolify pada aplikasinya (middleware gzip & redirect didefinisikan ulang di sini)
```

## skrip/cadangkan-basis-data.sh

### Berkas

```text
Mencadangkan basis data PENGEMBANGAN LOKAL Produksia dengan pg_dump format custom (-Fc).

  skrip/cadangkan-basis-data.sh              # cadangkan ke cadangan/
  skrip/cadangkan-basis-data.sh --pangkas    # cadangkan lalu buang cadangan lama sesuai retensi
  DIR_CADANGAN=/Volumes/NAS/produksia skrip/cadangkan-basis-data.sh

Format custom (-Fc) dipilih, bukan SQL biasa, karena: terkompresi, bisa dipulihkan sebagian
(--table/--schema), dan pg_restore bisa memulihkan paralel (-j).

Nama berkas: produksia-<nama-db>-YYYYmmdd-HHMMSS.dump (+ akhiran -mingguan pada hari Minggu).

----------------------------------------------------------------------------------------------
JADWAL & RETENSI YANG DISARANKAN (SENGAJA TIDAK DIPASANG OTOMATIS)

Retensi: cadangan harian disimpan 14 hari, cadangan mingguan (dibuat hari Minggu) 8 minggu.
Pemangkasan hanya berjalan bila dipanggil dengan --pangkas.

Saran entri cron (JANGAN dipasang tanpa persetujuan pemilik; lihat
DOKUMENTASI-PERSETUJUAN-KURS-BACKUP.md):

  # cadangan harian 02:00, sekaligus memangkas yang kedaluwarsa
  0 2 * * * cd /path/ke/produksia && skrip/cadangkan-basis-data.sh --pangkas >> cadangan/cadangan.log 2>&1
  # verifikasi cadangan terakhir tiap Senin 03:00 (pulihkan ke basis data uji lalu cek keutuhannya)
  0 3 * * 1 cd /path/ke/produksia && skrip/verifikasi-cadangan.sh >> cadangan/verifikasi.log 2>&1

Cadangan yang tidak pernah diuji pulih bukan cadangan. Karena itu ada langkah verifikasi
terjadwal, bukan hanya dump.
----------------------------------------------------------------------------------------------
```

### Tingkat berkas

Pada `[ "$(date +%u)" = "7" ] && AKHIRAN="-mingguan"`

```text
Hari Minggu (%u = 7) ditandai mingguan supaya retensinya lebih panjang
```

Pada `pg_dump --format=custom --compress=9 --no-owner --no-acl --file="$BERKAS" "$(url_libpq "$URL")"`

```text
--no-owner & --no-acl: dump bisa dipulihkan ke basis data uji milik pengguna lain tanpa galat hak akses
```

Pada `HAPUS_HARIAN="$(find "$DIR_CADANGAN" -maxdepth 1 -name "produksia-*.dump" ! -name "*-mingguan.dump" -mtime +14`

```text
Harian: lebih tua dari 14 hari DAN bukan berkas mingguan
```

Pada `HAPUS_MINGGUAN="$(find "$DIR_CADANGAN" -maxdepth 1 -name "produksia-*-mingguan.dump" -mtime +56 -print)"`

```text
Mingguan: lebih tua dari 56 hari (8 minggu)
```

## skrip/lib-basis-data.sh

### Berkas

```text
Pembantu bersama skrip cadangan/pemulihan basis data.
Tidak untuk dijalankan langsung; di-"source" oleh cadangkan-basis-data.sh, pulihkan-basis-data.sh,
dan verifikasi-cadangan.sh.

Tugasnya: menemukan biner PostgreSQL, membaca DATABASE_URL dari .env, dan menyusun URL untuk
basis data lain (dipakai saat memulihkan ke basis data uji yang terpisah).
```

### temukan_bin_pg

Pada `temukan_bin_pg() {`

```text
--- Biner PostgreSQL -------------------------------------------------------
pg_dump/pg_restore/psql tidak selalu ada di PATH (mis. Postgres.app di macOS menaruhnya di dalam
bundel aplikasi). Cari di PATH dulu, lalu di lokasi lazim.
```

### baca_database_url

Pada `baca_database_url() {`

```text
--- DATABASE_URL dari .env -------------------------------------------------
Diambil dengan cara yang sama seperti aplikasi (prisma7.config.ts & src/lib/db.ts memakai
process.env.DATABASE_URL yang dimuat dotenv dari .env di akar repo).
```

Pada `nilai="${nilai%\"}"`

```text
buang tanda kutip dan komentar di belakang nilai
```

### url_libpq

Pada `url_libpq() {`

```text
DATABASE_URL Prisma boleh memuat parameter yang TIDAK dikenal libpq (schema, connection_limit,
pgbouncer, dst.); pg_dump/psql menolak URL seperti itu. Fungsi ini membuang parameter khusus
Prisma dan mempertahankan yang memang dipahami libpq (sslmode, sslrootcert, connect_timeout, ...).
```

### nama_basis_data

Pada `nama_basis_data() {`

```text
Nama basis data dari URL (bagian setelah "/" terakhir, tanpa query string).
```

### url_untuk_basis_data

Pada `url_untuk_basis_data() {`

```text
URL yang sama tetapi menunjuk basis data lain (untuk memulihkan ke basis data uji).
```

### pastikan_lokal

Pada `pastikan_lokal() {`

```text
Menolak URL yang jelas bukan basis data lokal: skrip ini SENGAJA hanya untuk pengembangan lokal.
Cadangan produksi/VPS dijalankan terpisah dengan persetujuan pemilik (lihat DOKUMENTASI-PERSETUJUAN-KURS-BACKUP.md).
```

Pada `case "$url" in`

```text
tanpa bagian "user@host" berarti socket lokal
```

## skrip/pulihkan-basis-data.sh

### Berkas

```text
Memulihkan berkas cadangan ke basis data UJI yang TERPISAH (bawaan: produksia_restore_test).

  skrip/pulihkan-basis-data.sh                          # pakai cadangan terakhir
  skrip/pulihkan-basis-data.sh cadangan/produksia-....dump
  DB_UJI_PEMULIHAN=produksia_coba skrip/pulihkan-basis-data.sh <berkas>

Basis data tujuan DIBUAT ULANG dari nol setiap kali (drop lalu create), jadi hasil pemulihan
selalu bersih. Skrip ini MENOLAK memulihkan ke basis data pengembangan yang dipakai aplikasi,
supaya tidak pernah menimpa data kerja: itu pemisahan yang membuat uji pemulihan aman dijalankan
kapan saja, termasuk lewat cron.
```

### Tingkat berkas

Pada `URL_ADMIN="$(url_libpq "$(url_untuk_basis_data "$URL" "postgres")")"`

```text
psql butuh basis data yang pasti ada untuk menjalankan DROP/CREATE DATABASE
```

Pada `LOG_PULIH="$(mktemp)"`

```text
--no-owner & --no-acl: objek jadi milik pengguna yang memulihkan.
Keluaran pg_restore ditahan dulu; hanya ditampilkan bila ada masalah.
```

## skrip/subset-font-ikon.sh

### Berkas

```text
Memangkas font ikon Material Symbols Outlined (variable font penuh ±3,9 MB) menjadi hanya ikon
yang benar-benar dipakai di src/ (puluhan KB). Jalankan ulang setiap kali ada ikon baru.

Butuh fonttools + brotli:  python3 -m pip install fonttools brotli
Atau arahkan ke biner lain: PYFTSUBSET=/path/ke/pyftsubset skrip/subset-font-ikon.sh
```

### Tingkat berkas

Pada `IKON=$(`

```text
Ikon yang dipakai = nilai nama="…" (komponen <Ikon>), ikon="…" / ikon: "…" (prop & daftar menu),
dan literal di dalam nama={a ? "x" : "y"}. Kalau ikon dikirim lewat nama prop lain, tambahkan polanya di sini.
```

Pada `GLYPHS=$(printf '%s\n' $IKON | sed 's/\(.*\)/\1,\1.fill/' | paste -sd, -)`

```text
Nama ikon → glyph lewat ligatur (fitur rlig/rclt); sebagian ikon punya varian "nama.fill" untuk sumbu FILL=1
```

## skrip/verifikasi-cadangan.sh

### Berkas

```text
Membuktikan sebuah cadangan BENAR-BENAR bisa dipulihkan dan datanya utuh.

  skrip/verifikasi-cadangan.sh                          # verifikasi cadangan terakhir
  skrip/verifikasi-cadangan.sh cadangan/produksia-....dump

Langkahnya: pulihkan cadangan ke basis data uji terpisah (skrip/pulihkan-basis-data.sh), lalu
bandingkan hasilnya dengan basis data sumber. Yang diperiksa:

  1. Jumlah baris tabel kunci SAMA antara sumber dan hasil pemulihan
     (Pengguna, Akun, Jurnal, BarisJurnal, FakturPenjualan, FakturPembelian, StokBarang, LogAktivitas)
  2. Total debit = total kredit di BarisJurnal hasil pemulihan (buku besar tetap seimbang)
  3. Tidak ada jurnal yang barisnya hilang (setiap Jurnal punya minimal 1 BarisJurnal)
  4. Tidak ada BarisJurnal yatim (jurnalId/akunId menunjuk baris yang tidak ada)
  5. Nilai debit/kredit tidak ada yang negatif

"Perintah selesai tanpa galat" TIDAK dianggap bukti. Yang dianggap bukti adalah angka-angka di
atas cocok; itulah sebabnya perbandingannya dicetak apa adanya.
```

### Tingkat berkas

Pada `"$(dirname "${BASH_SOURCE[0]}")/pulihkan-basis-data.sh" "$BERKAS"`

```text
Pulihkan dulu ke basis data uji
```
