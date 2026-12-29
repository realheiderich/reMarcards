# Bauentwurf: reMarcards fürs reMarkable Paper Pro Move

Verbindlich für alle, die hier bauen. Abweichungen erst hier eintragen, dann bauen. Stand 28.12.2026.
Hier steht das Gemeinsame. Was nur ein Spiel betrifft (Regeln, Seite, Computer, Lektionen, Prüffälle), steht in `spiele/`:
[Offiziersskat](spiele/offizier.md) · [Mau-Mau](spiele/maumau.md) · [Sechsundsechzig](spiele/sechs.md) · [Skat](spiele/skat.md) · [Doppelkopf](spiele/doko.md)

**UNBELEGT** = nur am Tablet zu klären, gesammelt im letzten Abschnitt. Herleitungen, Messungen und Versuchscode: `.werkzeuge/entwurf/` (nicht eingecheckt).

## Ziel
Klassische Kartenspiele **lernen** und **gegeneinander** spielen, alle an **einem** Tablet, ohne Netz. Freie Plätze übernimmt der Computer.
Kein Spielkram: keine Abzeichen, keine Serien, keine Animationen. Was die App behauptet, muss stimmen. Verdeckte Karten bleiben verdeckt, auch für den Computer.

| Spiel | Plätze | Tablet | Wechsel je Spiel (simuliert) |
| --- | --- | --- | --- |
| Offiziersskat | 2 | liegt in der Mitte, nichts wird verdeckt | 0 |
| Mau-Mau | 2–4 | wandert | 2 / 3 / 4 Menschen: 14 / 21 / 26 |
| Sechsundsechzig | 2 | wandert | 13 |
| Skat | 3 | wandert | 2 Menschen + Computer 16, 3 Menschen 27 |
| Doppelkopf | 4 | wandert | 2 Menschen + 2 Computer 19, 3 + 1: 32, 4 Menschen 45 |

Allein gegen den Computer: überall 0. Ein Wechsel kostet rund 3,3 s Gerätezeit (UNBELEGT).

## Entscheidungen
| Frage | Entscheidung | Grund |
| --- | --- | --- |
| Name | „reMarcards“, Kennung `remarcards` | Wunsch des Inhabers. Liegt nah an der Marke reMarkable: vor einer Veröffentlichung noch einmal ansprechen |
| App-Weg | AppLoad, QML + JavaScript, `resources.rcc` | wie die Schach-App |
| Eigene App | ja, Bausteine einmal aus der Schach-App reMattable (`../chessable`) **kopieren** | anderer Inhalt; jede App muss für sich gebaut werden können |
| Regeln, Sicht, Runde | reines JavaScript in `app/logik` | dieselben Dateien in Node-Tests und auf dem Gerät |
| Computergegner | eigener Prozess `backend/gegner` in C; nur Mau-Mau in JavaScript | QML läuft in der Tablet-Oberfläche selbst, langes Rechnen dort hielte alles an. Die Prozessgrenze hält verdeckte Karten fern |
| Fremde Programme, Kartenbilder | keine | nichts passt nach Lizenz und Zweck; Karten zeichnet ein eigenes Skript |
| Rücknahme | nie | nach jeder Handlung kann Verdecktes bekannt sein |
| Farbe | keine | baut sich auf dem Move sichtbar langsamer auf; Umrisse leisten dasselbe |
| Lernstand | einer für das Tablet | keine Konten |

## Ordner
```
app/manifest.json  icon.png  application.qrc
app/ui/*.qml       app/logik/*.js     app/daten/lektionen.js     app/karten/*.png
backend/entry.c    backend/gegner/*.c
spiele/*.md        werkzeuge/         tests/
.werkzeuge/        geladene Programme und Entwürfe, nie im Git
```
Regeln für JavaScript wie in `../chessable/BAUENTWURF.md` (ES2016, `.pragma library`, keine Uhr und kein Zufall im Inneren). Eigenes Repo seit 28.12.2026. Keine echten Namen in Tests und Beispielen.

**Aus der Schach-App**, Stand `52b851e` vom 28.12.2026. Mit Etappe 1a kamen der Kern von `entry.c`, `Zeile`, `Kopf`, `Knopf`, `Main`, `werkzeuge/ersatz/net`, `bauen.sh`, `geraet.sh`, `aufspielen.sh`, `vorschau.py`, `alle_tests.py`; der Rest folgt in 1b:
- unverändert: `Warten`, `Zeile`, `tests/lade.js`, `werkzeuge/ersatz/net`
- angepasst: `Kopf` (‹ bei x 48, Titel mittig, zweite Zeile), `Knopf` (Farbzeichen als Bild; blass = Rand 1, nimmt nichts an), `Main`, `Zustand` (Verbinden, Laden, Speichern, Meldungen), `SeiteStart`, `SeiteLektionen`, `entry.c`, `bauen.sh`, `geraet.sh`, `aufspielen.sh`, `sichern.sh`, `zurueckspielen.sh`, `verbinden.sh`, `vorschau.py`, `alle_tests.py`, `backend_test.py` samt `falsche_engine.py` (hier `falscher_gegner.py`), `manifest.json`
- nicht kopiert: `.werkzeuge/venv` (PySide6, Zig, 786 MB) wird ein Verweis auf `../chessable/.werkzeuge/venv`, kein Download
- später: `lernen.js` (nur Wiederholungsabstände und „17 von 20“) mit den Aufgaben; die Cloud-Sicherung als PDF (Einführen auf dem Move bewährt, Zurückholen noch nicht; ihre Typen 5–7 hier neu vergeben, 5 ist belegt)
- nur Vorbild: `SeiteNeuePartie`, `SeitePartie`, `SeiteLektion`, `maschine.js`

## Aufteilung beim gemeinsamen Bauen (28.12.2026, abgeschlossen; gilt wieder, wenn mehrere bauen)
Mehrere bauen gleichzeitig im selben Ordner. **Jede Datei hat einen Besitzer**; fremde Dateien nur lesen, Wünsche in den Bericht.

