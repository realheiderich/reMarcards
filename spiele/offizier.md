# Offiziersskat

2 Plätze, 32 Karten, `art: "offizier"`. Gemeinsames (Karten, Schnittstelle, Speicher, Protokoll, allgemeine Tests, Maße der Knöpfe): siehe BAUENTWURF.
**(E)** = eigene Festlegung. [Q1]… = Quellen, Abschnitt 11. Maße in px, Seite 954 × 1696. Etappe 1b: zwei Menschen, Punktestand über 6 Spiele. Etappe 3: Computer und Lektionen.

## 1 Fassung
**Alles liegt offen oder ist für beide verdeckt.** Auch der Besitzer kennt seine verdeckten Karten nicht [Q2, Q3]. Darum liegt das Tablet flach in der Mitte, nichts wird gedeckt, niemand reicht weiter.
„Ansager“ ist, wer nicht gibt.

| Frage | Wikipedia [Q4] | skat-palast [Q3] | skat.eu [Q2] | kartenspiel.org [Q5] | KDE [Q6] | **Hier gilt** |
| --- | --- | --- | --- | --- | --- | --- |
| Wer sagt Trumpf an | Nichtgeber | Nichtgeber | Nichtgeber | Nichtgeber | ausgelost | **Nichtgeber** |
| Wann | nach seinen ersten 4 offenen Karten | ebenso | – | – | – | **ebenso** |
| Grand | ja | ja | oft | – | ja | **ja** |
| Verdeckte Karte umdrehen | nach dem Stich | nach dem Stich | widersprüchlich | sofort | sofort | **nach dem Stich, beide zugleich** |
| 60 : 60 | Geber gewinnt, vereinfacht 1 : 1 | absprechen | – | unentschieden | je 1 Punkt | **unentschieden, je 1 Punkt** |
| Wertung | Spielwert wie Skat oder 2/3/4 | beides | Strichliste oder Spielwert | – | 2/3/4 | **2/3/4** |
- **Nach dem Stich umdrehen:** Sonst kennt der Nachspielende eine Karte mehr als der Ausspielende.
- **2/3/4 statt Spielwert:** Der Ansager kennt nur 4 seiner 16 Karten und darf nicht passen. Spitzen und doppelter Verlust rechneten nur Glück ab.
- **Fehlt bewusst (E):** Harlekinskat und Admiralsskat, denn dort hat jeder Handkarten [Q4], man müsste verdecken. Passen, Ramsch, Reizen, Kontra und Re: Jede Zusatzfrage kostet mehr, als sie bringt.

## 2 Karten, Rang, Augen, Bedienen
- `blatt`: vier Farben `k p h o` mit `A Z K D B 9 8 7`. Augen: Ass 11, Zehn 10, König 4, Dame 3, Bube 2, sonst 0; zusammen 120.
- **Trumpf bei einer Farbe** (`k p h o`), 11 Karten: `kB pB hB oB`, dann Ass, Zehn, König, Dame, 9, 8, 7 der Trumpffarbe. **Grand** (`g`): nur die vier Buben.
- Übrige Farben: Ass, Zehn, König, Dame, 9, 8, 7. Ein Bube gehört **nie** zu seiner Farbe.
- **Bedienen:** Wer eine offene Karte derselben Farbe hat (Trumpf zählt als eine Farbe), muss eine davon spielen. Sonst ist jede offene Karte erlaubt. Verdeckte zählen nie, auch wenn sie passen würden [Q2]. Kein Stichzwang.
- Den Stich macht der höchste Trumpf, sonst die höchste Karte der ausgespielten Farbe. Wer ihn macht, spielt aus.

## 3 Ablauf
Jeder hat 8 feste Plätze, je eine offene auf einer verdeckten Karte. Stelle 0–3 ist die Reihe zur Tischmitte, 4–7 die Reihe vor dem Spieler, jeweils aus seiner Sicht von links. Nichts rückt nach.

