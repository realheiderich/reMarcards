# Sechsundsechzig (`art: "sechs"`)

2 Spieler, 24 Karten. Nur was dieses Spiel betrifft; Decken, Karten, Speicher, Schnittstelle und allgemeine Tests: siehe BAUENTWURF. **(E)** = eigene Festlegung. Belege [Q1]… am Ende.

## 1 Fassung
Eine amtliche Fassung gibt es nicht [Q1]. Es gilt:

| Frage | gilt | Grund |
| --- | --- | --- |
| Geber | den ersten lost die App aus (E), dann abwechselnd [Q2, Q3]; nach 0 Punkten gibt derselbe noch einmal [Q1] | gerecht; Q1 lässt den Gewinner geben |
| 20/40 vor dem ersten Stich | erlaubt, zählt erst mit einem eigenen Stich [Q1, Q2, Q3] | |
| 20/40 bei leerem oder zugedecktem Talon | nein [Q1] | das wäre Schnapsen |
| Trumpfneun tauschen | nur am eigenen Ausspiel, mit mindestens einem Stich [Q1, Q2] | |
| … auch sofort, wenn der Gegner zudeckt | nein (Q1: ja) | die App müsste nachfragen und verriete die Neun |
| Zudecken | nur, wenn beide 6 Karten haben, also nach dem Ziehen (Q1, Q2: auch davor) | sonst eine Frage nach jedem Stich |
| letzter Stich | +10, nicht nach Zudecken [Q1, Q2, Q3] | |
| falsch gemeldet | 2, war der Gegner stichlos 3 [Q2]; Q1 immer 2 | dieselbe Regel wie beim gescheiterten Zudecken |
| Gegner des Zudeckers meldet richtig | 2, war er beim Zudecken stichlos 3 [Q3]; Q1 immer 2 | ebenso |
| Stiche des Gegners nach dem Zudecken | zählen für ihn [Q1]; Q3 zählt sie nicht | was gestochen ist, zählt |
| niemand meldet, Talon offen | der höhere Stand gewinnt, Gleichstand 0 Punkte [Q1] | |
| Voriger Stich | bleibt sichtbar (E); Q1 nur bis zum nächsten Ausspiel, Q2 gar nicht | wer ausspielt und verliert, hätte die Antwortkarte sonst nie gesehen |
| Partie | bis 7 Punkte, aufwärts gezählt, 7 : 0 ohne Aufschlag | |

**Bewusst weggelassen:** Bummerl, Schnapsen-Regeln, Zudecken vor dem Ziehen, Tauschen außer der Reihe: Sie kosten Nachfragen und bringen wenig.

## 2 Karten, Rang, Augen, Bedienen
- Blatt: `A Z K D B 9` in `k p h o`. Rang Ass, Zehn, König, Dame, Bube, Neun; der Bube ist hier eine gewöhnliche Karte.
- Augen: Ass 11, Zehn 10, König 4, Dame 3, Bube 2, Neun 0; zusammen 120.
- **Stich:** Trumpf schlägt Farbe, höher schlägt niedriger in derselben Farbe, sonst gewinnt der Ausspielende.
- **Talon offen:** Zugeben darf man jede Karte.
- **Streng** (Talon leer oder zugedeckt): gleiche Farbe und höher; sonst gleiche Farbe; sonst Trumpf; sonst jede Karte [Q1].
- Sortierung: Trumpf, dann Kreuz, Pik, Herz, Karo, je hoch nach niedrig. Die Logik liefert die Hand sortiert.

## 3 Ablauf
Geben: 3 an den Nichtgeber, 3 an den Geber, 3, 3; die 13. Karte liegt offen als Trumpfkarte, die übrigen 11 verdeckt darauf. Talon = 12 Karten, die Trumpfkarte zuunterst. Der Nichtgeber spielt aus.

| Phase | wer | | Handlungen | danach |
| --- | --- | --- | --- | --- |
| `ausspiel` | wer dran ist | allein | `tausche`, `paar h`, `zudecke`, `melde`, `spiele hK` | `nachspiel`; nach `melde` `ende` |
| `nachspiel` | der andere | allein | `spiele k9` | Stich zum Gewinner, ziehen, `ausspiel` des Gewinners; ohne Karten `ende` |