| Wer | Dateien |
| --- | --- |
| Grundgerüst und Mau-Mau | `app/logik/{karten,spiele,tisch,runde,maumau,maumau_spieler}.js`, `app/ui/*` außer den Seiten der Spiele, `SeiteMaumau`, `werkzeuge/vorschau.py`, `alle_tests.py`, `tests/{spiele,sicht,tisch,maumau,ordnung}.test.js`, `tests/maumau_ui_test.py` |
| Gegner und Lernen | `backend/entry.c`, `backend/gegner/{gegner.h,gegner.c,offizier.c}`, `app/logik/gegner.js`, `app/ui/SeiteLektion*.qml`, `app/daten/lektionen*.js` außer denen der Spiele, `bauen.sh`, `geraet.sh`, `werkzeuge/pruefe_lektionen.js`, `tests/{backend,gegner}*`, `tests/lektion*` |
| je Spiel (`sechs`, `skat`, `doko`) | `app/logik/<art>.js`, `backend/gegner/<art>.c` (eigene Köpfe `<art>_*.h`), `app/ui/Seite<Art>.qml`, `app/ui/Ende<Art>.qml`, `app/daten/lektionen_<art>.js`, `tests/<art>.test.js`, `tests/<art>_gegner.test.js`, `tests/<art>_ui_test.py`, `spiele/<art>.md` |

- Neue Dateien in `app` selbst in `app/application.qrc` eintragen (eine Zeile, gezielt einfügen, nie die Datei neu schreiben).
- `app/logik/<art>.js` steht als leeres Gerüst (`SPIEL = null`) und ist in `spiele.js` schon angemeldet: Sobald `SPIEL` gefüllt ist, gibt es das Spiel.
- Skatordnung samt Null, `ohne`, `saat`/`weiter`/`zahl` stehen in `karten.js`. Was nur ein Spiel braucht, bleibt in dessen Datei.
- C-Programm: `gegner.h` ist die Schnittstelle. Allein übersetzen: `clang -std=c11 -O2 -Wall -Wextra -DOHNE_SKAT … backend/gegner/gegner.c backend/gegner/<art>.c`. Alle Namen außer der einen `Spiel`-Struktur sind `static`.
- Die Stufe steht im Auftrag als Feld `stufe=leicht|mittel|stark`.
- Zwischenstände, Übersetztes und Protokolle in den eigenen Ordner `.werkzeuge/bau/<art>/`, nie nach `/tmp`.

## Datenformen
- **Karte**: Farbe `k p h o` (Kreuz, Pik, Herz, Kar**o**) + Wert `A Z K D B 9 8 7` (Z = Zehn), z. B. `hZ`. Verdeckt `x`, leer `""`. Gleiche Karten im Doppelkopf tragen denselben Text: Was nicht zu unterscheiden ist, kann nichts verraten.
- **Kartenliste**: mit Wiederholung. `ohne(liste, k)` entfernt genau **eine** Karte, Vergleiche zählen.
- **Platz**: 0–3 im Uhrzeigersinn. `-1` = niemand; als Sicht: „was alle sehen“.
- **Handlung**: Text mit Leerzeichen, z. B. `spiele kA`. Gespeichert mit Platz davor: `0 spiele kA`.
- **`art`** = welches Spiel (`offizier maumau sechs skat doko`), **`trumpf`** = Trumpffarbe oder Spielart.
- **Verlauf**: öffentliche Texte `"<Platz> <Handlung>"` und Folgen (`"1 deckt hA"`). Verdecktes fehlt: Beim Drücken steht nur `"2 druecke"`. Höchstens 60 Einträge, `vorher` zählt den Rest.

**Zustand** (vollständig, verlässt `app/logik` nie): `{art, regeln, phase, amZug, geber, verlauf, …}`; Stichspiele dazu `trumpf`, `stich` und `letzter` (Karten in Spielfolge), `letzterVon` (wer den vorigen Stich ausspielte), `gewinner` (Platz je Stich), `augen` und `stiche` (Zahl je Platz), `gelegt` (je Platz die Karten, Stelle i = Stich i). `phase` endet immer mit `"ende"`, dann `amZug: -1`.

**Sicht** (nur Zahlen, Texte, Wahrheitswerte, Listen): `{art, platz, phase, amZug, erlaubt, zwischenruf, geber, verlauf, vorher, neuAb, …}`.
- Wird als **Positivliste** aufgebaut, nie durch Kopieren und Streichen.
- Enthält alles, was dieser Platz je offen gesehen hat (**Wissen**): gefallene Karten, eigene gedrückte Karten, eigener Stand. Computer und Lernteil dürfen das nutzen. Die Oberfläche zeigt nur, was man nach den Regeln nachsehen darf (**Anzeige**).
- `erlaubt` darf auch bei Plätzen gefüllt sein, die nicht dran sind. Dran ist nur, wer `amZug` ist.
- `neuAb` = Stelle im Verlauf nach dem letzten eigenen Zug, auf der Deckseite für den, der das Tablet gleich nimmt. Ist ein Computer dran, für den nächsten Menschen in Platzfolge.

## Spielschnittstelle
Je Spiel eine Datei mit genau einer Auskunft:
```js
var SPIEL = { name, plaetze: [2] | [2,3,4] | [3] | [4], verdeckt: bool, phasen: {name: "offen"|"allein"},
  regeln: {},                                  // Schalter mit Voreinstellung, sonst leer
  schluss: "stich" | "antwort" | "",           // was schluss() legt: letzter Stich, nur die Antwort (66), nichts (Mau-Mau)
  runde: { geber(geber, ergebnis, n) → Platz,  // nächster Geber
           zuEnde(punkte) → bool, beenden(punkte) → bool },   // Runde fertig; darf man aufhören; punkte immer samt dem gerade fertigen Spiel
  blatt(regeln) → [Karte],                     // alle Karten, auch doppelte
  neu(karten, geber, regeln, n) → Zustand,     // schon gemischt, Gebereihenfolge wie am Tisch
  erlaubt(sicht) → [handlung],                 // bekommt NUR die Sicht: kann nichts verraten
  handle(zustand, platz, handlung),            // ändert die Kopie, die spiele.js übergibt
  sicht(zustand, platz) → Felder,
  ergebnis(zustand) → null | {sieger: [platz], punkte: [n], augen?, rechnung: [[text, punkte|""]], …} };
```
- `spiele.js`: `neu`, `mische(art, regeln, zufall)`, `passt(art, regeln, karten)` (Prüfung beim Laden), `sicht(z, platz)`, `handle(z, platz, text)` → neuer Zustand oder **null**, `ergebnis(z)`.
- `karten.js`: `mische` (Fisher-Yates), `ohne`, `summe`, Skatordnung (`gruppe`, `rang`, `schlaegt`), dazu `saat`, `weiter`, `zahl`: eine Zufallsfolge aus der gespeicherten Kartenfolge, damit Neumischen (Mau-Mau) beim Nachspielen dasselbe ergibt. Zufall kommt aus `Math.random` in `Zustand.qml`; in Qt speist er sich aus dem Zufall des Betriebssystems.
- **Phasen**: `offen` = am Tisch, jeder darf hinsehen (Trumpfwahl im Offiziersskat, Reizen). `allein` = nur mit aufgedecktem Blatt.
- **Einsicht** (Skat): Jeder Mensch sieht einmal sein Blatt und bucht `gesehen`. `erlaubt` ist bei allen gefüllt, die noch fehlen; `wartetAuf()` nennt den nächsten, auch wenn ein Computer dran ist. Die Computer rechnen derweil schon.
- **Zusammen gebuchte Handlungen** (`druecke` + `sage`, `paar` + `zudecke`): `handle` nimmt eine Liste, alles oder nichts, mit **einem** Speichervorgang.

