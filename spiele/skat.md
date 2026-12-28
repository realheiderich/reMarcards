# Skat (`art: "skat"`)
3 Plätze, 32 Karten, 1 bis 3 Menschen. Nur was dieses Spiel betrifft; Decken, Karten, Speicher, Schnittstelle und allgemeine Tests: siehe BAUENTWURF. **(E)** = eigene Festlegung. Ziffern wie 3.5.4 = Skatordnung [Q1].
## 1 Fassung
Internationale Skatordnung, Fassung November 2018 mit der Änderung 2022 zu 4.4.5 [Q1, Q2] (betrifft nur vorzeitiges Offenlegen, das es hier nicht gibt).
**Bewusst weggelassen:** Ramsch, Kontra, Re, Bock (stehen nicht in der Skatordnung); Vierertisch; Auflegen der Reststiche (4.4.4–4.4.6) und Aufgeben der Gegenpartei (braucht Absprache und verrät Karten). Alle Strafregeln entfallen: Die App nimmt nur Erlaubtes an.
**Eigene Festlegungen (E):** *Null* nur, wenn sein Wert den Reizwert erreicht (sonst nach 3.6.2 schon verloren). Runde endet nur nach einem Vielfachen von 3 Spielen, eingepasste mitgezählt: Jeder hat gleich oft gegeben. Erster Geber ausgelost. Gleichstand nach 6.3.1, sonst geteilter Platz statt Los. Voriger Stich bleibt für alle sichtbar (4.3.3 erlaubt es nur dem, der noch nicht zugegeben hat): Beim Weiterreichen sähe ihn der Nächste sonst nie ganz.
## 2 Karten, Rang, Augen, Bedienen
- Augen: Ass 11, Zehn 10, König 4, Dame 3, Bube 2, sonst 0; zusammen 120.
- **Farbspiel** (`k p h o`): Trumpf sind `kB pB hB oB`, dann `A Z K D 9 8 7` der Trumpffarbe. **Grand** (`g`): nur die vier Buben. **Null** (`n`): kein Trumpf, Rang `A K D B Z 9 8 7`.
- Ein Bube gehört außer bei Null **nie** zu seiner Farbe. Bedienen: Trumpf auf Trumpf, sonst Farbe auf Farbe; wer nicht kann, spielt beliebig. Kein Stichzwang. Den Stich macht der höchste Trumpf, sonst die höchste Karte der ausgespielten Farbe.
- **Sortierung:** Buben links, übrige Trümpfe, dann Kreuz, Pik, Herz, Karo, je `A Z K D 9 8 7`. Bis zur Ansage wie Grand. Bei Null nur nach Farben, je `A K D B Z 9 8 7`.
## 3 Ablauf
Geben: je 3, 2 in den Skat, je 4, je 3, immer ab Vorhand (3.2.6). Vorhand = Geber + 1, Mittelhand = Geber + 2, Hinterhand = Geber. Der Geber wechselt nach **jedem** Spiel, auch nach dem Einpassen.

| Phase | wer | | Handlungen | danach |
| --- | --- | --- | --- | --- |
| `einsicht` | jeder einmal, Menschen nacheinander ab Vorhand | allein | `gesehen` | haben alle: `reizen` |
| `reizen` | am Tisch, wer sagt oder hört | offen | `reize 18`, `halte`, `passe` | `skat`; eingepasst `ende` |
| `skat` | Alleinspieler | allein | `nimm`, `hand` | `druecken` / `ansage` |
| `druecken` | Alleinspieler, 12 Karten | allein | `druecke kA oZ` | `ansage` |
| `ansage` | Alleinspieler, 10 Karten | allein | `sage k\|p\|h\|o\|g\|n`, dazu höchstens ein Zusatz `schneider`, `schwarz`, `ouvert` | `spiel`, Vorhand; sicher überreizt: `ende` |
| `spiel` | reihum | allein | `spiele kA`; `gibauf` nur Alleinspieler am eigenen Zug mit mindestens 9 Karten (4.4.1) | nach 10 Stichen `ende` |

