# Mau-Mau

2 bis 4 Plätze, 32 Karten, `art: "maumau"`. Gemeinsames (Decken, Kartenbilder, Schnittstelle, Speicher, allgemeine Tests): siehe BAUENTWURF.
**(E)** = eigene Festlegung. **[V]** = eigener Versuch, `.werkzeuge/entwurf/maumau-versuch/`. [Q1]… = Quellen, Abschnitt 11. Maße in px, Seite 954 × 1696. Etappe 2, Lektion in Etappe 3.

## 1 Fassung
**5 Karten; wer zuerst leer ist, bekommt 1 Punkt.** Zwei Schalter, sonst keine Hausregeln.

| Frage | Hier gilt | Quellen und Grund |
| --- | --- | --- |
| Handkarten | **5** | Q1–Q4, Q5 auch 6. Mehr kostet nur Wechsel: zu viert 30 mit 6 und 35 mit 7 Karten statt 25,5 [V] |
| Sieben | **Nächster zieht 2, sein Zug ist vorbei** | Q1, Q3; Q4 und Q6 lassen danach noch legen. Eine Entscheidung statt zwei |
| … weitergeben | **Schalter, an** | Q3 ja, „häufig“ [Q7], sonst Variante |
| Acht | **Nächster setzt aus; zu zweit ist man selbst noch einmal dran** | alle; zu zweit Q3. Nicht konterbar (E): Wer aussetzt, braucht das Tablet gar nicht |
| Bube | **auf jede Karte, wünscht eine Farbe; nicht auf eine offene Strafe** | Q2–Q4, Q6; Q1 nur, wenn nichts passt |
| Bube auf Bube | **Schalter, aus** | Q3 ja, Q4–Q6 oft oder manchmal verboten |
| Ass | **nichts Besonderes** | Q1, Q3; andere drehen die Richtung [Q2], setzen aus [Q7] oder legen noch einmal [Q5] |
| Startkarte | **nie eine Wirkung** | Q5 „oft wirkungslos“; Q3 lässt bei einem Buben wünschen |
| Ziehen, obwohl etwas passt | **erlaubt (E)** | Q4, Q5 ja; Q2 nein; Q3 nur, wenn nichts passt. Ein Verbot müsste die App melden und verriete damit, dass etwas passt |
| Gezogene Karte gleich legen | **ja, nur diese** | Q1, Q2, Q4–Q6; Q3 nein |
| 7, 8 oder Bube als letzte Karte | **erlaubt, sofort Schluss** | Q3 |
| Stapel leer | **Ablage sofort mischen** | Q3–Q6 |

Bewusst weggelassen (E):
- **„Mau“ sagen und Strafe fürs Vergessen:** Die Kartenzahl steht ohnehin offen; bei einer Karte zeigt die App statt „1“ von selbst **Mau**. Ein Knopf würde erinnern oder aus Gewohnheit getippt, und erwischen könnte einen nur die App.
- **Augen zählen, doppelter Bube:** 16 bis 21 % der Spiele enden mit einem Buben [V], das brächte nur Zufall in den Stand. Einen Strich je Sieg kennt auch Q8. **Fünf Spieler:** 30 Wechsel je Spiel [V]; der Tisch hat vier Plätze.

## 2 Karten und was passt
`blatt`: vier Farben `k p h o` mit `A Z K D B 9 8 7`. Kein Rang, keine Augen, kein Trumpf. Eine Karte passt nach der ersten Zeile, die zutrifft:

| Lage | passt |
| --- | --- |
| offene Strafe | nur eine Sieben |
| Karte ist ein Bube | immer, außer auf einen Buben (auch als Startkarte). Mit *Bube auf Bube* auch dort |
| Wunsch offen | nur die Wunschfarbe |
| sonst | gleiche Farbe oder gleicher Wert; ein Startbube zählt als seine Farbe |

Der Wunsch (alle vier Farben) gilt, bis wieder jemand legt, auch für den Wünschenden selbst. **Sortierung im Blatt:** Buben links (Kreuz, Pik, Herz, Karo), dann Kreuz, Pik, Herz, Karo, je Ass bis 7.

## 3 Ablauf
Geben: ab Geber + 1 reihum je eine Karte, fünfmal; die nächste ist die Startkarte. Geber + 1 beginnt. Der erste Geber wird gelost, dann reihum.