### `tisch.js` – der Einzige, der alles weiß
`neu(art, spiel, plaetze, regeln)` legt den Tisch an: `spiel` = `{karten, geber, handlungen}`, frisch gegeben mit leerer Liste, sonst wird nachgespielt; `heil` ist falsch, wenn dabei am Ende etwas Ungültiges wegfiel. Der Zustand liegt in einer lokalen Variable, von außen nicht erreichbar.

| Aufruf | Wirkung |
| --- | --- |
| `sicht()` | Sicht des Platzes mit offenem Blatt, sonst die öffentliche. In offenen Phasen enthält sie `erlaubt` dessen, der dran ist, aber nur, wenn es ein Mensch ist |
| `wartetAuf()` | Platz, der das Tablet bekommen muss, sonst −1; in offenen Phasen und bei nur einem Menschen immer −1 |
| `deckeAuf()` / `verdecke()` | öffnet, wen `wartetAuf()` nennt, auch zur Einsicht / schließt; bei nur einem Menschen ohne Wirkung |
| `ruhe(an)` | hält die Computer an, sobald *Blatt* (Skat) oder *Ansage* (Doppelkopf) getippt ist, bei nur einem Menschen während der Rückfrage zur Ansage: laufender Auftrag verfällt, `auftrag()` ist null. Bei mehreren Menschen wird ein offenes Blatt zuerst gedeckt. Jeder Ausgang gibt sie wieder frei: Ansage, *Zurück*, noch einmal *Blatt*, *Nein*, ‹ und 2 Minuten ohne Berührung. Danach zählt die feste Zeit des Computers neu |
| `zeige(platz)` | nur beim Reizen: ein Mensch sieht in sein Blatt, ohne Zug |
| `rufe(platz)` | nur Doppelkopf: öffnet nach dem Halten das Blatt dieses Menschen für eine Ansage außer der Reihe, ohne `deckeAuf()`; `wartetAuf()` bleibt gleich. Nach der Ansage wird gedeckt, außer er ist selbst dran. Wird nicht gespeichert. Das Ergebnis hängt nie davon ab, ob dieser Platz etwas sagen darf |
| `handle(text)` | gilt für den Platz mit offenem Blatt, in offenen Phasen für den, der dran ist, nie für einen Computer. Nimmt auch eine Liste |
| `auftrag()` / `antworte(text)` | Sicht des Computers, der rechnen soll, sonst null; bei der Einsicht auch, während Menschen ihr Blatt ansehen, und deren `gesehen` lässt ihn nicht verfallen / seine Antwort, geprüft wie jede Handlung |
| `ergebnis()`, `heil`, `speicher()` | `speicher()` = `{karten, geber, handlungen}`, nur für `Zustand.qml` |

- **Sind mehrere Menschen dabei, wird sofort nach dem eigenen Zug gedeckt, auch wenn ein Computer folgt.** Ausnahme: Derselbe Mensch ist gleich wieder dran.
- **Genau ein Mensch**: Blatt immer offen, keine Deckseite.
- **Letzter Stich**: Fehlt nur noch er (in Sechsundsechzig nur noch die Antwort), ist `wartetAuf()` −1 und `auftrag()` null. `Zustand.qml` ruft 1 s später `schluss()`, auch nach einem Neustart: `tisch.js` legt und speichert die restlichen Karten, alle liegen zugleich da. Nach weiteren 1,5 s kommt das Ende. Sonst spielt die App nie eine Karte von selbst: Der ausbleibende Wechsel verriete, dass jemand keine Wahl hat.
- „Offen“ wird nie gespeichert: Mit mehreren Menschen beginnt jeder Neustart gedeckt, bei nur einem ist das Blatt gleich offen.
- `spiele.js` und `tisch.js` bindet nur `Zustand.qml` ein.

### Runde und Speicher
„Spiel“ = einmal geben bis zur Abrechnung, „Runde“ = mehrere Spiele mit Punktestand (`runde.js`). Den ersten Geber lost die App aus. Was je Spiel abweicht, steht in `SPIEL.runde`: nächster Geber (66: nach 0 Punkten derselbe), Ende der Runde, ab wann *Beenden* geht, zusätzliche Wertung (Skat).

| Datei | Inhalt | wann |
| --- | --- | --- |
| `stand` | `{fassung: 1, namen, wahl, lektionen}` | bei jeder Änderung |
| `runde` | `{fassung: 1, nr, art, regeln, plaetze: [{name} \| {stufe}], punkte: [[n]], spiel: {karten, geber, handlungen} \| null}` | nach **jeder** Handlung, zuerst gleich nach dem Geben. `punkte` bekommt die Zeile erst mit *Weiter* oder *Beenden*, im selben Vorgang wie das nächste Geben (nach dem Ende der Runde `spiel: null`); bis dahin zählt die Seite `ergebnis()` dazu |
| `runden` | je beendeter Runde eine Zeile, ohne Karten | am Ende (letzte Etappe) |

