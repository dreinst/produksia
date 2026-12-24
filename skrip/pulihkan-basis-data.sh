#!/usr/bin/env bash

set -euo pipefail
# shellcheck source=skrip/lib-basis-data.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib-basis-data.sh"

BERKAS="${1:-}"
if [ -z "$BERKAS" ]; then
  [ -f "$DIR_CADANGAN/.cadangan-terakhir" ] || galat "Tidak ada berkas cadangan yang diberikan dan $DIR_CADANGAN/.cadangan-terakhir belum ada. Jalankan skrip/cadangkan-basis-data.sh lebih dulu."
  BERKAS="$(cat "$DIR_CADANGAN/.cadangan-terakhir")"
fi
[ -f "$BERKAS" ] || galat "Berkas cadangan tidak ditemukan: $BERKAS"

URL="$(baca_database_url)"
[ "${IZINKAN_NON_LOKAL:-0}" = "1" ] || pastikan_lokal "$URL"
NAMA_DB_SUMBER="$(nama_basis_data "$URL")"

[ "$DB_UJI_PEMULIHAN" != "$NAMA_DB_SUMBER" ] ||
  galat "DB_UJI_PEMULIHAN ($DB_UJI_PEMULIHAN) sama dengan basis data pengembangan. Pemulihan harus ke basis data terpisah."

URL_UJI="$(url_libpq "$(url_untuk_basis_data "$URL" "$DB_UJI_PEMULIHAN")")"
URL_ADMIN="$(url_libpq "$(url_untuk_basis_data "$URL" "postgres")")"

pesan "== Pemulihan cadangan ke basis data uji =="
pesan "Berkas       : $BERKAS"
pesan "Basis data   : $DB_UJI_PEMULIHAN (dibuat ulang; basis data pengembangan '$NAMA_DB_SUMBER' tidak disentuh)"
pesan "pg_restore   : $(pg_restore --version)"

psql --quiet --no-psqlrc "$URL_ADMIN" -c "DROP DATABASE IF EXISTS \"$DB_UJI_PEMULIHAN\" WITH (FORCE);" >/dev/null
psql --quiet --no-psqlrc "$URL_ADMIN" -c "CREATE DATABASE \"$DB_UJI_PEMULIHAN\";" >/dev/null
pesan "Basis data uji dibuat ulang."

LOG_PULIH="$(mktemp)"
if pg_restore --no-owner --no-acl --exit-on-error --dbname="$URL_UJI" "$BERKAS" >"$LOG_PULIH" 2>&1; then
  pesan "Pemulihan selesai tanpa galat."
else
  pesan "Pemulihan GAGAL:"
  cat "$LOG_PULIH" >&2
  rm -f "$LOG_PULIH"
  exit 1
fi
rm -f "$LOG_PULIH"

JUMLAH_TABEL="$(psql --quiet --no-psqlrc --tuples-only --no-align "$URL_UJI" -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public';")"
pesan "Tabel di basis data uji: $JUMLAH_TABEL"
pesan ""
pesan "Lanjutkan dengan pemeriksaan keutuhan: skrip/verifikasi-cadangan.sh \"$BERKAS\""