- `tausche`: hat die Trumpfneun, mindestens einen Stich, Talon weder leer noch zugedeckt. Die Neun geht unter den Talon, die Trumpfkarte auf die Hand. Nicht mehr nach `paar`.
- `paar h`: hat `hK` und `hD`, Talon weder leer noch zugedeckt, ein Paar je Ausspiel. Trumpf 40, sonst 20. Zuletzt beim Ausspiel zum 6. Stich. Danach erlaubt: nur `spiele hK`, `spiele hD`, `zudecke`, und `melde` ab dem ersten Stich.
- `zudecke`: Talon weder leer noch zugedeckt, auch vor dem ersten Stich. Danach streng, kein Ziehen, Tauschen, Ansagen, keine 10 für den letzten Stich. Gemerkt wird, wer zugedeckt hat und ob der Gegner **in diesem Augenblick** stichlos war. Ein vorher angesagtes Paar bleibt bindend.
- `melde` = „66 ansagen“: ab dem ersten eigenen Stich, auch unter 66. Die App prüft erst jetzt und erinnert nie daran.
- **Ziehen** (Talon offen): der Gewinner zuerst, dann der andere. Den letzten offenen Trumpf bekommt der Verlierer des 6. Stichs.
- **Letzter Stich:** Die App spielt nur die nachgespielte Karte selbst; der Ausspielende könnte noch melden.
- Wer den Stich mit der zweiten Karte macht, spielt sofort weiter aus: kein Wechsel. Rund 13 Wechsel je Spiel, 107 je Partie (10–90 %: 70–145), 8 Spiele je Partie, ohne Zudecken und Tauschen gezählt; höchstens möglich sind 22 je Spiel.

## 4 Wertung
`stand` = Augen in den eigenen Stichen + Ansagen (Ansagen nur mit mindestens einem eigenen Stich).
1. **Richtig gemeldet** (Stand ≥ 66): Gegner ohne Stich 3, Gegner unter 33 → 2, sonst 1.
2. **Verloren** hat, wer falsch meldet, der Zudecker, der es nicht schafft, und der Zudecker, dessen Gegner richtig meldet. Der andere bekommt 2, war er stichlos 3. „Stichlos“ gilt für den Augenblick des Zudeckens, wenn der Verlierer zugedeckt hat, sonst für den des Meldens.
3. **Karten zu Ende, Talon war offen:** +10 für den letzten Stich, dann gewinnt der höhere Stand mit den Punkten aus 1. Gleichstand: 0 Punkte, auch bei 75 : 75.
4. **Karten zu Ende, zugedeckt:** keine 10. Der Zudecker gewinnt nach 1, wenn er den letzten Stich macht und ≥ 66 hat (E: gilt als gemeldet). Sonst verliert er nach 2.

Die Partie endet bei 7 Punkten. `rechnung`: Augen, Ansagen, letzter Stich, Stand beider Seiten, dann der Grund mit Punkten: „gemeldet“, „falsch gemeldet“, „zugedeckt, nicht geschafft“, „mehr Augen“, „gleich viel“.

## 5 Wer sieht was
| Karten | Wissen (Sicht, auch für den Computer) | Anzeige |
| --- | --- | --- |
| eigene Hand, gezogene Karte | nur der Besitzer | nur bei offenem Blatt; gezogen wird sofort, gezeigt erst dann, mit Punkt „neu“ |
| fremde Hand, Talon | niemand. Bekannt sind nur: zweite Karte eines angesagten Paars, getauschte Trumpfkarte, letzte Trumpfkarte beim Verlierer des 6. Stichs | nie |
| Trumpfkarte, Zahl der Talonkarten | alle | Tisch; nach dem Zudecken liegt sie verdeckt |
| Trumpffarbe | alle | **immer** an fester Stelle, auch bei leerem Talon |
| Tausch | alle, auch welche Karte wegging | beide Karten mit Pfeil, solange dieser Stich läuft oder der vorige ist. Am Talon allein sähe man es nicht, wenn im selben Zug zugedeckt wird |
| Ansage | alle: Farbe, 20 oder 40 | Marke am Namen des Ausspielenden, ebenso lange |
| laufender und voriger Stich | alle | alle |
| ältere Stiche | beide | erst am Ende |
| Stand beider Seiten | beide können ihn mitzählen | erst am Ende |
| Zahl der Stiche, wer zugedeckt hat | alle | Tisch |
| nach dem Ende | alles | Hände, Talon, alle Stiche |