Schreiben, `.alt` und Prüfen beim Laden wie in der Schach-App. Beim Laden werden die Handlungen nachgespielt; Ungültiges am Ende fällt weg. Größtes gemessenes Spiel 3,2 KB. Die Datei enthält alle Karten im Klartext, lesbar nur mit Kabel und Kennwort.

**Stand 28.12.2026, Grundgerüst fertig.** Abweichungen und Ergänzungen, mit denen gebaut wurde:
- `SPIEL` hat zusätzlich `mitten` (Wörter, nach denen der Zug noch nicht vorbei ist), `takt` (feste Computerzeit je Phase, sonst 1500 ms), `stichzahl` (Zahl oder `z => Zahl`), `schalter` (Aufschriften für `SeiteNeu`), `stufen` (nur Mau-Mau: `["computer"]`) und `runde.spiele` (feste Spielzahl).
- `antworte(text)` legt nichts auf den Tisch: Der Tisch merkt sich den Plan, `auftrag()` rechnet darauf weiter, und erst `uebernimm()` führt den ganzen Zug auf einmal aus. So kann die Oberfläche die feste Zeit halten, und bei `ruhe` verfällt der Plan, ohne dass etwas zu sehen war. Dazu `tisch.nurNochSchluss()`.
- `stand` = `{fassung: 1, wahl: {art: {plaetze: ["mensch" | Stufe | "frei"], regeln}}, lektionen: [id]}`; `namen` kommt mit den eigenen Namen. Bis dahin heißen alle „Spieler 1“ …, Computer „Computer“ oder „Computer 1“ …
- Eine unlesbare Runde wird als `runde-unlesbar` aufgehoben.
- Bei mehreren Menschen kommt die Abrechnung erst, wenn fertig gedeckt ist (2,1 statt 1,5 s).
- Die Startseite zeigt rechts, wer das Tablet bekommt; ist niemand dran, „Spiel 3“ oder „Spiel 3 von 6“. *Runde beenden* geht dort immer, `runde.beenden` gilt nur für die Abrechnungsseiten.
- Punkt an einer neuen Karte: überall unter dem Farbzeichen, wie in `spiele/maumau.md`.
- Bausteine der Tischseiten: `Blattfeld`, `Stich`, `Handfeld`, `Angabe`, `Blaetter`, `Endeknoepfe`.

## Tisch und Weiterreichen
**Offiziersskat** liegt flach in der Mitte, siehe dort. **Alle anderen Spiele** haben eine einzige Anordnung, immer aufrecht: Tisch oben, ein Handfeld unten. Man muss das Tablet ohnehin aufnehmen: Beim bloßen Ankippen zeigt man dem Gegenüber sein Blatt.

### Ablauf eines Wechsels
| Schritt | wer | was |
| --- | --- | --- |
| 1 | Anna | tippt eine Karte an (Rahmen 8 px), dann ihren leeren Platz auf dem Tisch: gelegt, gespeichert, unwiderruflich. Unerlaubte Karten nehmen keinen Rahmen an |
| 2 | App | deckt zu (unten). Ein voller Stich bleibt 1 s groß, wird dann klein. Erst danach, frühestens nach 2 s, steht im Streifen „Ben · halten“ |
| 3 | Ben | nimmt das Tablet, sieht vorigen und laufenden Stich und Ansagen |
| 4 | Ben | hält den Streifen 600 ms: schwarz, weiß, dann seine Karten |

- **Halten statt Tippen**, in der Mitte des Tischs: Beim Greifen liegt leicht ein Finger auf dem Glas. Ein zweiter Finger bricht ab (`MultiPointTouchArea` mit eigenem Zeitgeber).
- **Voriger Stich** bleibt für alle klein sichtbar (E): Beim Weiterreichen hätte ihn der Nächste sonst nie ganz gesehen. Ältere zeigt die App nicht.
- **Kein Augenstand, kein Hinweis** vor dem Ende, auch nicht im eigenen Blatt. Einzige Ausnahme: beim Skat der Hinweis zum Reizwert vor der Ansage.
- **Computer**: Jede Karte erscheint nach genau 1,5 s, egal wie lange gerechnet wurde. Kürzer oder länger verriete, ob er eine Wahl hatte. Gemessen ab Beginn des Zugs, nicht je Auftrag; Reizen und Ansagen haben beim Skat eigene feste Zeiten; im Doppelkopf erscheinen Vorbehalte ebenso nach 1,5 s, eine Ansage und die Karte danach zusammen.
- **Endgültiges** (Melden, Zudecken, Passe, Skat aufnehmen, Ansagen bei Skat und Doppelkopf, Aufgeben, *Runde beenden*, dazu *Beenden*, solange die Runde weitergehen könnte): Rückfrage an anderer Stelle. *Nein* liegt dort, wo eben getippt wurde. Nach jedem Umschalten 400 ms Sperre. Ohne Rückfrage, weil zwei bewusste Tipps oder Halten nötig sind oder nichts verloren geht: Karte legen, Trumpf im Offiziersskat, Ziehen, *Fertig*, Bieten, *Ja* beim Reizen, Tauschen.

### Seite
```
   76  [‹]            Titel                   ‹ x 48, 112 × 112 · Titel 48 px, mittig
  196  Tisch: voriger Stich klein, laufender Stich groß, Namen, Ansagen: nur Öffentliches
  856         ┃  Ben · halten  ┃              Streifen x 277, 400 × 130; offen dort Fertig / Zurück, y 869, 400 × 104
 1008 ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓        Deckfläche 858 × 612, x 48, bis 1620
```
Deckfläche offen: Knopfreihe y 1020 (104 hoch), Karten y 1144 und 1314.
**Alles, was nur bei offenem Blatt zu sehen ist, liegt in der Deckfläche**: Karten, Knöpfe, Punkt an der neuen Karte, Rückfragen. Schon das Nachbild eines Knopfs kann ein Blatt verraten. *Fertig* und *Zurück* dürfen im Streifen stehen, solange sie immer gleich aussehen; hängt ihr Aussehen vom Blatt ab, gehören sie in die Knopfreihe.
Der Kopf hat wahlweise eine zweite Zeile (28 px); lange Titel 36 px.
Schrift, Knöpfe und Sperrzone oben (75 px) wie in der Schach-App.

