#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

PYFTSUBSET="${PYFTSUBSET:-pyftsubset}"
SUMBER="${SUMBER:-${TMPDIR:-/tmp}/material-symbols-outlined.full.woff2}"
TUJUAN="src/app/fonts/material-symbols-outlined.woff2"
URL='https://github.com/google/material-design-icons/raw/master/variablefont/MaterialSymbolsOutlined%5BFILL%2CGRAD%2Copsz%2Cwght%5D.woff2'

if [ ! -f "$SUMBER" ]; then
  echo "Mengunduh font penuh ke $SUMBER …"
  curl -fsSL -o "$SUMBER" "$URL"
fi

IKON=$(
  {
    grep -rhoE 'nama="[a-z_0-9]+"' src
    grep -rhoE 'ikon="[a-z_0-9]+"' src
    grep -rhoE 'ikon: "[a-z_0-9]+"' src
    grep -rhoE 'nama=\{[^}]*\}' src | grep -oE '"[a-z_0-9]+"'
  } | grep -oE '[a-z_0-9]+' | sort -u
)
GLYPHS=$(printf '%s\n' $IKON | sed 's/\(.*\)/\1,\1.fill/' | paste -sd, -)

"$PYFTSUBSET" "$SUMBER" \
  --glyphs="$GLYPHS" \
  --text="abcdefghijklmnopqrstuvwxyz_0123456789" \
  --layout-features=rlig,rclt \
  --no-layout-closure \
  --glyph-names \
  --ignore-missing-glyphs \
  --flavor=woff2 \
  --output-file="$TUJUAN"

echo "Ikon dipakai : $(printf '%s\n' $IKON | wc -l | tr -d ' ')"
echo "Hasil        : $TUJUAN ($(du -h "$TUJUAN" | cut -f1))"
