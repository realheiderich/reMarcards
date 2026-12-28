#!/bin/bash
# Baut das App-Paket nach ausgabe/remarcards (für AppLoad auf dem Paper Pro Move).
# "bauen.sh probe" packt zusätzlich die Testseite fürs Zudecken ein.
# Fehlt dem Computergegner ein Spiel, liegt im Paket die Datei UNFERTIG, und aufspielen.sh nimmt es nicht.
set -euo pipefail
cd "$(dirname "$0")/.."
ZIEL="${AUSGABE:-ausgabe}/remarcards"
QUELLEN=(app/application.qrc)
if [ "${1:-}" = probe ]; then QUELLEN+=(app/probe.qrc); fi
rm -rf "$ZIEL"
mkdir -p "$ZIEL/backend"
uebersetze() { .werkzeuge/venv/bin/python -m ziglang cc -target aarch64-linux-musl -mcpu=cortex_a55 -static -std=c11 -O2 -s -Wall -Wextra "$@"; }
uebersetze -o "$ZIEL/backend/entry" backend/entry.c
GEGNER=(backend/gegner/gegner.c)
for art in offizier sechs skat doko; do
  if [ -f "backend/gegner/$art.c" ]; then GEGNER+=("backend/gegner/$art.c"); else
    GEGNER+=("-DOHNE_$(echo "$art" | tr a-z A-Z)")
    echo "UNFERTIG: Computergegner ohne $art" | tee -a "$ZIEL/UNFERTIG" >&2
  fi
done
uebersetze "${GEGNER[@]}" -o "$ZIEL/backend/gegner"
.werkzeuge/venv/bin/pyside6-rcc --binary --no-compress -o "$ZIEL/resources.rcc" "${QUELLEN[@]}"
cp app/manifest.json app/icon.png "$ZIEL/"
chmod 755 "$ZIEL/backend/entry" "$ZIEL/backend/gegner"
xattr -cr "$ZIEL"
for p in entry gegner; do
  file "$ZIEL/backend/$p" | grep -q 'ARM aarch64.*statically linked' || { echo "$p ist kein statisches ARM-Programm" >&2; exit 1; }
done
du -sh "$ZIEL"