- **Einsicht:** `amZug` ist der erste ab Vorhand, der noch nicht gesehen hat; `erlaubt` ist bei allen gefüllt, die noch fehlen. So rechnen die Computer ihr Höchstgebot, während die Menschen ihr Blatt ansehen; ihr `gesehen` heißt „fertig gerechnet“. Bei nur einem Menschen setzt `tisch.js` sein `gesehen` selbst.
- **Zusatz:** immer nur der höchste. `schwarz` schließt Schneider ein, `ouvert` bei Farbe und Grand beides (2.5.8). Nach `nimm` gibt es nur `sage n ouvert`; nach `hand` bei Farbe und Grand alle drei, bei Null nur `ouvert`. *Null* nach `nimm` bis Reizwert 23, ouvert bis 46; nach `hand` bis 35 und 59.
- `druecke`: die im sortierten Blatt vordere Karte zuerst; umgekehrt unerlaubt.
- Drücken und Handspiel sind auf der Seite **bis *Ansagen* änderbar**: Erst dann werden `druecke …` und `sage …` (bei Handspiel `hand` und `sage …`) zusammen gebucht und in einem Vorgang gespeichert. Nur `nimm` gilt sofort. Neustart beim Drücken: Skat aufgenommen, nichts markiert, gedeckt.
- **Früher zu Ende:** Null, sobald der Alleinspieler einen Stich hat; Schwarz angesagt und Farb- oder Grand-Ouvert, sobald die Gegner einen haben. Sonst wird zu Ende gespielt, den letzten Stich spielt die App.
- **Ouvert:** Die restlichen Karten des Alleinspielers liegen bis zum Ende für alle auf dem Tisch. Gespielt wird wie sonst, auch er hält zum Aufdecken (E: ein Weg für alle).
### Reizen
Reizwerte (63): 18 20 22 23 24 27 30 33 35 36 40 44 45 46 48 50 54 55 59 60 63 66 70 72 77 80 81 84 88 90 96 99 100 108 110 117 120 121 126 130 132 135 140 143 144 150 153 154 156 160 162 165 168 170 176 180 187 192 198 204 216 240 264.
1. Mittelhand sagt, Vorhand hört. Wer sagt, bietet einen höheren Reizwert (Überspringen erlaubt, 3.3.2) oder passt; auf jedes Gebot folgt `halte` oder `passe`.
2. Passt einer, sagt Hinterhand gegen den Übriggebliebenen weiter, **höher** als das letzte Gebot. Alleinspieler ist, wer übrig bleibt, zum zuletzt gebotenen oder gehaltenen Wert.
3. Haben Mittelhand und Hinterhand ohne Gebot gepasst: Vorhand `reize 18` oder `passe`, dann eingepasst (3.3.6, 3.3.7).
## 4 Wertung und Ende
**Spitzen:** Reihe `kB pB hB oB`, bei Farbe weiter `A Z K D 9 8 7` der Trumpffarbe. Gezählt in Hand **plus Skat**, auch beim Handspiel: mit `kB` die lückenlos vorhandenen, ohne ihn die lückenlos fehlenden. Farbe höchstens 11, Grand 4.
**Wert = Grundwert × (Spitzen + Stufe)**; Grundwert Karo 9, Herz 10, Pik 11, Kreuz 12, Grand 24.

| Stufe (2.5.1) | einfach | Schneider | Schwarz | Schneider angesagt | … und Schwarz geworden | Schwarz angesagt | ouvert |
| --- | --- | --- | --- | --- | --- | --- | --- |
| mit Skat | 1 | 2 | 3 | – | – | – | – |
| Hand | 2 | 3 | 4 | 4 | 5 | 6 | 7 |

- Schneider = eine Partei hat höchstens 30 Augen, Schwarz = eine Partei hat keinen Stich (ein Stich ohne Augen zählt). Beides gilt auch **gegen** den Alleinspieler. Die Skatkarten zählen zu seinen Augen, nicht als Stich.
- **Null** fest: 23, Hand 35, ouvert 46, ouvert Hand 59. Gewonnen ohne Stich.
- **Gewonnen**, wenn alles stimmt: ≥ 61 Augen; Schneider angesagt ≥ 90; Schwarz angesagt oder ouvert alle 10 Stiche; **und** Wert ≥ Reizwert. Dann + Wert.
- **Verloren:** −2 × max(Wert, kleinstes Vielfaches des Grundwerts ≥ Reizwert) (2.5.11, 3.6.1, 3.6.3). Verfehlte Ansagen zählen in ihrer Stufe mit (2.5.7). Aufgegeben: Stufe einfach bzw. die angesagte.
- **Sicher überreizt** (nur nach `nimm`): höchste erreichbare Stufe mit Spitzen 3; ohne 1–6: 2 (den `kB` hat ein Gegner, der macht einen Stich); ohne 7 und mehr: 1 (die sieben höchsten Trümpfe zählen 33 Augen). Reicht auch die nicht, wird gleich nach der Ansage abgerechnet.
- **Bei Hand nie ein Hinweis**, auch nicht bei hohem Reizwert: Die App rechnet dort nicht mit den Skatkarten, jeder Hinweis daraus verriete sie. Ob überreizt war, steht erst am Ende fest.