## 6 Zustand und Sicht
Zu den gemeinsamen Feldern (`trumpf` = Trumpffarbe) kommen:
- **Zustand:** `hand: [[], []]`, `talon: []` (Ziehreihenfolge, Trumpfkarte zuletzt), `zu: -1|Platz`, `zuOhneStich: bool`, `angesagt: [n, n]`, `paare: [[Farbe], [Farbe]]`, `muss: ""|Farbe`, `marken: [n, n]` (0, 20 oder 40; laufender und voriger Stich), `tausch: ["", ""]` (weggegangene Trumpfkarte, laufender und voriger Stich; getauscht hat immer der Ausspielende), `neu: [Karte, Karte]`, `grund`.
- **Sicht:** `hand`, `neu` (nur eigene), `zahl: [n, n]`, `talon: Zahl`, `trumpfkarte` (bleibt auch nach dem Zudecken, die Seite zeigt dann die Rückseite; leer nur bei leerem Talon; beim Tausch steht im Verlauf zusätzlich `"0 nimmt hA"`, sonst wäre die Karte zwei Stiche später vergessen), `zu, zuOhneStich, angesagt, paare, muss, marken, tausch`; am Ende `haende`, `talonKarten`, `grund`.
- `phasen: {ausspiel: "allein", nachspiel: "allein"}`. `ergebnis.augen` = Stand beider Seiten samt Ansagen und 10.
- Dazu im Zustand `sieger`, `wert` (Spielpunkte). Ob es die 10 für den letzten Stich gab, folgt aus `grund` („mehr Augen“, „gleich viel“).
- Am Tisch: `mitten: ["tausche", "paar", "zudecke"]`; `stichzahl(z)` ist eine Funktion, weil nach dem Zudecken weniger als 12 Stiche fallen.
- `runde.beenden` = `zuEnde`: Vor 7 Punkten gibt es auf der Ende-Seite nur *Weiter*.
- Zwillingstest: neu verteilt werden die fremde Hand ohne die bekannten Karten und der Talon ohne die Trumpfkarte.