| Phase | wer | Art | erlaubt | danach |
| --- | --- | --- | --- | --- |
| (Geben) | App | – | – | je 4 verdeckt an Ansager und Geber, 4 offen auf die des Ansagers (Stelle 0–3) → `trumpf` |
| `trumpf` | Ansager | offen | `trumpf k`, `trumpf p`, `trumpf h`, `trumpf o`, `trumpf g`; eine davon ist Pflicht | App legt den Rest: 4 offen Geber, 4 verdeckt Ansager, 4 verdeckt Geber, 4 offen Ansager, 4 offen Geber → `spiel`, Ansager |
| `spiel`, Ausspiel | wer dran ist | offen | `spiele <Karte>`: jede eigene offene Karte | der andere |
| `spiel`, Nachspiel | der andere | offen | `spiele <Karte>`: bedienen (Abschnitt 2) | Stich an den Gewinner, dann drehen sich auf beiden Seiten die freien verdeckten Karten um; der Gewinner spielt aus |
| `ende` | – | – | – | nach dem 16. Stich |
- Die Kartenfolge steht von Anfang an fest, auch für die Karten, die bei der Ansage noch nicht liegen.
- **16. Stich:** Jeder hat nur eine Karte, den legt die App (siehe BAUENTWURF): 1 s nach dem 15. beide Karten zugleich, nach weiteren 1,5 s das Ende (E). Sonst spielt sie nie von selbst.
- Keine Rücknahme: Danach ist eine verdeckte Karte bekannt.

## 4 Wertung und Ende
Sieger ist, wer mindestens 61 Augen hat, ob Ansager oder Geber.

| Ergebnis | Punkte | `rechnung` |
| --- | --- | --- |
| gewonnen | 2 | `["Gewonnen", 2]` |
| … Gegner höchstens 30 Augen | 3 | dazu `["Gegner höchstens 30 Augen", 1]` |
| … Gegner ohne Stich | 4 | dazu `["Gegner ohne Stich", 1]` |
| 60 : 60 | je 1 | `["60 : 60", 1]`, `sieger: []` |
- Grenze 30 (E): Die Quellen sagen „unter 30“ [Q3, Q4] oder „90 reichen“ [Q2]; die Skatordnung sagt höchstens 30 [Q1 2.5.5].
- Den ersten Geber lost die App, danach wechselt er nach jedem Spiel. **Eine Partie hat 6 Spiele** (E), jeder sagt dreimal an. Gleichstand bleibt unentschieden.

## 5 Wer sieht was
Beide Plätze und die öffentliche Sicht sind immer gleich, bis auf `platz`, `erlaubt` und `neuAb`. Der Computer bekommt dasselbe wie der Mensch.

| Phase | Wissen (steht in der Sicht) | Anzeige | niemand |
| --- | --- | --- | --- |
| `trumpf` | die 4 offenen Karten des Ansagers; wo verdeckte liegen | dasselbe | die 8 verdeckten und die noch nicht gegebenen Karten; die App deutet sie auch nicht an |
| `spiel` | alle offenen und alle gefallenen Karten, Augen und Stiche beider Seiten | offene Karten, laufender und voriger Stich, Trumpf. **Kein Augenstand**, keine älteren Stiche | die noch verdeckten Karten, auch nicht Besitzer und Computer |
| `ende` | alles | Augen, Rechnung, alle 16 Stiche | – |

## 6 Zustand und Sicht
`SPIEL`: `plaetze: [2]`, `verdeckt: false`, `phasen: {trumpf: "offen", spiel: "offen"}`, `regeln: {}`. Zu den gemeinsamen Feldern der Stichspiele kommen nur:

| Feld | Zustand | Sicht |
| --- | --- | --- |
| `oben: [[8], [8]]` | offene Karten je Platz, `""` = leer | ebenso; in `trumpf` nur Stelle 0–3 des Ansagers, sonst `""` |
| `unten: [[8], [8]]` | verdeckte Karten, `""` = keine mehr | `"x"` statt der Karte; in `trumpf` nur Stelle 0–3 beider Plätze, sonst `""` |