**Punktestand:** gespeichert werden die Spielpunkte, nur der Alleinspieler hat welche. Daraus je Spieler die Gesamtwertung nach Seeger-Fabian (6.3.1): eigenes gewonnenes Spiel +50, eigenes verlorenes −50, verlorenes Spiel eines anderen +40. Grund: Sonst zählt gutes Gegenspiel nichts. Gleichstand: mehr gewonnene, dann weniger verlorene Spiele.
**Ergebnis:** `sieger` = Alleinspieler oder beide Gegenspieler, eingepasst leer; `augen` je Platz aus Stichen, beim Alleinspieler samt Skat. `rechnung`, z. B. S2: „mit 3, Spiel 4, Hand 5“ · „5 × 10“ 50; dazu bei Bedarf „Reiz 48: überreizt“, „verloren, doppelt“, „aufgegeben“; bei Null nur Name und Wert.
## 5 Wer sieht was
| Zeitpunkt | Blätter | Skat | öffentlich |
| --- | --- | --- | --- |
| Einsicht, Reizen | jeder nur seines | niemand | Gebote, *Ja*, *Passe* |
| vor *Skat aufnehmen* / *Hand*, und Hand vor der Ansage | jeder nur seines (Alleinspieler 10) | niemand (2.6.3) | Alleinspieler, Reizwert |
| Skat aufgenommen, vor der Ansage | Alleinspieler seine 12, Gegenspieler jeder nur seines | nur Alleinspieler (2.6.1) | dass er aufgenommen hat |
| während der Stiche | jeder nur seines | Anzeige: niemand (3.5.4). **Wissen:** der Alleinspieler kennt nach `nimm` seine zwei gedrückten Karten | Spiel, Hand, Zusatz, Reizwert, laufender und voriger Stich, Zahl der Stiche |
| … bei ouvert, auch Null ouvert | dazu sehen **alle bis zum Ende** die restlichen Karten des Alleinspielers (2.6.5); Gegenspieler jeder nur seines | wie oben | wie oben |
| Ende | alle alles | alle | Augen, Stiche, Rechnung |
| eingepasst | jeder nur seines | niemand | nur „eingepasst“ |

**Wissen, aber nicht angezeigt:** alle gefallenen Karten, Augen aus Stichen (ohne Skat), die eigenen gedrückten Karten. Nachzählen ist verboten (4.3.6), sich erinnern nicht. Auch ein Computer als Partner bekommt nur seine eigene Sicht.
## 6 Zustand und Sicht
Zu den gemeinsamen Feldern (`trumpf` = `k p h o g n`, vor der Ansage `""`; `augen` nur aus Stichen) kommen:
- **Zustand:** `hand: [3 × []]`, `skat: []`, `gesehen: [3 × bool]`, `reiz`, `sagt`, `hoert`, `teil: 1|2|3`, `gebote: [n, n, n]` (höchster gesagter oder gehaltener Wert), `weg: [3 × bool]`, `allein: -1|Platz`, `ausDerHand: bool`, `zusatz: ""|schneider|schwarz|ouvert`, `aufgegeben: bool`, `ausspiel`. `gebote` und `weg` stehen eigens da, weil der gekürzte Verlauf ein langes Reizen (bis 126 Gebote und Antworten) nicht ganz enthält.
- **Sicht:** dieselben Felder, aber `hand` nur eigene (sortiert), `zahl: [n, n, n]`, `offen` (Restkarten bei ouvert, sonst leer), `skat` (Alleinspieler nach `druecke`, sonst erst am Ende); am Ende `haende` (Restkarten). Beim Einpassen bleiben `skat` und `haende` leer.
- `phasen: {einsicht: "allein", reizen: "offen", skat: "allein", druecken: "allein", ansage: "allein", spiel: "allein"}`. `skat.js` liefert dazu `gesamt(punkteliste)`, `braucht(sicht, trumpf)` für den Hinweis bei der Ansage und `ansagen(sicht, ausDerHand)`: die erlaubten `sage …` schon vor dem Buchen, denn bis *Ansagen* steht die Phase noch auf `druecken` oder `skat`. `erlaubt` nutzt dieselbe Funktion.
- Zwillingstest: neu verteilt werden die fremden Hände und der Skat; bei ouvert ohne das offene Blatt, beim Alleinspieler nach `nimm` ohne den Skat.
## 7 Seite (`SeiteSkat`), für 1 bis 3 Menschen dieselbe
```
   76 [‹]          Kreuz · Anna               ‹ x 48 · 48 px, mittig x 541, y 84; darunter 28 px, y 150: „Reiz 24 · Hand · Schneider angesagt“
                                              beim Reizen „Reizen“, bis zur Ansage „Anna“ und „Reiz 24“
  212 ┌A♣┌7♣┌10♣ Ben                          voriger Stich klein x 48, Schritt 64, Strich unter der Siegerkarte y 366 · Sieger x 292, y 272
      ouvert: ┌B♣┌B♥┌K♣… statt des Namens     x 300, klein, Schritt min(84, 506 ÷ (n − 1)) = 56 bei 10 Karten, bis höchstens x 906
  392     ┌A♥──┐ ┌7♥──┐ ┏━━━━┓                Stich in Spielfolge x 153, 377, 601, je 200 × 300; eigener Platz Rand 8
  700       Ben   Carl   Anna                 Name 32 px, y 742 Zahl der Stiche 28 px
  856       ┃  Anna · halten  ┃               Streifen x 277, 400 × 130
 1008 ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓          Deckfläche x 48, 858 × 612, bis 1620
```
**Reizen**, offen am Tisch, Seite bleibt aufrecht: Wer das Tablet hat, tippt, was laut gesagt wird. Die Deckfläche bleibt gedeckt (bei nur einem Menschen: sein Blatt).
```
  235                         [ Blatt ]       x 566, 224 × 104; nur bei mehreren Menschen
  392   Ben         Carl        Anna          Spalten 270, x 48, 342, 636: Vorhand, Mittelhand, Hinterhand; Name 36 px
  444   20       20, passt      ▁▁▁▁          Gebot 48 px; Balken 8 px, y 508, unter dem, der dran ist
  560 [‹][        22        ][›]              sagt: 112 · 602 · 112, x 48, 176, 794: ‹ › wählt, Tippen auf die Zahl bietet
      [           Ja 22          ]            hört: x 48, 858
      [         Spielen 18       ]            Vorhand nach zweimal Passen: x 48, 858
  688 [  Passe  ]                             x 48, 417. Rückfrage: Nein x 48, Passe x 489, je 417
```
- *Blatt* → statt der Knöpfe im Streifen die Namen aller Menschen (je 150 × 104, y 869; bei 3: x 236, 402, 568; bei 2: x 319, 485). Eigenen Namen antippen → im Streifen steht „Ben · halten“ wie sonst; erst aufnehmen, dann halten → Blatt, y 1020 *Zurück* → decken. Noch einmal *Blatt* bricht ab. Die Spalten sind nicht antippbar.
- Bieten und *Ja* ohne Rückfrage (E): Die Sperre von 400 ms fängt Doppeltippen, eine Rückfrage je Gebot wäre zu viel. Computergebote im Abstand von 700 ms.