## 7 Seite (`SeiteSechs`)
```
   76 [‹]     Anna 3 : 2 Ben          ♥     ‹ x 48 · Punktestand 36 px, mittig x 477, y 112 · Trumpfzeichen 96 px, x 802, y 84
  212 ┌K♣┌A♣ Ben  ┌A♥┐↔┌9♥┐  ▒▒  ┌9♥┐       voriger Stich klein x 48, Schritt 64, Strich unter der Siegerkarte y 366
         ▔▔▔▐20▌    Anna      8             Sieger x 228, y 272 · Marke der linken Karte y 312 · Tausch x 400 und 556 (Pfeil 44 px, x 506), Name y 370
                                            Talon klein x 690, Trumpfkarte klein x 806 · Zahl der Talonkarten y 370
  392        ┌D♠──┐ ┏━━━━┓                  Stich in Spielfolge x 265 und 489, je 200 × 300; eigener Platz Rand 8
  700          Ben   Anna                   Name 32 px
  742         ▐20▌  1 Stich                 Marke weiß auf schwarz, darunter Zahl der Stiche, 28 px im Abstand 36
  856       ┃  Anna · halten  ┃             Streifen x 277, 400 × 130
 1008 ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓        Deckfläche x 48, 858 × 612, bis 1620
```
Deckfläche offen:
```
 Ausspiel   1020 [Tauschen][20/40][Zudecken][Melden]   4 × 198 × 104, Schritt 220, feste Stellen; was nicht erlaubt ist, fehlt
 Nachspiel  1020 leer
 beide      1144 ┌A♥┌D♣┌A♠┌10♠┌B♦┌9♦                   eine Reihe, Schritt 131, bis 1444; Tippfläche mindestens 131 × 300
            1456       ●                               Punkt „neu“ 20 px unter der gezogenen Karte
 Rückfrage  1020 [66 melden      ][      Nein     ]    je 418 × 104, x 48 und 488
```
- Abweichungen beim Bau: Der Tausch liegt 16 px höher als die übrigen kleinen Karten (y 196), der Name darunter bei y 349: So steht er frei zwischen Karten und Stich. Die Marke zeigt Farbzeichen und Zahl. Von den beiden markierten Karten wählt Antippen die angetippte.
- Weniger Karten: Schritte siehe BAUENTWURF. Die Skizze zeigt: Anna hat getauscht (die Neun liegt offen auf dem Tisch) und 20 in Kreuz angesagt, Ben hat gestochen und sagt 20 in Pik an.
- **Zudecken, Melden:** *Nein* liegt über beiden Knöpfen (x 488), die Bestätigung im Wortlaut links. *Tauschen* ohne Rückfrage (E): Es schadet nie.
- **20/40** (Aufschrift `20`, `40` oder `20/40`, je nach Paaren) ist nur eine Markierung: Tippen schaltet Paar 1 → Paar 2 → keins. Markiert sind König und Dame, andere Karten nehmen dann keinen Rahmen an. Gültig wird die Ansage mit der Karte, mit *Zudecken* oder mit *Melden* nach der Rückfrage; `paar` wird dann zuerst gebucht, beides in einem Speichervorgang.
- *Melden* ist am Ausspiel ab dem ersten eigenen Stich immer da, auch unter 66: Sonst verriete der Knopf den Stand.
- **Zugedeckt:** Trumpfkarte mit der Rückseite quer auf dem Talon (150 × 100, x 723, y 237), statt der Zahl „zu · Anna“ (mittig x 798). Bei leerem Talon bleibt die Stelle leer, das Trumpfzeichen oben bleibt.
- **Ende:** y 76 „Anna gewinnt · 2“ · 212 Rechnung, höchstens 5 Zeilen zu 44 · 470 Punktestand · 560 zum Blättern, Reihen im Schritt 190: zuerst Resthände und Talon (klein, Schritt 68, höchstens 12 Karten = 848 px), dann alle Stiche, 12 je Blatt (4 × 3, Schritt 231) · 1400 ‹ › · 1560 *Weiter*, ab 7 Punkten stattdessen *Beenden*.

## 8 Computer
- **Talon leer:** Beide kennen alle Karten. Vollständig gerechnet, Ergebnis in Spielpunkten. Mittel und Stark spielen hier fehlerlos. Am Mac höchstens 170 µs, am Tablet geschätzt höchstens 4 ms.
- **Talon offen oder zugedeckt:** Verteilungen von Gegnerhand und Talon ziehen; bekannte Karten (Abschnitt 5) liegen fest. Je eigene Karte bei offenem Talon den Rest nach Faustregel bis zum leeren Talon, dann genau; zugedeckt gleich genau. Wertung in Spielpunkten samt Regel 4.3. Am Tablet geschätzt 1–1,4 ms je Verteilung, 300 in rund 0,4 s.
- **Zudecken** wird je Karte als eigene Möglichkeit mitgerechnet, auch zusammen mit einer Ansage. Gegen denselben Spieler ohne Zudecken 55 % statt 50 % (600 Spiele).
- Paar ansagen, Neun tauschen und 66 melden immer sofort. Er verzählt sich auf keiner Stufe. Je Auftrag eine Handlung, in der Reihenfolge `tausche`, `melde`, `paar` (Trumpf zuerst), dann Zudecken oder Karte.
- Zeigt der Gegner nach dem Zudecken beim Zugeben, dass ihm Karten fehlen (nicht überboten, nicht bedient, nicht gestochen), bekommt er sie in keiner Verteilung mehr.
- **Zeit:** Die Karte erscheint 1,5 s nach Beginn seines Zugs. Tauschen, Ansagen und Zudecken davor zählen in dieselben 1,5 s (E).
- **Faustregel:** Ausspielen: Paar (Trumpf zuerst), sonst kleinste Karte ohne Trumpf. Zugeben: in Farbe übernehmen, mit Trumpf nur Zehn oder Ass; sonst die kleinste, Paare behalten.

