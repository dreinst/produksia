#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
TUJUAN="$PWD/backup"
mkdir -p "$TUJUAN"
set -a; . ./.env.docker; set +a
BERKAS="$TUJUAN/produksia-$(date +%Y%m%d-%H%M).dump"
docker compose --env-file .env.docker exec -T db pg_dump -U produksia -d produksia --format=custom > "$BERKAS"
find "$TUJUAN" -name 'produksia-*.dump' -mtime +30 -delete
echo "$(date '+%F %T') backup: $BERKAS ($(du -h "$BERKAS" | cut -f1))"
if [ -n "${RCLONE_REMOTE:-}" ] && command -v rclone >/dev/null; then
  rclone copy "$BERKAS" "$RCLONE_REMOTE" --quiet && echo "disalin ke $RCLONE_REMOTE"
fi