`trumpf` ist `k p h o g`. Umdrehen steht im Verlauf als `"0 deckt kA"`, zuerst Platz 0. Ein Spiel hat immer 33 Handlungen: 1 Ansage, 32 Karten.

## 7 Seite (`SeiteOffizier`)
Zwei Spieler gegenüber, Platz 0 unten. Karten, Knöpfe und Stichplatz des oberen Spielers sind um 180° gedreht. Oben und unten bleiben 76 px leer (AppLoad-Leiste; für den Oberen liegt sie unten).
```
y   76 ┌Z♥┐┌B♣┐┌7♦┐┌A♠┐   Spieler oben: Stapel x 24, 256, 488, 720, je 210 × 300 (seine Stellen 7 6 5 4)
   388 ┌D♣┐┌K♥┐┌K♦┐┌Z♠┐   seine Stellen 3 2 1 0
   690 ━━━━━━━━━━━━━━━━   Balken 8 px beim Spieler, der dran ist: y 690 oben, y 998 unten
   698 ▯▯ ┌9♠┐┏━━┓ ♥ [‹]  voriger Stich klein x 24 und 88, y 773 · Stich x 269 (oben) und 485 (unten), y 698
                          Trumpf 112 px, x 706, y 792 · ‹ 112 × 112, x 830, y 792
  1008 ┌8♣┐┌7♥┐┌Z♣┐┌9♦┐   Spieler unten: Stellen 0–3
  1320 ┌D♥┐┌8♠┐┌K♠┐┌B♦┐   Stellen 4–7, bis y 1620
```
- **Stapel:** offene Karte 200 breit; liegt noch eine darunter, schauen rechts 10 px Rückseite heraus. Liegt die verdeckte frei, zeigt der Platz die Rückseite. Leerer Platz: weiß.
- **Legen:** eigene Karte antippen (Rahmen 8 px), dann den eigenen Platz im Stich, aus eigener Sicht rechts der Mitte (leer, Rand 8; fremder Platz Rand 3). Tippfläche dort nur 200 × 180 (y 758–938): Die Kartenreihe beginnt 10 px unter dem Platz.
- **Voller Stich** bleibt groß liegen, bis der Gewinner eine Karte antippt oder der Computer ausspielt. Dann wird er klein, und der Platz ist leer. Hebt der Gewinner die Wahl auf, bleibt der Stich klein.
- Grand zeigt „G“ statt des Farbzeichens.
- **Ein Mensch gegen den Computer:** Der Mensch sitzt immer unten, die Karten des Computers stehen aufrecht (E). Seine Karte erscheint nach 1,5 s, die Trumpfansage ebenso.

**Phase `trumpf`:** Im mittleren Streifen statt Stich und Trumpfzeichen, zum Ansager gedreht (Maße aus Sicht von unten; ‹ bleibt an seiner Stelle):
```
   724  [ ♣ ][ ♠ ][ ♥ ][ ♦ ][Grand]     5 × 122 × 104, Abstand 15, x 142–812; gewählt = Rand 10
   868          [   Ansagen   ]         400 × 104, x 277; blass, bis etwas gewählt ist
```
Zweites Tippen auf dieselbe Farbe hebt die Wahl auf, Doppeltippen sagt also nie an. Karten sind in dieser Phase nicht antippbar.

**`SeiteEnde`** (aufrecht zu Platz 0): y 76 „Anna gewinnt · 3“ oder „Unentschieden“ · 220 Augen „92 : 28“ und die Rechnung · 420 „Spiel 3 von 6“ und Punktestand · 560 alle 16 Stiche ohne Blättern, 4 × 4, x 48 + 231 · i, y 560 + 190 · j, je zwei kleine Karten im Abstand 64 in Spielfolge, 6-px-Strich unter der Siegerkarte · 1560 *Weiter*, nach dem 6. Spiel *Beenden*.