| Stufe | Verfahren | gemessen im Selbstspiel, Partien bis 7 |
| --- | --- | --- |
| Leicht | nur Faustregel, auch am Ende | |
| Mittel | 6 Verteilungen (mit 10 schlug Stark es nur in 63–65 %) | 80 % gegen Leicht (400 Partien) |
| Stark | 300 Verteilungen | 71 % gegen Mittel (400 Partien); mehr als 100 bringt kaum noch etwas (51 % von 600 Spielen) |

Tests: `sechs.test`, `sechs_gegner.test`, `sechs_loeser.test`, `sechs_zugedeckt.test`, `sechs_turnier.test` (volles Turnier von Hand: `TURNIER=400 node --test tests/sechs_turnier.test.js`), `sechs_ui_test.py`.

Prüfung: Jede höhere Stufe gewinnt mindestens 65 % von 400 Partien, jede Gabe zweimal mit getauschten Plätzen. Löser gegen vollständige Suche: 10.200 Lagen ohne Fehler; als Test übernehmen.

## 9 Lektionen
| id | Titel | danach kannst du … | Schritte | Beweis |
| --- | --- | --- | --- | --- |
| `sechs-regeln` | Ziehen ohne Bedienen | mit Talon spielen; Bube als kleine Karte; Paare ansagen, die Trumpfneun tauschen | `zeigen`, `karte` | `rechnung` |
| `sechs-zaehlen` | Mitzählen und melden | den eigenen Stand führen und rechtzeitig 66 melden; ausrechnen, welche Karten der Gegner ohne Talon hat | `zeigen`, `waehlen` | `rechnung` |
| `sechs-ende` | Ohne Talon, Zudecken | streng bedienen, das Ende ausrechnen, „reicht sicher“ von „reicht vielleicht“ trennen; ein ganzes Spiel | `zeigen`, `karte`, `waehlen`, `ausspielen` | `offen`, `sicher` |

Was man in der Ziehphase aufhebt, ist Ermessen: nur mit dem Wort „Faustregel“. Rechenbar für die spätere Auswertung: jede Lage ohne Talon und jedes Zudecken (am Mac höchstens 7 und 86 ms).

## 10 Prüffälle
Trumpf ist Herz, wenn nichts anderes steht. „Stand“ enthält die Ansagen.