**Deckfläche offen** (Zeilen 104 hoch):
```
 einsicht   1020 [            Fertig            ]   858 · 10 Karten 5 + 5, Schritt 164, y 1144 und 1314
 skat       1020 [Skat aufnehmen][     Hand     ]   417, x 48 und 489 · Rückfrage zum Aufnehmen: Nein x 48, Skat aufnehmen x 489
 druecken   1020 [            Fertig            ]   blass, bis genau zwei Karten markiert sind · 12 Karten 6 + 6, Schritt 131
 ansage     1020 ┌B♣┌B♥┌K♣┌9♣ …                    10 kleine Karten, Schritt 84, bis 1170, sortiert nach der Wahl
            1190 [♦][♥][♠][♣][Grand][Null]          6 × 133, Schritt 145; gewählt = Rand 10
            1314 [Schneider][Schwarz][Ouvert]       3 × 270, Schritt 294; nur, was erlaubt ist
            1432 höchstens 36, Reiz 40              Hinweis 28 px, nur nach dem Aufnehmen
            1480               [ Ansagen ]          x 489, 417; blass bis zur Wahl · Rückfrage: Nein x 489, Ansagen x 48
 spiel      1020               [Aufgeben]           x 636, 270; nur wenn erlaubt · Rückfrage: Nein x 489, Aufgeben x 48, je 417
```
- **Drücken:** Tippen markiert, noch einmal hebt auf, eine dritte Karte nimmt keinen Rahmen an. *Fertig* und *Zurück* liegen hier in der Deckfläche, nicht im Streifen (E): Ein blasses *Fertig* hängt am Blatt. Die zwei Karten liegen nie auf dem Tisch. Im Schritt Ansage führt ‹ zurück zum Drücken bzw. zur Wahl *Skat aufnehmen* / *Hand*; gebucht ist bis dahin nichts.
- **Ansage:** *Schwarz* markiert *Schneider* mit, *Ouvert* bei Farbe und Grand beides. Nach dem Aufnehmen erscheint *Ouvert* nur bei *Null*; reicht der einfache Null nicht, ist *Ouvert* gesetzt und fest. *Null* fehlt, wenn auch ouvert nicht reicht. **Hinweis** nur nach dem Aufnehmen: „braucht Schneider“, „braucht Schwarz“ oder „höchstens 36, Reiz 40“ (dann ist das Spiel mit der Ansage verloren).
- **Wechsel je Spiel** (simuliert): zwei Menschen und ein Computer 16 (14–18), drei Menschen 27 (25–29); jeder Blick ins Blatt beim Reizen kommt dazu. Das Tablet geht zum Nächsten, der spielt, nicht immer im Uhrzeigersinn.
- **Ende:** „Anna gewinnt · +50“, „Anna verliert · −96“ oder „Eingepasst“; y 212 Augen und Stiche · 260 Rechnung, höchstens 5 Zeilen zu 44 · 520 Kopfzeile und drei Spieler zu 44, vier Spalten im Schritt 217: Name, dieses Spiel, Spielpunkte, Gesamtwertung · 740 zum Blättern, Reihen im Schritt 190: Restkarten (nur bei vorzeitigem Ende, je Platz eine kleine Reihe, Schritt 84), dann Skat und Stiche, 9 je Blatt (3 × 3, Schritt 315) · 1400 ‹ › · 1560 *Weiter*, *Beenden*. Eingepasst: keine Karten. *Beenden* nur nach einem Vielfachen von 3.
## 8 Computer
Verteilungen der fremden Karten ziehen (Gegenspieler ziehen auch den Skat), jede offen durchrechnen. Er kennt nur seine Sicht.
- **Reizen** (im `gesehen`, höchstens 3 s je Computer, Knotendeckel 400.000 je Frage): Blattnote unter 4 → passen. Sonst bis zu 12, mindestens 6 Stichproben: Skat und Hände ziehen, Spielart und Drücken nach Faustregel, offen rechnen; nach 3 s zählt, was fertig ist. Den Gewinnanteil über die Eichtabelle umrechnen, unter 0,5 passen. Weiterreizen, solange `p·(Wert + 50) − (1 − p)·(2·max(Wert, Gebot) + 50 + 40)` positiv ist. Bieten beginnt immer 4 s je Computer nach dem Geben, frühestens nach der letzten Einsicht; bis dahin läuft `Warten`. Ein früherer Beginn verriete, dass ein Computer ohne zu rechnen passt.
- **Eichtabelle**, offen gewonnen 0,5 / 0,6 / 0,7 / 0,8 / 0,9 / 1,0 → wirklich 0,79 / 0,82 / 0,90 / 0,97 / 0,98 / 0,99: gemessen mit 295 Selbstspielen (Stark gegen Stark, 2 Kerne, 10 Minuten) statt 20.000, monoton geglättet.
- **Drücken und Ansage** zusammen höchstens 4 s: 66 Drückungen × Spielarten nach Faustregel ordnen, je Spielart die drei besten; sechs Kandidaten × 2 Verteilungen, die besten drei × 4, die besten zwei × 4, für alle dieselben. Die Spielart muss das Gebot decken. Die Ansage erscheint immer 4 s nach dem Reizen (E). *Hand* und *Null ouvert* nur, wenn alle 12 Stichproben fertig und gewonnen sind. Schneider und Schwarz sagt er nicht an, er gibt nie auf (E). Höchstgebot und geplante Ansage merkt sich der Prozess je Platz und eigenem Blatt; fehlen sie nach einem Neustart, rechnet er neu (E).
- **Karte:** 1,5 s fest. Frage: gewonnen (61), bei Null „bekommt der Alleinspieler einen Stich“; nur wenn alle Karten gleich ausgehen, Schneider (90 bzw. 31). Höchstens 1.000 mögliche Verteilungen: alle rechnen (Alleinspieler meist ab Stich 5, Gegenspieler ab Stich 7), sonst höchstens 160 ziehen. Knotendeckel 400.000 je Verteilung. Nach Planwert in 1,5 s: Stich 1 rund 9 Verteilungen, Stich 2 26, Stich 3 87. Nie genaue Augen am Spielbeginn: einzelne Verteilungen dauern am Tablet über eine Minute.
- **Blattnote:** Buben 1,3 / 1,0 / 0,8 / 0,7; jeder Trumpf 1, Trumpfass +0,5, Trumpfzehn +0,4; Fehlfarbe 0,9 (Grand 0,2); Ass 1,2, mit Zehn +0,9; blanke Zehn −0,4; jede weitere Beikarte −0,3; gedrückte Augen × 0,05. Verteilungen nach Reizung und Spielweise zu gewichten bleibt vorerst weg; nach [Q4] wirkt es aber: nachmessen mit mindestens 2.000 Gaben.