## 8 Computer
Verfahren wie im BAUENTWURF, im C-Programm `gegner`. Verdeckte Karten werden gleichverteilt neu gemischt. Das ist hier genau richtig: Der Gegner weiß nicht mehr, sein Spiel verrät also nichts.

| Lage | Rechnung |
| --- | --- |
| Trumpfansage | je Spielart (4 Farben, Grand) 40 Verteilungen der übrigen 28 Karten, reihum, jede gerechnet wie in der nächsten Zeile; beste Quote. Geschätzt 1 s, höchstens 1,5 s; auf allen Stufen gleich (E) |
| Stiche 1–5 | beide Seiten spielen bis Stich 5 nach Faustregel, ab Stich 6 genau: 2 ms je Verteilung am Mac, Planwert Tablet 40 ms, also 37 in 1,5 s |
| ab Stich 6 | jede Verteilung genau (Stich 6: 1,0 ms, Stich 8: 0,12 ms am Mac) |
| nichts mehr verdeckt | einmal vollständig; jede Karte ist bewiesen richtig |
- Volle Rechnung ab Stich 1 wäre zu teuer (Mac: 70, 34, 17, 3,5 ms je Verteilung in Stich 1 bis 4) und im Versuch nicht messbar besser: 126 von 240 Spielen gegen das Verfahren oben, je 16 Verteilungen.
- **Drei Ausgänge:** Schwellen 61 und 60. Note je Karte = Siege + halbe Unentschieden, denn 60 : 60 bringt halb so viel wie ein Sieg (E). Sind Karten danach gleich gut, entscheidet die Schwelle 90 (3 Punkte), dann: kein Trumpf, bei eigenem Stich viele Augen, sonst wenige; unter echten Nachbarn (7, 8, 9) der Zufall.
- Aufhören, wenn eine Karte nach mindestens 20 Verteilungen um mehr als drei Standardfehler führt. Der Zeitpunkt der Karte ändert sich dadurch nicht.
- **Faustregel:** Ausspielen: unschlagbare Karte mit vielen Augen, sonst wenig Augen, Trumpf sparen. Antwort: in der Farbe stechen, mit vielen Augen; mit Trumpf erst ab 2–3 Augen im Stich; sonst wenig Augen abwerfen. Gewichte: `.werkzeuge/entwurf/versuch/offizier.c`, `regel`.
- Schwäche, hingenommen: Er rechnet, als könnte er künftige Aufdeckungen einplanen. Mehr Verteilungen heilen das nicht [Q7].

| Stufe | Rechnung | gemessen (jede Gabe zweimal, Plätze getauscht) |
| --- | --- | --- |
| Leicht | nur Faustregel | – |
| Mittel | 4 Verteilungen | 61 % von 600 gegen Leicht. Eine einzige taugt nichts: 47 % von 400 |
| Stark | 1,5 s, mindestens 37 | 16 gegen 4: 62 % von 300. Mehr bringt kaum etwas: 48 gegen 16 52,5 % von 600, 160 gegen 48 52 % von 160 |

**Prüfung:** Löser gegen vollständige Suche (im Versuch 2.773 Lagen, 0 Fehler), neu mit drei Ausgängen. Turnier: jede Stufe gewinnt mindestens 58 % von 1.000 Spielen gegen die darunter.

## 9 Lektionen
Z = `zeigen`, W = `waehlen`, K = `karte`, P = `ausspielen`. Die Trumpfwahl ist Ermessen, dazu nur Faustregeln.