| Phase (alle `allein`) | erlaubt | danach |
| --- | --- | --- |
| `zug` | passende Karte `spiele hK`; Bube mit Wunsch `spiele hB p`, als letzte Karte `spiele hB`; `ziehe` | Karte: der Nächste, bei Acht der Übernächste, bei leerer Hand `ende`. `ziehe`: 1 Karte → `gezogen`, bei Strafe alle auf einmal → `bezahlt`; kam nichts, der Nächste |
| `gezogen` | die gezogene Karte, wenn sie passt; `weiter` | wie `zug` / der Nächste |
| `bezahlt` | nur `weiter` (man sieht seine neuen Karten) | der Nächste, ohne Strafe |
1. **Sieben, Weitergeben an:** Strafe + 2. Der Nächste legt eine Sieben oder zieht alles. **Aus:** Der Nächste bekommt von selbst zwei Karten und ist übersprungen, ohne sein Blatt zu sehen.
2. **Stapel leer:** Sofort wird alles unter der obersten Karte gemischt, auch mitten in einer Strafe. Reicht es nicht, zieht man, was da ist; der Rest entfällt (E).
3. **Beides leer:** Ziehen gibt nichts, der Nächste ist dran. Hat reihum niemand gelegt oder gezogen, endet das Spiel ohne Sieger (E). Kam in 720.000 Spielen nach Faustregel nicht vor [V].
4. **Endlos** wird es nur, wenn alle weiter legen, aber niemand seine letzte Karte legt. Die App bricht nicht ab; dafür gibt es *Runde beenden* auf der Startseite. Ziehen alle nur, endet das Spiel nach 3.
5. **Decken:** sofort nach dem eigenen Zug, auch wenn ein Computer folgt. Offen bleibt das Blatt nur, wenn derselbe Mensch gleich wieder dran ist: zu zweit nach einer Acht und, bei ausgeschaltetem Weitergeben, nach einer Sieben.

| Menschen + Computer | Wechsel je Spiel (10–90 %) [V] | Gerätezeit | Wartezeit Computer |
| --- | --- | --- | --- |
| 2 / 3 / 4 | 13,9 (6–24) / 20,5 (12–33) / 25,5 (15–40) | 46 / 68 / 84 s | – |
| 2 + 1 | 12,4 (7–20), dazu 1,0-mal selbst neu aufdecken | 44 s | 11 s |
| 2 + 2 gegenüber | 11,5 (6–19), dazu 0,7-mal | 40 s | 20 s |
| 3 + 1 / 1 + 3 | 18,6 (11–30), Neu-Aufdecken ungezählt / 0 | 61 s / – | 10 / 29 s |

## 4 Wertung und Ende
Sieg = 1 Punkt, sonst 0. Ohne Sieger 0 für alle, `sieger: []`. `rechnung` bleibt leer. Punktestand offen, Ende durch *Beenden* auf `SeiteEnde` oder *Runde beenden* auf der Startseite; das laufende Spiel zählt dann nicht.

## 5 Wer sieht was
| Was | Wissen (steht in der Sicht) | Anzeige |
| --- | --- | --- |
| Handkarten, gezogene Karten (`zug`, `gezogen`, `bezahlt`) | nur der Besitzer | nur der Besitzer, nur in der Deckfläche |
| Handkarten in `ende` | nur der Besitzer | niemand; fremde Restkarten bleiben verdeckt |
| oberste Karte, Wunsch, Strafe, Kartenzahlen, Zahl im Stapel | alle, in jeder Phase | alle, in jeder Phase |
| wer was legte, wie viele zog, wer aussetzte | alle | alle, seit dem eigenen letzten Zug, höchstens 6 Einträge |
| Ablage unter der obersten Karte (seit dem letzten Mischen) | alle, auch der Computer | niemand |
| Reihenfolge im Stapel, Stand der Mischfolge | niemand | niemand |

**Damit nichts durchsickert**
- **Ziehen und nicht legen** sieht man am Tisch auch. Ob die gezogene Karte gepasst hätte, sagt die App nie: Der Zug endet immer erst mit *Fertig*, auch wenn nur `weiter` erlaubt ist.
- **Offene Sieben, der Nächste hat keine:** Er bekommt das Tablet trotzdem und zieht selbst. Zöge die App für ihn, hieße das „keine Sieben“.
- **Computer:** jeder ganze Zug nach genau 1,5 s, ob er zieht, legt oder beides.
- **Auf dem Tisch hängt alles nur an der Phase**, nie an Blatt oder Auswahl: Rahmen der Ablage, „halten“ auf dem Stapel, *Fertig*. Reihen und Kartenformat hängen nur an der Kartenzahl, und die ist offen.