### Decken (`Deckfeld.qml`)
| Zeit | Deckfläche | Anzeigeart |
| --- | --- | --- |
| 0 ms | Karten und Knöpfe aus dem Szenenbaum entfernen, Fläche schwarz | `Fast` |
| 350 ms | weiß | `Fast` |
| 700 ms | Muster | `UI` |
| 1050 ms | Vollauffrischung `ghostBuster.forceClearNow` (Modul `xofm.libs.ghostbuster`, nur in try/catch); fehlt sie: noch einmal schwarz, weiß, Muster | |
| 2100 ms | fertig (`gedeckt()`), mit und ohne Vollauffrischung gleich lang; erst jetzt kommt der Streifen | |

- **Beim Aufdecken noch einmal schwarz und weiß** (Blatt nach 700 ms): Alle teilen sich ein Handfeld, auf weißem Grund wäre ein Rest des vorigen Blatts am besten zu lesen.
- **Muster**: festes Rauschen aus Kästchen 8 × 8 px, je zur Hälfte schwarz und weiß, immer dasselbe Bild, ohne Aussparung.
- Die Tabelle nennt die Namen aus `DisplayMethodArea`. AppLoad vertauscht zwei davon: `DisplayMethodArea.UI` ergibt auf dem Tablet „Content“ (hier gewollt) und umgekehrt.
- **Gedeckt wird auch**, wenn ‹ die Seite verlässt (erst decken, dann wechseln), nach 2 Minuten ohne Berührung, beim Verkleinern der App und wenn die Uhr mehr als 3 s springt (Aufwachen, 1-s-Takt). Bei genau einem Menschen nie. **Und bei Einschalttaste und Klapphülle** (Typ 105): Beim ersten Tablet-Test am 28.12.2026 lag das Blatt nach dem Wecken noch offen. Vermutung: Das Tablet hing am Kabel und schlief nicht wirklich, darum sprang die Uhr nicht. Taste und Hülle liest `entry` jetzt mit; ein schon gedecktes Feld wird dabei noch einmal gereinigt. Taste, Verkleinern, Uhrsprung und Frist überwacht `Deckfeld` selbst, damit keine Seite es vergisst; die Seite meldet nur Berührungen (`beruehrt()`).

### Karten
200 × 300 px (19,2 × 28,8 mm), klein 100 × 150 zum Ansehen. Je Karte und Größe ein PNG, nichts wird in QML skaliert.
Oben links und gedreht unten rechts Wert (68 px) und Farbzeichen (46 px), in der Mitte großes Zeichen oder Buchstabe; klein 40 und 34 px, nur oben links. Die Zehn zeigt „10“, nie „Z“, auch wo eine Skizze „Z“ schreibt. Rückseite: Ausschnitt des Musters. Farbzeichen für Tisch und Knöpfe sind eigene PNG (112, 96, 64, 34 px), keine Schriftzeichen. Alles zeichnet `werkzeuge/karten.py`, Vorlage `.werkzeuge/entwurf/versuch-weiterreichen/karten.py` (braucht PIL: mit `python3` aufrufen, im venv fehlt es). **Kreuz und Pik voll schwarz, Herz und Karo nur Umriss.** Keine Bildfiguren: Sie kosten Platz und bringen Nachbilder. Trumpf liegt links, dann Kreuz, Pik, Herz, Karo; bei Null nur nach Farben.

| Handkarten | Reihen | Schritt | kleinste Tippfläche |
| --- | --- | --- | --- |
| 1–4 / 5 / 6 | 1 | 200 / 164 / 131 | 19,2 / 15,8 / 12,6 mm |
| 7–8 / 9–10 / 11–12 | 2, bei ungerader Zahl oben eine mehr | 200 / 164 / 131 | 16,3 / 15,8 / 12,6 mm |
| 13–14 / 15–16 | 2 | 109 / 94 | 10,5 / 9,0 mm |
| ab 17 (nur Mau-Mau) | 4 Reihen zu 8, kleine Karten | 94 | 9,0 mm |

### Übrige Seiten
- **Start**: *Weiterspielen* (rechts „Skat · Anna“), darunter *Runde beenden* mit Rückfrage (ein fertiges Spiel zählt noch, ein laufendes nicht); *Lernen*; je Spiel eine Zeile. Es gibt höchstens eine offene Runde; solange sie offen ist, fehlen die Zeilen der Spiele.
- **Sprache**: letzte Zeile der Startseite, Deutsch oder Englisch, gemerkt in `stand`. Beim ersten Start wie das Tablet, sonst Englisch; ältere Stände bleiben deutsch. Der Code spricht nur Deutsch: `sprache.js` tauscht Texte beim Anzeigen nach `daten/englisch.js`, Bube und Dame bekommen Bilder mit J und Q. Neue Texte dort eintragen, `tests/sprache*` merkt Fehlendes.
- **Neu**: je Platz eine Zeile. Tippen wählt Mensch oder Computer (Leicht, Mittel, Stark; bei Mau-Mau ohne Stufe, Platz 3 und 4 auch *frei*). Mindestens ein Platz ist ein Mensch, im Offiziersskat immer Platz 0 (er sitzt unten). Dazu die Schalter des Spiels. Letzte Wahl vorbelegt. Namen zuerst „Spieler 1“ …, eigene Namen (höchstens 10 Buchstaben, eigenes Buchstabenfeld) in der letzten Etappe.
- **Ende**: Sieger, Rechnung (höchstens 10 Zeilen, gleiche Posten zusammengefasst: „Doppelkopf × 3“), Punktestand, *Weiter*, *Beenden*. Bei Stichspielen alle Stiche klein zum Blättern.