| Stufe (nur Kartenspiel; Reizen und Drücken gleich) | knappe Blätter: gewinnt allein | als Gegenspieler: Alleinspieler gewinnt trotzdem |
| --- | --- | --- |
| Leicht: 1 Verteilung, unscharfe Auswahl | 35 % | 96 % |
| Mittel: 4 Verteilungen | 55 % | 88 % |
| Stark: 1,5 s, höchstens 160 | 69–74 % | 69–74 % |

Gegenseite immer Stark, je Wert rund ±7 Punkte. Prüfung: dieselben 1.000 knappen Gaben, die höhere Stufe gewinnt allein mindestens 5 Punkte öfter und ist als Gegenspieler nicht schlechter. Löser gegen vollständige Suche: 244.500 Lagen ohne Fehler, mit winziger Tabelle 240.900; als Test übernehmen. Der Platz des Alleinspielers gehört in den Tabellenschlüssel.

**Abweichungen beim Bauen (28.12.2026):** Reizt der Computer, zählt auch Null mit (Blattnote ab 6). Offen gewonnener Anteil unter 0,5 heißt passen. Das Feld `welten` der Frage begrenzt die Verteilungen (nur für Tests). Stufenprüfung im Test: 60 knappe Gaben in sechs Teilen, Stark darf je Teil höchstens eine Gabe unter Leicht liegen; die 1.000er Prüfung läuft von Hand. Schätzfrage: „Grand 62, Herz 91“ sind 1.188 Gaben mit offenen Karten.
**Gegengelesen (28.12.2026):** Stark gegen Mittel allein, dieselben 407 knappen Gaben, feste Verteilungen je Stich: 74 % gegen 58 % (100-mal gewann nur Stark, 34-mal nur Mittel). Die Ansage richtet sich nach den erwarteten Punkten samt Seeger-Fabian, der beste Grand wird immer mitgeprüft: Vorher kam nach dem Aufnehmen praktisch nie ein Grand; auf 225 gleichen Gaben sind es jetzt 38 (37 gewonnen) und 7,0 ± 2,8 Punkte je Spiel mehr. Kommen beim Reizen keine 6 Stichproben zustande (Neustart mittendrin), entscheidet die Blattnote ab 6. Sieht beim Reizen jemand in sein Blatt, der nicht dran ist, fehlen die Reizknöpfe. „Augen“ am Ende nennt rechts die Augen der Gegner aus Stichen, nicht den Rest zu 120.
## 9 Lektionen
| id | Titel | danach kannst du … | Schritte | Beweis |
| --- | --- | --- | --- | --- |
| `skat-ablauf` | Einer gegen zwei | Plätze, Skat, 61 Augen, Schneider und Schwarz; Farbspiel, Grand und Null unterscheiden (bei Null steht die Zehn unter dem Buben); Spitzen zählen und den Spielwert ausrechnen | `zeigen`, `waehlen` | `rechnung` |
| `skat-reizen` | Reizen und Drücken | sagen, halten, passen; merken, wann du überreizt bist; ausrechnen, was der Skat bringt | `zeigen`, `waehlen`, `schaetzen` | `rechnung` |
| `skat-spiel` | Sicher gewinnen, zu zweit gegen einen | Trümpfe zählen, die sichere Karte finden, schmieren; ein ganzes Spiel | `zeigen`, `karte`, `ausspielen` | `sicher`, `stich` |