## 6 Zustand und Sicht
`SPIEL`: `plaetze: [2, 3, 4]`, `verdeckt: true`, `regeln: {siebenWeiter: true, bubeAufBube: false}`. Kein Stichspiel, also ohne deren gemeinsame Felder. Dazu kommen:

| Feld | Zustand | Sicht |
| --- | --- | --- |
| `hand` | `[n × [Karte]]` | nur die eigene, sortiert; öffentlich `[]` |
| `neu` | gezogen seit dem letzten eigenen Zug, je Platz, in Ziehfolge; in `gezogen` ist nur die letzte legbar | nur die eigenen, gleiche Folge |
| `zahl` | – | `[n]`, Karten je Platz |
| `stapel` | Karten, erste wird zuerst gezogen | nur die Anzahl |
| `ablage` → `gelegt` | letzte = oberste | ganz |
| `wunsch`, `strafe`, `sieger` | `""` oder Farbe; Zahl; Platz oder −1 | ebenso, dazu `siebenWeiter`, `bubeAufBube` aus `regeln` |
| `ohne`, `misch` | Züge in Folge ohne Legen und Ziehen; Stand der Mischfolge | – |
- **Verlauf:** `"0 spiele hB p"`, `"1 ziehe 2"` (so viele kamen), `"0 weiter"`, `"2 aus"`, `"-1 mische"`. **`neuAb`** rückt erst weiter, wenn der Zug vorbei ist: Ziehen und Legen sind ein Zug.
- **Neumischen** rechnet seine Zufallsfolge aus der gespeicherten Kartenfolge (`karten.js`: `saat`, `weiter`, `zahl`). Nachspielen ergibt von selbst dasselbe, die Datei braucht kein neues Feld. Gleichverteilt [V]; `Math.imul` hat Qt 6.5 [Q9]. Im Mittel 21 bis 34 Handlungen je Spiel, höchstens 219, Datei bis 3,2 KB [V].