## Computergegner
Ein Verfahren für alle Stichspiele: mögliche Verteilungen der unbekannten Karten ziehen, jede mit offenen Karten durchrechnen, die im Schnitt beste Karte spielen. Beim Doppelkopf ist das zu Beginn zu groß und täte so, als wüssten alle, wer zusammengehört: Dort spielen Faustregel-Spieler jede Verteilung zu Ende, nur die letzten 3 Stiche werden genau gerechnet, beim eigenen Zug die letzten 4. Einzelheiten und Messwerte je Spiel in `spiele/`.
- **Bekommt nur `tisch.auftrag()`** und eine eigene Zufallszahl, nie die Kartenfolge.
- Drei Stufen je Platz: Leicht, Mittel, Stark. Schwächer heißt weniger Voraussicht, nie absichtlich unsinnig. Reizen und Drücken sind auf allen Stufen gleich.
- Alle Suchen laufen nach Uhr. Planwert Tablet: 0,67 Mio. Knoten/s (SCHÄTZUNG, ein Zwanzigstel des Mac). Zum Vergleich: Stockfish ist auf dem Move gemessen rund 13-mal langsamer als am Mac. Gemessen am 28.12.2026: 4- bis 7-mal langsamer als der Mac (Sechsundsechzig 7,8, Doppelkopf 6,7 Mio. Knoten/s), die Reserve ist also groß. Für `messen` muss die Eingabe offen bleiben, sonst brechen Skat und Offiziersskat sofort ab.
- Gleich gute Karten: erst kein Trumpf, dann nach Augen; unter echten Nachbarn (7, 8, 9) zufällig, sonst verriete die Wahl etwas.
- Der Prozess darf sich zu einem Blatt sein Höchstgebot und seine geplante Ansage (Skat) und den Gewinnanteil seines Vorbehalts (Doppelkopf) merken, sonst nichts.
- Wie stark er gegen Menschen ist, ist nicht gemessen. Die App behauptet darüber nichts.

### Hintergrundprogramm (`backend/entry.c`)
Wie in der Schach-App, ohne Bündelung und Cloud-Sicherung. Der Gegner startet erst beim ersten Auftrag. Ablage `$KARTEN_DATEN`, sonst `/home/root/.local/share/remarcards/`.

| Typ | Richtung | Inhalt |
| --- | --- | --- |
| −1, −2, −3 | AppLoad → | beenden, Oberfläche da, Oberfläche weg |
| 1 | Oberfläche → | eine Auftragszeile an den Gegner |
| 2, 3, 4 | Oberfläche → | speichern, laden, anhängen |
| 5 | Oberfläche → | Gegner hart beenden und neu starten |
| 100, 102, 103 | → Oberfläche | bereit (Zahl der gefundenen Tasten), gespeichert, geladen |
| 101 | → Oberfläche | Zeilen des Gegners |
| 104 | → Oberfläche | `neu` oder `aus` (höchstens 3 Neustarts in 60 s) |
| 105 | → Oberfläche | `Taste` oder `Hülle`: `/dev/input/event*` mit Einschalttaste (116, 142) oder Deckelschalter (0), nur mitgelesen |

| Auftrag | Antwort |
| --- | --- |
| `zug <nr> <ms> <saat> <feld>=<wert> …` | `zug <nr> <Handlung>`, z. B. `zug 17 spiele kD`; immer der Text, nie eine Zahl oder Stelle im Blatt |
| `beweise <nr> sicher\|offen\|zufall <feld>=<wert> …` (letzte Etappe und Prüfung der Lektionen) | `beweise <nr> …` |
| `regeln <nr> <feld>=<wert> …` (nur Test) | alle Handlungen, die das C-Programm für erlaubt hält, auch für Plätze, die nicht dran sind |
| `halt` / `messen` | bricht die laufende Rechnung ab / Knoten je Sekunde |

Listen mit `,`, Listen von Listen mit `/`, Leerzeichen als `_`. Eine Rechnung zurzeit; Antworten mit alter Nummer verfallen. Kommt bis `ms + 3000` nichts: Typ 5, einmal wiederholen, dann „Computer ausgefallen. App neu öffnen.“ Ein Faden, höchstens 64 MB.

Gebaut: Zu Typ 5 kommt kein `neu` (die Oberfläche schickt den Auftrag selbst noch einmal), nur `aus`, wenn der Neustart nicht mehr erlaubt ist. `neu` kommt nur nach unerwartetem Ende. Nach −3 endet der Gegner; der nächste Start zählt nicht als Neustart.
Offiziersskat: *Stark* rechnet bis zum Ende der mitgegebenen Zeit, aber mindestens 37 Verteilungen (höchstens 500 ms darüber); die Ansage höchstens 40 Verteilungen in höchstens 1,5 s. Gemessen am Mac: Mittel gegen Leicht 60,4 %, Stark (37 Verteilungen) gegen Mittel 60,9 % von je 1.000 Spielen; Ansage 0,2–0,4 s; 8,5 Mio. Knoten/s.
Fehlt beim Bauen ein Gegner, liegt `UNFERTIG` im Paket, und `aufspielen.sh` nimmt es nicht.

## Lernen
Rund 20 kurze Lektionen, jeweils mit ihrem Spiel gebaut, alle frei zugänglich, für eine Person. Reiter in zwei Reihen zu drei (je 270 px, y 196 und 324, Liste ab y 448): *Grundlagen* (fünf Lektionen in `spiele/offizier.md`, eine in `spiele/maumau.md`), dann je Stichspiel einer. Offiziersskat lehrt Werte, Stechen, Bedienen und Trumpf bei offenen Karten; darauf bauen Sechsundsechzig, Skat und Doppelkopf auf.

| Schrittart | Ablauf |
| --- | --- |
| `zeigen` | Lage und Text, Karten einzeln mit *Weiter* |
| `karte` | **eine** Entscheidung. Falsch → Karte zurück, Hinweis; nach zwei Fehlern *Lösung* |
| `waehlen` | Knöpfe: Zählen, Spielwert, „Wem gehört der Stich?“ |
| `schaetzen` | tippen, dann „62 von 100“ je Wahl. Nie richtig oder falsch |
| `ausspielen` | gegen den Computer |

**`SeiteLektion`:** Tisch y 196–1148, Text y 1172–1536, Knöpfe y 1560. Mit Handblatt: kleine Karten y 196, Stich oder Ablage groß y 354, Blatt y 848, bei zwei Reihen y 678 und 848; x wie auf der Spielseite.

Text höchstens 140 Zeichen je Schritt. **Die Frage sagt genau das, was bewiesen ist, nicht mehr:**