Beispiel zu `sicher`, nachgerechnet: „Karo ist Trumpf, du spielst allein. Welche Karte gewinnt sicher?“ Hand `o7 o8 oK oZ k9`, im Stich `pK kD`, ungesehen `h7 h8 hZ pZ k7 k8 kK kZ`, Augen 22 : 43. Nur `k9`: gewinnt in allen 35 Verteilungen, jeder Trumpf scheitert in einer.
Schmieren: Gefragt wird nur „Gehört der Stich sicher deinem Partner?“ (`stich`, auf die Karte des Partners angewandt). Dass man dann viele Augen dazulegt, ist „Faustregel“.
Ob ein Blatt reicht, was man drückt, frühe Stiche: nur `schaetzen` oder „Faustregel“. Rechenbar für die spätere Auswertung: die letzten 5 Karten. Überreizen durch eine Spitze im Skat beim Handspiel ist Pech, kein Fehler.
## 10 Prüffälle
Zwölf Karten = Hand + Skat (nach dem Strich). „Reiz“ = Reizwert, ohne Angabe 18. Plätze mit Geber 2: Vorhand 0, Mittelhand 1, Hinterhand 2.

| Nr | Lage | Rechnung oder Ergebnis | Punkte |
| --- | --- | --- | --- |
| S1 | Karo mit 1: `kB hB oA oZ oK o9 kA kZ pA p7 \| h7 h8`, Reiz 18, 61 / 60 Augen | 9 × (1+1) = 18 | **+18 / −36** |
| S2 | Herz Hand: `pB hB hA hZ h9 h8 kA kZ pA p7 \| kB o7`, Reiz 40, 70 Augen | aus „ohne 1“ wird mit 3: 10 × (3+2) | **+50** |
| S3 | Kreuz Hand „ohne 3“: `oB kA kZ kK kD k9 hA hZ oA oZ \| pB p7`, Reiz 48, 70 Augen | ohne 1: 12 × (1+2) = 36 < 48 → 48 | **−96** |
| S4 | dasselbe, 92 Augen | 12 × (1+3) = 48 | **+48** |
| S5 | Reiz 30 auf Pik ohne 2: `hB oB pA pZ p9 p8 hA hZ h9 oA \| kB k7`; sagt Herz an, `gibauf` | mit 1: 20 < 30 → 30 (Beispiel in Q1 S. 39) | **−60** |
| S6 | dasselbe gespielt, 75 / 90 Augen | 20 zu wenig / 10 × (1+2) = 30 | **−60 / +30** |
| S7 | Karten wie S1, Skat aufgenommen, Reiz 40, Karo | höchstens 9 × (1+3) = 36 < 40 → 45, sofort zu Ende | **−90** |
| S8 | Karo ohne 2: `hB oB oA oZ oK o9 kA kZ pA hA \| p7 h7`, aufgenommen, Reiz 45 | Schwarz unmöglich: höchstens 36 → 45, sofort zu Ende | **−90** |
| S9 | Pik Hand mit 2, `schneider`: `kB pB pA pZ pK p9 kA kZ hA h7 \| o7 o8`, 80 / 90 / 120 Augen und alle Stiche | 11 × (2+4) = 66 / 66 / 11 × (2+5) = 77 | **−132 / +66 / +77** |
| S10 | dasselbe, nur 25 Augen | Stufe bleibt 4, nicht doppelt (2.5.7) | **−132** |
| S11 | Pik Hand mit 2, `schwarz`; Gegner machen einen Stich | sofort zu Ende, 11 × (2+6) = 88 | **−176** |
| S12 | Grand mit 2: `kB pB kA kZ kK pA pZ hA oA h7 \| h8 o7`, 30 / 31 / 89 / 90 Augen | 96 / 72 / 72 / 96 | **−192 / −144 / +72 / +96** |
| S13 | Karo ohne 1 (Pik-Bube im Skat): `o9 o8 o7 k8 k7 p8 p7 h9 h8 h7 \| pB hA`, kein Stich, 13 Augen im Skat | schwarz: 9 × (1+3) = 36 | **−72** |
| S14 | Null: `k9 p7 p8 p9 h7 h8 h9 o7 o8 o9 \| kA pA`; Vorhand spielt `k7`, die anderen `k8` und `k9`: ein Stich mit 0 Augen | sofort zu Ende | **−46** |
| S15 | Null Hand / ouvert / ouvert Hand verloren; ouvert nach Aufnahme gewonnen | 35 / 46 / 59; 46 | **−70 / −92 / −118; +46** |
| S16 | Null, Stich `hB hZ h9` / `h9 hZ h8` | Bube schlägt Zehn / Zehn gewinnt | – |
| S17 | Grand ouvert mit 4: `kB pB hB oB kA kZ kK hA oA p7 \| h7 o7`, alle Stiche / `p7` verliert gegen `p8 p9`, ein Stich ohne Augen | 24 × (4+7) = 264; im zweiten Fall sofort zu Ende | **+264 / −528** |
| S18 | Kreuz ouvert mit 2: `kB pB kA kZ kK kD k9 k8 pA hA \| oA h7`, alle Stiche | 12 × (2+7) = 108 (Beispiel in 2.5.8) | **+108** |
| S19 | `kB pB hB oB kA kZ kK kD k9 k8 k7 h7` / `p7 p8 p9 h7 h8 h9 o7 o8 o9 hA oA pA`, Spiel Kreuz | mit 11 / ohne 11; das zweite bei Grand: ohne 4 | – |
| S20 | `1 reize 18, 0 halte, 1 reize 20, 0 halte, 1 passe, 2 reize 22, 0 passe` | Hinterhand spielt, Reiz 22 | – |
| S21 | `1 reize 18, 0 passe, 2 passe` / `1 passe, 2 passe, 0 passe` / `1 passe, 2 passe, 0 reize 18` | Mittelhand 18 / eingepasst / Vorhand 18 | – |
| S22 | `1 reize 18, 0 halte, 1 reize 19` / `1 reize 20, 0 halte, 1 passe, 2 reize 20` | 19 ist kein Reizwert / nicht höher: beides null | – |
| S23 | Grand, gespielt `o7`, Hand `oB h7 p8` / Herz, gespielt `h7`, Hand `oB o7 p8` | alles erlaubt / nur `oB` | – |
| S24 | Liste: Platz 0 +18, Platz 1 −48, eingepasst, Platz 2 +72 | 18+50+40, −48−50, 72+50+40 | **108 / −98 / 162** |
| S25 | Karten wie S1, Karo **Hand**, Reiz 264, 70 Augen | kein Hinweis bei der Ansage; 9 × (1+2) = 27 < 264 → 270 | **−540** |
| S26 | `einsicht` | jeder Platz genau einmal `gesehen`, in beliebiger Reihenfolge; `reizen` erst nach dem dritten | – |
| S27 | `reizen` ohne aufgedecktes Blatt | `handle` nimmt an; die öffentliche Sicht enthält `erlaubt` dessen, der dran ist. *Blatt* öffnet jeden Menschen, ändert nichts am Zug | – |
| S28 | Null: nach `nimm` Reiz 23 / 24 / 48; nach `hand` Reiz 36 / 60 | beide / nur ouvert / keiner; nur ouvert / keiner | – |
| S29 | `gibauf` mit 10 / 9 / 8 Karten, Gegenspieler | ja / ja / nein, nie | – |
| S30 | ouvert gleich nach `sage …`, vor dem ersten Ausspiel, und nach jeder Karte | `offen` = alle Restkarten des Alleinspielers in jeder Sicht | – |
| S31 | nach `druecke kA oZ` | Sicht des Alleinspielers `skat: ["kA", "oZ"]`, bei den anderen leer, im Verlauf nur `druecke`; `druecke oZ kA` ergibt null | – |
| S32 | eingepasst | keine Sicht enthält fremde Karten oder Skat | – |
| S33 | ganzes Spiel zu dritt durch `tisch.js` | Einsicht, Reizen, Ansage, 10 Stiche, Neustart an jeder Stelle gedeckt | – |
| S34 | Doppeltippen auf *Passe*, *Skat aufnehmen*, *Ansagen*, *Aufgeben* | trifft *Nein*, nichts gebucht | – |
| S35 | Karten in Blattfolge `kA kZ kK kD kB k9 k8 k7 pA …`, Geber 2 | Vorhand `kA kZ kK pD pB p9 p8 h7 oA oZ`, Mittelhand `kD kB k9 p7 hA hZ hK oK oD oB`, Hinterhand `k8 k7 pA hD hB h9 h8 o9 o8 o7`, Skat `pZ pK` (vor dem Sortieren) | – |