## 7 Seite (`SeiteMaumau`)
```
   76  [‹]   Anna    Ben   Maximilian  Dora    ‹ x 48, 112 × 112 · Spalten ab x 184, zusammen 722 · Name 28 px, y 80
  120         3       4      ▐Mau▌      6      Kartenzahl 56 px · y 192: Balken 8 px unter dem, der dran ist
  224  ┌B♣┐  ▒+1▒  ┌7♡+1┐                      seit deinem Zug: höchstens 6, Schritt 143, kleine Karten ab x 69
  382   Max.  Dora   Anna                      Name 24 px; darunter y 414 Wunschfarbe (34 px) oder wen es trifft
  480   +2   ▒▒▒▒▒  ┏7♡━┓   ♠                  Strafe 96 px um x 150, weiß auf schwarz · Stapel x 265 · Ablage x 489 · Wunsch x 752, 112 px
  792        9                                 Zahl im Stapel, 32 px
  856         ┃ Ben · halten ┃                 gedeckt: Streifen x 277, 400 × 130 · nach dem Ziehen dort Fertig, y 869, 400 × 104
 1008 ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓      Deckfläche 858 × 612, x 48, bis 1620
 1020 [ ♣ ][ ♠ ][ ♥ ][ ♦ ]                     nur bei gewähltem Buben: 4 × 198 × 104, Schritt 220
 1144 Karten, erste Reihe · 1314 zweite Reihe  Punkt 20 px unter dem Farbzeichen jeder neuen Karte (groß x + 27, y + 130; klein x + 17, y + 84)
```
| Zustand | Ablage | Stapel | Streifen | Deckfläche |
| --- | --- | --- | --- | --- |
| gedeckt | Rand 3 | – | „Ben · halten“; leer, solange ein Computer dran ist | Muster |
| ein Mensch allein, Computer dran | Rand 3 | – | – | Blatt offen, nichts wählbar |
| `zug` | Rand 8, tippbar | „halten“, 600 ms | – | passende Karten wählbar |
| `gezogen` | Rand 8, tippbar | – | *Fertig* | nur die gezogene wählbar, wenn sie passt |
| `bezahlt` | Rand 3 | – | *Fertig* | nichts wählbar |
- **Legen:** Karte antippen (Rahmen), dann die Ablage. **Bube:** Karte, Farbe (gewählt = Rand 10), Ablage; ohne Farbe nimmt die Ablage nichts an. Als letzte Karte ohne Farbe.
- **Ziehen:** den Stapel 600 ms halten, ein zweiter Finger bricht ab. Kein Knopf im Handfeld: Er läge 2 mm über den Karten, und Ziehen ist endgültig.
- ***Fertig* ist aus, solange eine Karte gewählt ist.** Pik und Herz liegen nur 47 px darunter, ein Fehltipper beendete den Zug. Nochmal auf die Karte tippen hebt die Wahl auf. *Fertig* sieht dabei unverändert aus (E): Ein blasser Knopf auf dem Tisch verriete, dass die gezogene Karte passte.
- **Seit deinem Zug:** ein Eintrag je Zug. „+1“ oben rechts an der Karte: gezogen und gelegt. Rückseite mit Zahl: nur gezogen. Ältere fallen links weg; sechs reichen in 98 bis 99 % der Blicke [V].
- **Wen es trifft** (y 414, 24 px): bei der Acht der Name durchgestrichen, Strich 3 px auf y 426. Bei der Sieben ohne Weitergeben der Name, darunter y 440 „+2“ (so viele kamen), kein eigener Eintrag.
- **Ab 17 Karten** kleines Format 100 × 150: vier Reihen zu acht ab y 1144, Schritt 94, Reihenabstand 108, bis y 1618. Passt bis 32 Karten, Tippfläche 94 × 108. Sonst gilt die Tabelle im BAUENTWURF. Größte Hand im Versuch 19 Karten, mehr als 12 in höchstens 0,4 % der Spiele.
- **`SeiteNeu`:** Platz 3 und 4 auch *frei*. Computer ohne Stufe. Zwei Schalter für die ganze Runde: *Sieben weitergeben* (y 850), *Bube auf Bube* (y 980).
- **`SeiteEnde`:** „Anna gewinnt“ oder „Niemand gewinnt“, Punktestand, *Weiter*, *Beenden*. Keine Hände. Erscheint 1,5 s nach der letzten Karte, bei mehreren Menschen nach dem Decken (E).

## 8 Computer
**Eine Stärke, reines JavaScript** (`maumau_spieler.js`, bindet nur `karten.js` ein). `Zustand.qml` ruft `zug(tisch.auftrag(), Math.random)` auf, bis der Zug vorbei ist, und zeigt ihn nach 1,5 s auf einmal.
- **Legen**, wenn etwas passt, Bube zuletzt. Sonst die Karte, von deren Farbe er am meisten behält (bringt zu zweit nichts Messbares, zu viert rund einen halben Punkt).
- **Sieben und Acht** bevorzugt, sobald der Nächste höchstens 2 Karten hat; vorher Sieben zurückstellen. Acht zu zweit immer bevorzugt.
- **Wunsch:** eigene häufigste Farbe, bei Gleichstand die, von der am meisten gefallen ist.

| gewonnen, einer gegen lauter gleiche [V] | 2 Plätze (Gleichstand 50 %) | 3 (33,3 %) | 4 (25 %) | Spiele je Zelle |
| --- | --- | --- | --- | --- |
| Regel gegen Zufallszüge | 95,4 | 91,2 | 87,1 | 60.000 |
| Regel gegen „irgendeine passende, Bube zuletzt“ | 52,5 | 35,6 | 26,8 | 240.000 |
| 400 Stichproben je Zug gegen Regel (zwei Läufe) | rund 57 | rund 38 | rund 27 | je 1.800 |
| Hellseher (kennt alle Karten) gegen Regel | 90,9 | 78,1 | 61,5 | 3.000 |
- **Keine Stufen:** 57 gegen 50 % fällt erst nach rund 200 Spielen auf; schwächer ginge es nur mit absichtlich dummen Zügen. **Kein C:** 0,004 ms je Zug am Mac, auch hundertmal langsamer unmerklich.
- **Geheimhaltung** sichern Zwillingstest und `ordnung.test.js`. Ein Test über die Gewinnquote taugt nicht: Die feste Regel läse ein Leck gar nicht.