| Beweisart | Bedeutung |
| --- | --- |
| `rechnung` | Arithmetik, Regeln, Chancen „bei zufälliger Verteilung“ |
| `offen` | alle Karten bekannt, vollständig durchgerechnet |
| `zufall` | nur Offiziersskat: genaue Gewinnchance, weil beide gleich viel wissen. 60 : 60 zählt als unentschieden |
| `sicher` | gewinnt bei **jeder** Verteilung, auch gegen Gegner, die alle Karten sehen |
| `stich` | macht **diesen Stich** bei jeder Verteilung |

- **Nicht erlaubt:** „Verliert offen in jeder Verteilung, also ist die Karte falsch.“ Echte Gegner müssen raten; im Versuch wurde gut die Hälfte solcher Spiele trotzdem gewonnen.
- `sicher` und `stich`: Die Lage nennt je Platz die Farben, die er nachweislich nicht mehr hat (`nicht`), sonst gälten richtige Karten als falsch.
- Reizen, Drücken, Trumpfwahl, frühe Stiche: Ermessen, nur `schaetzen`. Ratschläge tragen das Wort „Faustregel“.
- Jede Behauptung rechnet `werkzeuge/pruefe_lektionen.js` mit einem zweiten, getrennt geschriebenen Löser nach.
- Datenform: `.werkzeuge/bau/gegner/LEKTIONEN.md`. Dateien `app/daten/lektionen.js` (Grundlagen) und `lektionen_<art>.js`; leere haben keinen Reiter. `waehlen` und `schaetzen` höchstens 4 Antworten. `ausspielen` ist eine gewöhnliche Runde und nur ohne offene Runde möglich; die Lektion gilt damit als erledigt.
- **Letzte Etappe:** Aufgaben zum Üben (am Mac erzeugt und bewiesen, Wiederholung wie beim Schach) und Auswertung nach dem Spiel. Beanstandet wird nur, was vorher sicher ging und danach nicht mehr, oder was bei ganz offenen Karten falsch war. Sonst steht dort „Kein nachweisbarer Fehler“, beim Doppelkopf gar kein Urteil.

## Tests
| Test | Inhalt |
| --- | --- |
| `spiele.test.js` (Offiziersskat, Runde), `<art>.test.js` | alle Prüffälle aus `spiele/`; je Spiel 10.000 Zufallsspiele (Mau-Mau 3.000, sie sind länger): immer eine Handlung möglich, jedes endet, Karten vollzählig, alter Zustand unverändert, Nachspielen ergibt dasselbe |
| in `<art>.test.js` | **Zwillingstest** nach jeder Handlung: Alles, was der Platz nicht wissen kann, wird neu verteilt; die Sicht muss Zeichen für Zeichen gleich bleiben. Dazu die Liste „darf kennen“, **eigenständig geschrieben**, nicht aus `sicht()`. Absichtlich eingebaute Lecks müssen auffallen |
| `tisch.test.js` | ohne Aufdecken kein Blatt und keine Handlung in Phasen `allein`; nach dem Zug zu, auch vor einem Computer; Neustart zu; ganze Skat- und Doppelkopfrunden |
| `gegner.test.js` | C und JavaScript nennen in 20.000 Stellungen dieselben Handlungen; Zeit eingehalten; Turnier: jede Stufe schlägt die darunter |
| `gegner_test.py` | Löser gegen vollständige Suche, auch mit winziger Tabelle |
| `backend_test.py` | Ablage, Abstürze, Hänger, später Start |
| `<art>_ui_test.py` (gemeinsam: `hilfe.py`) | ganze Spiele durch Antippen; kein Element und keine Nachricht nennt eine Karte, die der Betrachter nicht kennen darf; Schließen an jeder Stelle; Doppeltippen spielt nicht zwei Karten; Tippflächen ≥ 94 px |
| `probe_test.py`, `<art>_ui_test.py` | 200 (je Spiel 40) verschiedene Blätter ergeben **Punkt für Punkt dieselbe** Deckseite; offene und gedeckte Seite unterscheiden sich außerhalb der Deckfläche nur in Öffentlichem |
| `probe_test.py` (Etappe 1a) | Bildfolge beim Decken und Aufdecken, Halten, zweiter Finger, Selbstdecken, 200 Blätter Punkt für Punkt, Paket mit und ohne Testseite |
| `offizier_ui_test.py` (Etappe 1b) | `oberflaeche_test.py` für den Offiziersskat: ein Spiel gegen den Computer, ganze Partie über sechs Spiele, Neustart an acht Stellen, Tippflächen, beschädigte Datei, Speicherfehler |
| `computer_ui_test.py` | Computerzug in der App: genau 1,5 s, Ruhe, hängender, sterbender, unsinniger Gegner |
| `<art>.test.js`, `<art>_gegner…`, `<art>_ui…` | je Spiel Regeln und Zwillingstest, Computer (Löser, erlaubte Züge, Stufen), Oberfläche |
| `lektion…` | jede Lektion ganz durchgetippt, richtig und falsch; Behauptungen rechnet `werkzeuge/pruefe_lektionen.js` nach |
| `ordnung.test.js` | nur `Zustand.qml` bindet `tisch.js`, `spiele.js` und `runde.js` ein; Regeln ohne Uhr und Zufall; alle Dateien in der `.qrc` |

## Etappen
**Stand 28.12.2026: Etappen 1a bis 6 am Mac fertig und gegengelesen**, die vollständige App ist seit diesem Tag auf dem Tablet. Offen ist Etappe 7.

Jede endet erst, wenn alle Tests laufen, die Bilder der Vorschau angesehen sind und `bauen.sh` ein Paket liefert. Zeilen sind geschätzt.