| id | Titel | danach kannst du … | Schritte |
| --- | --- | --- | --- |
| **Grundlagen** | (mit diesem Spiel gebaut, für alle Stichspiele) | | |
| werte | Karten und Augen | Reihenfolge und Augen der Karten nennen | Z W |
| stich | Stich und Bedienen | sagen, wem ein Stich gehört und welche Karten erlaubt sind | Z W K |
| trumpf | Trumpf | stechen oder abwerfen, wenn du nicht bedienen kannst | Z K |
| buben | Die vier Buben | die elf Trümpfe ordnen; ein Bube gehört nicht zu seiner Farbe | Z W K |
| zaehlen | Bis 61 zählen | Augen mitzählen und sagen, wie viele noch fehlen | Z W |
| **Offiziersskat** | | | |
| auslage | Auslage und Aufdecken | die Auslage lesen; sagen, wann eine verdeckte Karte erscheint | Z K |
| trumpf-holen | Trumpf holen, Zehnen retten | dem Gegner erst die Trümpfe nehmen, dann Asse spielen (Karten wie O21, aber Stand 55 : 50: `h8` → 70 : 50 gewonnen, `pA` → 59 : 61 verloren) | Z K |
| aufdecken | Aufdecken mit Absicht | zählen, was noch verdeckt ist; die Chance einer Karte ausrechnen | Z W K |
| offizier-partie | Zu Ende rechnen, ganze Partie | billige Stiche abgeben, das Ende sicher spielen, eine Partie gewinnen | Z K P |
- Beweisarten: `rechnung` in den Grundlagen, `offen` ohne verdeckte Karten, `zufall` mit verdeckten. Gefragt wird dann „Höchste Gewinnchance?“, angezeigt ein Bruch („5 von 6“). Ein mögliches Unentschieden steht extra und zählt nicht als Gewinn: Der Löser sucht bei `zufall` die meisten Siege, nicht wie der Computer Siege + halbe Unentschieden (Abschnitt 8).
- `zufall` nur mit höchstens 8 Reststichen und 4 verdeckten Karten (JavaScript am Mac höchstens 1,0 s je Lage) und nur, wenn die beste Karte mindestens 10 Prozentpunkte vorn liegt.
- **Tisch auf `SeiteLektion`** (y 196–1148): Auslagen klein, Tippfläche der ganze Stapelplatz 210 × 150, x wie Abschnitt 7. Reihen y 196, 359 (oben), Stich groß y 522–822, Reihen y 835, 998 (unten).

## 10 Prüffälle
Platz 0 ist Ansager, Platz 1 Geber, wenn nichts anderes steht. O2 bis O5 bilden zwei Folgen: O2–O3 und O4–O5.