**Dauerprüfung** mit Zufallsspielen, mit allen Ansagen und Aufgeben: 120 Augen aus Stichen, laufendem Stich, Skat (nach `nimm` bis zum Drücken in der Hand) und noch nicht gespielten Karten, nach **jeder** Handlung. Wissen gegen „je gesehen“, Anzeige gegen Abschnitt 5, getrennt geprüft.
## 11 Unbelegt und Quellen
- Skatordnung: 2022 nur 4.4.5 geändert; beim Kongress 2026 wurde der Änderungsantrag zurückgezogen [Q3]. Ob einer der zwei nicht abgelehnten Vorschläge gilt, ist unbelegt (kein Protokoll gefunden).
- Nur am Tablet zu klären: ob 56 px Schritt beim offenen Blatt gut lesbar sind; ob das Reizen am Tisch ohne ständiges Nachsehen gut geht; alle Rechenzeiten (Planwert Mac × 20).
- Quellen: Q1 https://dskv.de/app/uploads/sites/18/2020/08/ISKO.pdf (im Wortlaut gelesen) · Q2 https://dskv.de/app/uploads/sites/63/2022/11/Skatordnung-4.4.5-neu-Einlegeblatt.pdf · Q3 https://dskv.de/aktuelles/beschluesse-des-xxxiii-deutschen-skatkongresses/ · https://dskv.de/aktuelles/xxxiv-deutsche-skatkongress/ · Q4 Solinas, Rebstock, Buro 2019: https://ar5iv.labs.arxiv.org/html/1903.09604 (Sättigung bei 160 Verteilungen, Gewinn durch Rückschlüsse) · Q5 Faustregeln fürs Ausspielen, DSkV: https://dskv.de/app/uploads/2021/03/Skat_gewusst-wie.indd_.pdf
- Versuche: `.werkzeuge/entwurf/regeln-versuch/`, `.werkzeuge/entwurf/versuch/`, `.werkzeuge/entwurf/lernen-versuch/`