| Etappe | Inhalt | Fertig, wenn | neu |
| --- | --- | --- | --- |
| **1a Tablet-Probe** | Gerüst mit Startseite, Kartenbilder, `Handfeld`, `Deckfeld`, `Streifen`, daraus `SeiteProbe` (Blatt A, decken, Blatt B, Zeiten einstellbar). Nur `bauen.sh probe` packt sie ein und hängt sie an die Startseite | Nachbildprobe gemacht, Zeiten und Maße hier eingetragen. **Fertig (28.12.2026).** Der Inhaber hat das Zudecken nach dem ersten Tablet-Test angenommen („es passt so“), die Suche über 10 Blätter gab es nicht Ein kleines `entry.c` (nur Verbindung, Einschalttaste, Hülle) ist dabei; Speichern kommt mit 1b | 500 |
| **1b Offiziersskat zu zweit** | Regeln, `tisch.js` ohne Decken, `runde.js`, Speichern, Spiel- und Ende-Seite, Punktestand über 6 Spiele. Kein Computer, keine Namen, kein Lernen, keine `SeiteNeu`: Antippen beginnt sofort mit „Spieler 1“ (unten) und „Spieler 2“ | zwei Menschen spielen eine Partie, erst am Mac, dann auf dem Tablet; nach Schließen an jeder Stelle geht es dort weiter. **Am Mac fertig (28.12.2026), auf dem Tablet noch nicht** | 1.100 |
| **2 Mau-Mau** | Regeln, Seite, Computer in JavaScript, Decken und Aufdecken in `tisch.js`, `SeiteNeu` für 1 bis 4; in `Zustand.qml` fester Computertakt und Decken nach 2 Minuten, bei Uhrsprung und beim beim Verkleinern (steckt schon in `Deckfeld`); `Handfeld` ab 17 Karten; Speicherform für Computerplätze | 1 bis 4 Menschen spielen, auch 2 + 2 Computer; kein Bild zeigt Fremdes | 1.200 |
| **3 Computer und Grundlagen** | `gegner` mit Offiziersskat, `gegner.js`, Lektionen Grundlagen (samt Mau-Mau) und Offiziersskat | allein spielbar; Absturz und Hänger überstanden; `gegner messen` am Tablet; jede Lektion nachgerechnet | 1.400 |
| **4 Sechsundsechzig** | Regeln, Seite, Computer, Lektionen | eine Partie bis 7 zu zweit und allein | 1.200 |
| **5 Skat** | Reizen, Drücken, Ansagen, Abrechnung, Computer, Lektionen | Runde mit 1, 2 und 3 Menschen; Abrechnung gleich den Prüffällen; Turnier zeigt die Stufen | 2.200 |
| **6 Doppelkopf** | Vorbehalte, Ansagen außer der Reihe, Abrechnung, Computer, Lektionen | Runde mit 1 bis 4 Menschen, mit Hochzeit, Solo und Ansage außer der Reihe | 1.600 + 1.500 C |
| **7 Drumherum** | Namen, Archiv, Cloud-Sicherung, Aufgaben, Auswertung | – | offen |

Aufs Tablet kommt jede Etappe **nur nach ausdrücklichem Ja** des Inhabers.

**Nachbildprobe** (Etappe 1a, *Zudecken testen*): Blatt A 60 s stehen lassen, *Fertig*. Jemand anders, der A nicht gesehen hat, sucht je 1 Minute bei Lampenlicht von der Seite nach A, erst auf dem Muster, dann nach dem Aufdecken zwischen den Karten von B. *Voriges Blatt zeigen* löst auf, die Seite zählt mit. Danach mit vertauschten Rollen weiter: B ist das nächste A. Bestanden, wenn er bei 10 Blättern keine Karte richtig nennt.
**Stand 28.12.2026:** nicht vollständig gemacht, vom Inhaber trotzdem angenommen. Das Zudecken per Einschalttaste war noch nie auf dem Tablet: mit dem nächsten Paket nachsehen.
**Fällt sie durch**, bleiben Offiziersskat zu zweit und alle Spiele allein gegen den Computer. Dann erst mit dem Inhaber neu entscheiden.

## Unbelegt, am Tablet zu klären
1. Bleibt das vorige Blatt nach dem Decken lesbar? Wirkt der Aufruf der Vollauffrischung aus einer eigenen App? Was tun die Anzeigearten genau?
2. Zeiten: Decken, Aufdecken, Halten, Dauer eines Wechsels.
3. Schlaf und Aufwachen mit offenem Blatt: Kommt die Einschalttaste im Hintergrundprogramm an, und ist gedeckt, bevor das Tablet schläft? Kommt beim Verkleinern ein Signal an?
4. Rechenleistung des Gegners und Tempo der Oberfläche.
5. Lesbarkeit der Umrisse, der 28-px-Zeilen und des kleinen offenen Blatts beim Skat bei Lampenlicht.

Geklärt durch die Schach-App (28.12.2026, Move mit Software 3.29.1): Entwicklermodus ist an, AppLoad 0.6.0 läuft samt eigenem Hintergrundprogramm, Speichern und Cloud-Import klappen, nach einem Neustart genügt dreimal Drücken der Einschalttaste.

Aus dem ersten Tablet-Test (28.12.2026): Karten samt Umrissen gut erkennbar; das Modul für die Vollauffrischung ist da (*Auffrischen* zeigt an/aus, nicht „fehlt“), ob der Aufruf wirkt, ist offen.

## Fallen
Aus der Schach-App, dort teils am Gerät passiert:
- `endpoint.terminate()` in `unloading()` nie aufrufen: Die Tablet-Oberfläche stürzt ab.
- `entry` darf nie durch ein Signal sterben, sonst stürzt die Oberfläche ab oder das Tablet startet neu. `entry` **und `gegner`** überhören SIGTERM und enden mit der Verbindung; die Kabel-Skripte nehmen SIGUSR1. Die Schach-App erkennt die offene App am laufenden Stockfish, `gegner` läuft hier aber oft nicht: Darum überhört `entry` SIGUSR1, solange die Oberfläche offen ist (nach −2, vor −3), und das Skript bricht ab, wenn `entry` nach 1 s noch läuft.
- Ressourcen liegen unter zufälligem Präfix: nur relative Pfade. Nachrichten vor Typ 100 gehen verloren.
- AppLoad 0.6.0 passt zu Software 3.28/3.29, nicht zu 3.30. Ein Update entfernt es.
- Der Zurück-Pfeil auf der Startseite schließt die App.

Eigene:
- Ein Tabelleneintrag des Lösers kann während der Rechnung verdrängt werden: danach neu suchen, nie den alten Zeiger weiterschreiben. Fiel nur mit winziger Tabelle auf.
- Der Zwillingstest darf Karten nicht per Textersatz tauschen, bei doppelten Karten geht das schief: fremde Hände zusammenlegen, mischen, neu austeilen.
