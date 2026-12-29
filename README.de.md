# reMarcards – Kartenspiele für das reMarkable Paper Pro Move

[English](README.md)

Offiziersskat, Mau-Mau, Sechsundsechzig, Skat und Doppelkopf an einem Tablet: zusammen durch Weiterreichen oder gegen den Computer. Dazu 20 kurze Lektionen. Läuft ohne Internet, auf Deutsch und Englisch.

Kostenlos und ohne Gewähr. Kein Produkt von reMarkable und nicht mit reMarkable verbunden.

**Stand: läuft auf dem Paper Pro Move mit Software 3.29.1.**

| Spiel | Plätze | Computer |
| --- | --- | --- |
| Offiziersskat | 2 | Leicht, Mittel, Stark |
| Mau-Mau | 2 bis 4 | eine Stufe |
| Sechsundsechzig | 2 | Leicht, Mittel, Stark |
| Skat | 3 | Leicht, Mittel, Stark |
| Doppelkopf | 4 | Leicht, Mittel, Stark |

## Einmalig einrichten
**Der Entwicklermodus löscht das Tablet und schwächt seinen Schutz.** Vorher alles mit der Cloud abgleichen.

1. Software-Version prüfen: Settings → General → Software. Nötig ist 3.28 oder 3.29. Automatische Updates ausschalten, nach Schritt 2 noch einmal.
2. Entwicklermodus: auf die Version tippen → Advanced → Developer Mode.
3. Kabel an den Mac. Das Kennwort steht unter Settings → General → Help → About → Copyrights and licenses → GPLv3 Compliance.
4. `ssh root@10.11.99.1`, dort [Vellum](https://github.com/vellum-dev/vellum-cli) nach dessen Anleitung installieren (Tablet braucht WLAN), dann:
   ```
   vellum add appload tripletap
   echo | /home/root/xovi/rebuild_hashtable
   /home/root/xovi/start
   ```

## Werkzeuge am Mac
Nötig sind Python 3, Node und die Xcode-Befehlszeilenwerkzeuge.
```
python3 -m venv .werkzeuge/venv
.werkzeuge/venv/bin/pip install PySide6_Essentials ziglang
```

## App aufspielen
App auf dem Tablet schließen, dann:
```
werkzeuge/bauen.sh
werkzeuge/aufspielen.sh
```
Danach in AppLoad „Reload“ und „reMarcards“ antippen.

## Danach
| Anlass | Schritt |
| --- | --- |
| Tablet neu gestartet | Einschaltknopf dreimal kurz drücken (oder `ssh root@10.11.99.1 /home/root/xovi/start`) |
| vor einem Update | am Tablet `vellum check-os <Version>`: nur aktualisieren, wenn AppLoad sie unterstützt |
| nach einem Update | `.werkzeuge/tablet-schluessel` löschen, dann am Tablet `rebuild_hashtable` und `start` wie oben |
| zurück zum Original | neu starten |

Spielstand sichern: `werkzeuge/sichern.sh` legt ihn nach `~/Documents/Karten-Sicherung`, `werkzeuge/zurueckspielen.sh <Ordner>` holt ihn zurück. Die Sicherung enthält auch die verdeckten Karten der laufenden Runde.

## Entwickeln
```
.werkzeuge/venv/bin/python werkzeuge/vorschau.py      # App am Mac
python3 werkzeuge/alle_tests.py                       # rund 7 Minuten
node werkzeuge/pruefe_lektionen.js
```
Aufbau: [BAUENTWURF.md](BAUENTWURF.md), Spielregeln und Quellen: [spiele/](spiele/). `werkzeuge/karten.py` zeichnet die Kartenbilder neu (braucht Pillow).

## Lizenz
[GPL v3](LICENSE).