## 9 Lektion
Eine, bei den Grundlagen, kein eigener Reiter. `maumau`, „Sieben, Acht, Bube“: Danach kannst du sagen, was passt, wer dran ist und was eine Strafe kostet, und du sparst den Buben auf.
1. `zeigen`: Farbe oder Wert; der Bube passt fast immer und wünscht.
2. `waehlen` (`rechnung`): Zu dritt liegen `k7` und `p7`, du hast keine Sieben. Wie viele Karten ziehst du? 4.
3. `karte` (`sicher`): Zu zweit, `h8` liegt, du hast `k8 p8 kA`. Womit gewinnst du sicher? Nur `p8`, dann `k8`, `kA`.
4. `waehlen` (`rechnung`): Hand nach dem Buben `kA k9 kD pZ`, gefallen `hB kK k7 hK h9 h7 oA pK`, der Nächste hat 3 Karten, *Bube auf Bube* ist aus. Bei welcher Farbe hat er am seltensten eine passende Karte auf der Hand? Kreuz 28 %, Herz 51 %, Pik 60 %, Karo 68 %, „bei zufälliger Verteilung“. Nicht nach „legen“ fragen: Mit Ziehen wären es 37 / 62 / 72 / 79 %.
5. `zeigen`: „Faustregel“: Bube zuletzt, eigene Farbe wünschen; aber lieber den Buben legen als ziehen.
6. `ausspielen`: ein Spiel gegen den Computer.

Beleg für Schritt 5 [V, je 120.000 Spiele, zu zweit / zu viert statt 50 / 25 %]: Bube früh 42,7 / 19,5; lieber ziehen als den einzig passenden Buben legen 42,1 / 18,7; beliebig wünschen 42,6 / 22,8. „Farbe behalten“ nicht als Faustregel lehren.

## 10 Prüffälle
Wenn nichts anderes steht: *Sieben weitergeben* an, *Bube auf Bube* aus. „/“ trennt Fälle.

