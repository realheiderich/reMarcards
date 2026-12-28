#!/bin/bash
# Spielt ausgabe/remarcards auf das Tablet. Vorher werkzeuge/bauen.sh ausführen und die App auf dem Tablet schließen.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f ausgabe/remarcards/resources.rcc ] || { echo "Erst werkzeuge/bauen.sh ausführen." >&2; exit 1; }
[ ! -e ausgabe/remarcards/UNFERTIG ] || { cat ausgabe/remarcards/UNFERTIG >&2; exit 1; }
source werkzeuge/geraet.sh

VERSION=$(fern "sed -n 's/^IMG_VERSION=\"*\([0-9.]*\).*/\1/p; s/^VERSION_ID=\"*\(3\.[0-9.]*\).*/\1/p' /etc/os-release | head -n 1")
case "$VERSION" in
  3.28*|3.29*) ;;
  *) echo "Geräte-Software „${VERSION:-unbekannt}“: AppLoad 0.6.0 ist nur für 3.28 und 3.29 freigegeben."
     read -r -p "Trotzdem fortfahren? (j/n) " a; [ "$a" = j ] || exit 1 ;;
esac
fern "[ -f $HEIM/xovi/extensions.d/appload.so ] && mkdir -p $APPS" || { echo "AppLoad fehlt auf dem Tablet." >&2; exit 1; }

# Erst vollständig übertragen, dann austauschen.
COPYFILE_DISABLE=1 tar -C ausgabe -cf - remarcards | fern "set -e
  N=$HEIM/remarcards-neu; rm -rf \$N; mkdir -p \$N; tar -C \$N -xof -
  $STOPP
  rm -rf $APPS/remarcards; mv \$N/remarcards $APPS/; rmdir \$N"
fern "cat $APPS/remarcards/resources.rcc" | cmp - ausgabe/remarcards/resources.rcc || { echo "Nicht richtig angekommen, bitte noch einmal." >&2; exit 1; }
echo "Fertig. In AppLoad auf „Reload“ tippen, dann „reMarcards“ öffnen."