| Nr | Lage | Ergebnis |
| --- | --- | --- |
| O1 | Karten in Blattfolge `kA kZ kK kD kB k9 k8 k7 pA …` | Platz 0 verdeckt `kA kZ kK kD` + `hA hZ hK hD`, offen `pA pZ pK pD` + `oA oZ oK oD`; Platz 1 verdeckt `kB k9 k8 k7` + `hB h9 h8 h7`, offen `pB p9 p8 p7` + `oB o9 o8 o7` |
| O2 | Trumpf Herz, gespielt `o7`; offen `p8 oB hK`, darunter verdeckt `oA` | alle drei erlaubt: Karo-Bube ist kein Karo, das verdeckte Ass zählt nicht |
| O3 | darauf `p8` | 0 Augen an den Ausspielenden, er bleibt dran; lag unter beiden Karten eine verdeckte, werden beide umgedreht und stehen im Verlauf |
| O4 | Trumpf Herz, gespielt `h7`; offen `oA oB hK` | nur `oB`, `hK` |
| O5 | darauf `hK` | König gewinnt, 4 Augen, sein Besitzer spielt aus; der Platz bleibt leer, wenn nichts darunter lag |
| O6 / O7 / O8 | 61 : 59 / 59 : 61 / 60 : 60 | 2 : 0 / 0 : 2 / 1 : 1 mit `sieger: []` |
| O9 / O10 | 90 : 30 / 89 : 31 | 3 : 0 / 2 : 0 |
| O11 / O12 | 120 : 0, Gegner ohne Stich / mit einem Stich ohne Augen | 4 : 0 / 3 : 0 |
| O13 / O14 | Grand, gespielt `kK`, offen `kA p7` / gespielt `oB`, offen `kA hB` | nur `kA` / nur `hB` |
| O15 / O16 | Trumpf Herz, `hA`, offen `oB kA` / Trumpf Kreuz, `oB`, darauf `pB` | nur `oB` erlaubt, er gewinnt, 13 Augen / Pik-Bube gewinnt, 4 Augen |
| O17 | Sicht in `trumpf` aus O1, für Platz 0, Platz 1 und öffentlich | `oben` nur `pA pZ pK pD` bei Platz 0; `unten` je 4 × `x`; sonst `""`. Die übrigen 28 Karten beliebig vertauscht: Sicht gleich |
| O18 | `trumpf`: Platz 1 sagt an / Platz 0 spielt `pA` / Platz 0 `trumpf n` | jeweils nicht erlaubt |
| O19 | 15 Stiche gespielt | die letzten zwei Karten spielt `tisch.js`; 33 Handlungen gespeichert, `ende` |
| O20 | Löser: Trumpf Herz, alles offen, Stand 50 : 57, Platz 0 dran mit `oD k9 oZ`, Gegner `h9 o8 h7` | `oZ` → 60 : 60, unentschieden; `oD` → 53 : 67, `k9` → 50 : 70, verloren. Er wählt `oZ` |
| O21 | Löser: Trumpf Herz, alles offen, Stand 77 : 28, Platz 0 dran mit `pA h8`, Gegner `h7 kK` | beide Karten gewinnen: `h8` → 92 : 28 (3 Punkte), `pA` → 81 : 39 (2 Punkte). Er wählt `h8` |
| O22 | sechs Spiele, erster Geber gelost | Geber wechselt jedes Mal, jeder sagt dreimal an, danach ist die Runde zu Ende; 6 : 6 Punkte = unentschieden |
| O23 | Seite: Farbe doppelt antippen / Karte wählen und bei y 960 tippen / nach vollem Stich eine Karte wählen | nichts angesagt / nichts gelegt / Stich wird klein, eigener Platz leer mit Rand 8 |

Dauerprüfung zusätzlich zum BAUENTWURF: jedes Zufallsspiel hat 16 Stiche, 33 Handlungen und 120 Augen; die Sichten beider Plätze zeigen nach jeder Handlung dieselben Karten.

## 11 Unbelegt und Quellen
- Partielänge 6 Spiele nach Gefühl; wie lange ein Spiel auf E-Ink dauert, ist ungemessen. Ebenso, ob gedrehte kleine Karten und Umrisse von gegenüber gut lesbar sind.
- Die Spielstärken sind mit 60 : 60 als Niederlage des Ansagers und mit einer einfacheren Trumpfwahl gemessen; nach dem Einbau neu messen. Zwei Schwellen kosten mehr Rechenzeit, wie viel, ist offen. Stärke gegen Menschen: ungemessen.
- Q2 bis Q6 über ein zusammenfassendes Lesewerkzeug gelesen, nicht im Wortlaut.

Q1 Internationale Skatordnung 2018: https://dskv.de/app/uploads/sites/18/2020/08/ISKO.pdf · Q2 https://www.skat.eu/skat-spielen/zu-zweit · Q3 https://www.skat-palast.de/offiziersskat/ · Q4 https://de.wikipedia.org/wiki/Offiziersskat
Q5 https://kartenspiel.org/bauernskat/ · Q6 KDE-Handbuch: https://silo.tips/download/das-handbuch-zu-offiziersskat-martin-heni-eugene-trounev-korrektur-mike-mcbride · Q7 Long u. a. 2010: https://cdn.aaai.org/ojs/7562/7562-13-11092-1-2-20201228.pdf
