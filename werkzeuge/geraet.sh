# Gemeinsames für die Skripte, die mit dem Tablet sprechen (per USB-Kabel, Entwicklermodus an).
ADRESSE="${TABLET:-10.11.99.1}"
HEIM="${HEIM:-/home/root}"
APPS=$HEIM/xovi/exthome/appload
DATEN=$HEIM/.local/share/remarcards
# Beendet das Hintergrundprogramm (das Tablet hat kein pkill). [e] verhindert, dass der Befehl sich selbst findet.
# Bei offener App überhört es das Signal: dann abbrechen, sonst stürzt die Tablet-Oberfläche ab.
STOPP='P=${PROC:-/proc}
  ist() { tr "\0" " " < $1/cmdline 2>/dev/null | grep -q "backend/[e]ntry /tmp/remarcards.sock"; }
  for p in $P/[0-9]*; do
    if ist $p; then
      kill -USR1 ${p#$P/}; sleep 1
      if ist $p; then echo "Die App ist noch offen. Erst auf dem Tablet schließen." >&2; exit 1; fi
    fi
  done'

# Eigene Liste, weil das Tablet bei jedem Update einen neuen Schlüssel bekommt.
SCHLUESSEL="$PWD/.werkzeuge/tablet-schluessel"

# Eine Verbindung für alle Schritte, damit das Kennwort nur einmal nötig ist.
ABLAGE="$(mktemp -d)"
fern() { ssh -o ControlMaster=auto -o ControlPath="$ABLAGE/ssh" -o ControlPersist=60 -o ConnectTimeout=5 \
  -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile="$SCHLUESSEL" "root@$ADRESSE" "$@"; }
trap 'ssh -o ControlPath="$ABLAGE/ssh" -O exit "root@$ADRESSE" 2>/dev/null; rm -rf "$ABLAGE"' EXIT

fern true || { echo "Tablet nicht erreichbar. Kabel angesteckt, Tablet entsperrt, Entwicklermodus an?
Nach einem Update des Tablets zuerst löschen: $SCHLUESSEL" >&2; exit 1; }