| Nr | Lage | Ergebnis |
| --- | --- | --- |
| Z1 | Karten in Blattfolge `kA kZ kK kD kB k9 pA …`, Geber 1 | Platz 0 `kA kZ kK pA pZ pK`, Platz 1 `kD kB k9 pD pB p9`, Trumpfkarte `hA`; Talon 12, zuerst wird `hZ` gezogen, zuletzt `hA`; Platz 0 spielt aus |
| Z2 | vor dem 1. Stich `paar h`, `spiele hD`, Gegner `k9` | Stand nach der Ansage 0, nach dem Stich 40 + 3 = **43** |
| Z3 | `hD` gespielt, Gegner `hA hZ kB k9 pA pK`: Talon offen / leer / zugedeckt | alle 6 / nur `hA hZ` / nur `hA hZ` |
| Z4 | Talon oben `o9 oB` | Stichgewinner zieht `o9`, der andere `oB` |
| Z5 | Trumpfneun, noch kein Stich / ein Stich und Talon 2 / zugedeckt | `tausche` nein / ja / nein |
| Z6 | streng, gespielt `kZ`: Hand `kA kD k9 hA` / `kD k9 hA` / `pA h9 hA` / `pA o9` | `kA` / `kD k9` / `h9 hA` / beide |
| Z7 | gemeldet mit 66 gegen 33 / 32 / keinen Stich trotz angesagter 40 | 1 / 2 / 3 Punkte |
| Z8 | mit 65 gemeldet, Gegner hat Stiche / keinen | Gegner 2 / 3 |
| Z9 | 46 Augen in Stichen, `paar k`, sofort `melde`, Gegner 14 | 66 → 2 Punkte |
| Z10 | A deckt zu, B ist stichlos, macht danach einen Stich (14); A meldet mit 66 / mit 60 | A 2 / B 3 |
| Z11 | A deckt zu, B meldet 68 zuerst; B hatte vorher einen Stich / keinen | B 2 / 3 |
| Z12 | letzter Stich `kZ` gegen `kK`, Stand 51 : 55 | 51 + 14 + 10 = 75 : 55 → 1 Punkt |
| Z13 | letzter Stich `kK` gegen `k9`, Stand 51 : 65 | 65 : 65 → 0 Punkte, derselbe gibt |
| Z14 | derselbe Stich, Stand 40 : 76 (nicht gemeldet) | 54 : 76 → der andere gewinnt 1 |
| Z15 | zugedeckt, der Gegner hatte vorher einen Stich, jetzt 20; letzter Stich `kZ` gegen `kK`, Zudecker 52 / 51 | 66 → 2 für ihn / 65 → 2 für den Gegner |
| Z16 | wie Z15 mit 51, der Gegner war beim Zudecken stichlos | 65 → 3 für den Gegner |
| Z17 | letzter Stich `kZ` gegen `kK`, Stand 51 : 75 / 47 : 79, niemand hat gemeldet | 75 : 75 → 0 Punkte / 71 : 79 → der mit 79 gewinnt 1 |
| Z18 | nach `paar h`: ohne Stich / mit Stich | `spiele hK`, `spiele hD`, `zudecke` / dazu `melde`; nie `tausche` oder eine andere Karte |
| Z19 | `paar h`, `zudecke` im selben Ausspiel | die 40 zählen (mit Stich), danach nur `spiele hK`, `spiele hD` und mit Stich `melde`; Gegner spielt streng |
| Z20 | `tausche`, `zudecke`, `spiele k9` in einem Ausspiel | Tischsicht nennt beide Karten des Tauschs und den Zudecker, obwohl die Neun verdeckt liegt |
| Z21 | Talon leer nach dem 6. Stich | `trumpf` bleibt in Sicht und Anzeige; der Verlierer des Stichs hat die Trumpfkarte, sein Gegner weiß es |
| Z22 | gespielt `kA`: `h9` / gespielt `k9`: `pA` / streng, gespielt `hK`, Hand `pA h9` | sticht / sticht nicht / nur `h9` |
| Z23 | Seite: im `nachspiel` | keine Knöpfe; am Ausspiel ohne eigenen Stich kein *Melden* und kein *Tauschen* |
| Z24 | Doppeltippen auf *Melden* oder *Zudecken* | trifft *Nein*, nichts gebucht |
| Z25 | A deckt zu, B meldet mit 60; A hat jetzt einen Stich / keinen | A 2 / 3 |
| Z26 | zugedeckt, der Gegner hatte vorher einen Stich; Zudecker hat 66, meldet nicht, letzter Stich `k9` gegen `kZ` | Gegner 2: Ohne letzten Stich zählt nur gemeldet |

## 11 Unbelegt und Quellen
- Q1 bis Q3 wurden über ein zusammenfassendes Lesewerkzeug gelesen, nicht im Wortlaut. Wechselzahlen und Spielstärken stammen aus Computerspielen, nicht von Menschen. Tabletzeiten sind umgerechnet (Mac × 20), nicht gemessen.
- Q1 https://www.pagat.com/marriage/66.html, deutsch https://www.pagat.com/de/marriage/66.html
- Q2 https://en.wikipedia.org/wiki/Sixty-six_(card_game)
- Q3 ältere deutsche Wikipedia: https://de-academic.com/dic.nsf/dewiki/12441
- Versuche: `.werkzeuge/entwurf/regeln-versuch/`, `.werkzeuge/entwurf/versuch/`, `.werkzeuge/entwurf/versuch-weiterreichen/`
