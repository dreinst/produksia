#!/usr/bin/env bash

set -euo pipefail
# shellcheck source=skrip/lib-basis-data.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib-basis-data.sh"

PANGKAS=0
[ "${1:-}" = "--pangkas" ] && PANGKAS=1

URL="$(baca_database_url)"
[ "${IZINKAN_NON_LOKAL:-0}" = "1" ] || pastikan_lokal "$URL"
NAMA_DB="$(nama_basis_data "$URL")"

mkdir -p "$DIR_CADANGAN"
CAP="$(date +%Y%m%d-%H%M%S)"
AKHIRAN=""
[ "$(date +%u)" = "7" ] && AKHIRAN="-mingguan"
BERKAS="$DIR_CADANGAN/produksia-$NAMA_DB-$CAP$AKHIRAN.dump"

pesan "== Cadangan basis data Produksia =="
pesan "Basis data : $NAMA_DB"
pesan "pg_dump    : $(pg_dump --version)"
pesan "Tujuan     : $BERKAS"

pg_dump --format=custom --compress=9 --no-owner --no-acl --file="$BERKAS" "$(url_libpq "$URL")"

UKURAN="$(du -h "$BERKAS" | cut -f1)"
JUMLAH_TABEL="$(pg_restore --list "$BERKAS" | grep -c 'TABLE DATA' || true)"
pesan "Selesai    : $UKURAN, $JUMLAH_TABEL tabel berisi data"

if [ "$PANGKAS" = "1" ]; then
  pesan ""
  pesan "== Pemangkasan sesuai retensi (harian 14 hari, mingguan 8 minggu) =="
  HAPUS_HARIAN="$(find "$DIR_CADANGAN" -maxdepth 1 -name "produksia-*.dump" ! -name "*-mingguan.dump" -mtime +14 -print)"
  HAPUS_MINGGUAN="$(find "$DIR_CADANGAN" -maxdepth 1 -name "produksia-*-mingguan.dump" -mtime +56 -print)"
  if [ -z "$HAPUS_HARIAN$HAPUS_MINGGUAN" ]; then
    pesan "Tidak ada cadangan yang kedaluwarsa."
  else
    printf '%s\n' "$HAPUS_HARIAN" "$HAPUS_MINGGUAN" | grep -v '^$' | while read -r f; do
      pesan "hapus: $f"
      rm -f "$f"
    done
  fi
fi

pesan ""
pesan "Cadangan tersimpan. Uji pulihnya dengan: skrip/verifikasi-cadangan.sh \"$BERKAS\""
printf '%s\n' "$BERKAS" > "$DIR_CADANGAN/.cadangan-terakhir"