| Nr | Lage | Ergebnis |
| --- | --- | --- |
| U1 | 3 Plätze, Geber 0, Karten in Blattfolge `kA kZ kK kD kB k9 k8 k7 pA …` | Platz 1: `kA kD k8 pZ pB`; Start `p7` ohne Strafe; 16 im Stapel; erlaubt `pZ`, `pB` mit 4 Wünschen, `ziehe` |
| U2 / U3 | Start `p8` / Start `hB`, Hand `hA kB p9` | niemand setzt aus / nur `hA`, mit *Bube auf Bube* auch `kB`; dazu `ziehe` |
| U4 / U5 | Hand `h9 pK kB oA` auf `hK` / Hand `hA p9 kB` auf `hB` mit Wunsch Pik | `h9 pK kB` / nur `p9`, mit *Bube auf Bube* auch `kB` |
| U6 / U7 | zu dritt `k7`, `p7`, dann Hand `kB pZ hZ` / zu zweit alle vier Siebenen | nur `ziehe`: 4 Karten, `weiter`, der Nächste ohne Strafe / 8 Karten |
| U8 | Strafe für `k7` ist bezahlt, der Nächste hat `p7 k9 oB hD` | `p7 k9 oB`; `p7` beginnt wieder bei 2 |
| U9 / U10 | Strafe 4, Stapel 1, unter der obersten Karte 3 / nur 1 | zieht 1, mischt, zieht 3, Stapel 0 / zieht 2, Rest entfällt, Strafe 0 |
| U11 | zu dritt nichts mehr da, alle drei ziehen / der Zweite legt dazwischen `k7` auf `k9` | Ende ohne Sieger, 0 : 0 : 0 / kein Ende; der Dritte zieht die freie `k9`, Rest entfällt |
| U12 / U13 | Acht zu dritt und zu viert / zu zweit `k8`, dann `p8` | der Übernächste / derselbe, auch nach der zweiten |
| U14 | letzte Karte `k7`, `k8` oder `kB` auf `k9` | sofort gewonnen, 1 Punkt; niemand zieht mehr; Bube ohne Wunsch, `spiele kB h` ist nicht erlaubt |
| U15 / U16 | auf `kK` gezogen `k9`, Hand auch `kA` / gezogen `oZ` | `k9` oder `weiter`, nicht `kA` / nur `weiter`; der Zug endet nicht von selbst |
| U17 | Weitergeben aus, `k7` zu dritt / zu zweit | Platz 1 bekommt 2, auch mit eigener Sieben, Platz 2 ist dran / derselbe noch einmal |
| U18 | letzte Stapelkarte gezogen, Ablage `kK oD hB`, Wunsch Pik | sofort gemischt, Stapel 2; oberste Karte und Wunsch bleiben |
| U19 / U20 | gezogen, obwohl `k9` passte / `kB` auf offene Strafe | erlaubt, ohne Hinweis / nicht erlaubt |
| U21 | alle ziehen nur, zu zweit / dritt / viert | Ende ohne Sieger nach 44 / 35 / 26 Handlungen |
| U22 | Tisch, Mensch, Computer, Mensch, Computer: nach dem Legen / nach *Fertig* | beide Male sofort gedeckt, der Computer spielt erst danach |
| U23 | zwei Menschen: nach eigener Acht / Weitergeben aus, nach eigener Sieben / sonst | offen / offen / gedeckt |
| U24 | Seite: Bube gezogen und gewählt, *Fertig* getippt / Karte nochmal getippt, dann *Fertig* | nichts geschieht, *Fertig* sieht gleich aus / Zug vorbei |
| U25 | Weitergeben aus, vier Plätze: Platz 0 legt `k7`, Platz 1 bekommt 2 | ein Eintrag „seit deinem Zug“, darunter der Name von Platz 1 und „+2“ |
| U26 | Hand mit 16 / 17 / 30 Karten | zwei Reihen groß / vier Reihen klein, alles in der Deckfläche, Tippflächen ≥ 94 px |
| U27 | Sicht in `ende`, je Platz und öffentlich | keine fremde Handkarte, auch nicht auf `SeiteEnde` |
| U28 | Weitergeben aus, zu dritt: Platz 1 bekam `p9 k8` aufgezwungen, zieht in seinem nächsten Zug auf `kD` noch `oZ` | nur `weiter`, nicht `k8`; `neu` = `p9 k8 oZ` |
- **Zufallsspiele** zu 80 % mit „legen, wenn etwas passt“. Rein zufällig dauern sie im Mittel 310 bis 380, gemessen bis 2.323 Handlungen (900 Spiele): keine Testgrenze darunter.
- **Gebaut 28.12.2026:** U1–U23, U27, U28 in `tests/maumau.test.js`, U22 und U24–U26 in `tests/maumau_ui_test.py`; 6.000 Spiele Zug für Zug gleich mit dem Versuchscode. Der eigene laufende Zug steht nicht unter „seit deinem Zug“ (E).
- Im Versuch bestanden [V]: U1–U20 (U21 in `maumau-pruefung/endlos.js`); 6.000 Spiele Zug für Zug gleich mit einer zweiten Umsetzung; 81.120 Zwillinge ohne Unterschied; sechs eingebaute Lecks alle gefunden.

## 11 Unbelegt und Quellen
- Ob 600 ms Halten zum Ziehen auf Dauer stört; Lesbarkeit der 24-px-Namen und des Strichs bei der Acht. Der Versuchscode lief nur in Node, nicht in QML. Wechsel und Handgrößen stammen von Computerspielern, Stärke gegen Menschen ist ungemessen.
- Wie verbreitet die Hausregeln sind, nennt keine Quelle. Q3 bis Q8 über ein zusammenfassendes Lesewerkzeug gelesen, nur Q1 und Q2 im Wortlaut.

Q1 Schmidt, Nr. 126: https://www.schmidtspiele.de/files/Retail/300dpi_JPG/49188_150er_Kompakt_Spielesammlung_D.pdf · Q2 Interspar: https://cdn1.interspar.at/cachableservlets/articleDoc.dam/at/99990008/pdf_misc1.pdf · Q3 https://www.spielregeln.de/mau-mau.html
Q4 https://de.wikibooks.org/wiki/Kartenspiele:_MauMau · Q5 https://de.wikipedia.org/wiki/Mau-Mau_(Kartenspiel) · Q6 https://en.wikipedia.org/wiki/Mau-Mau_(card_game) · Q7 https://www.giga.de/entertainment/mau-mau-regeln-das-steckt-hinter-7-8-dame-und-der-letzten-karte--01J5QNX724YT6H3QAGHGKXRHMF
Q8 https://www.rtv.de/mau-mau-regeln-spielablauf-und-beliebte-varianten/ · Q9 https://raw.githubusercontent.com/qt/qtdeclarative/6.5/src/qml/jsruntime/qv4mathobject.cpp
