# Doppelkopf (`art: "doko"`)
4 Plätze, 48 oder 40 Karten, 1 bis 4 Menschen, Etappe 6. Nur was dieses Spiel betrifft; Decken, Karten, Speicher, Schnittstelle und allgemeine Tests: siehe BAUENTWURF. **(E)** = eigene Festlegung. [T 6.4.4] = Turnier-Spielregeln des Deutschen Doppelkopf-Verbands [T], übrige Quellen in Abschnitt 11.
## 1 Fassung
Turnier-Spielregeln des Verbands, Stand 21.02.2026 [T]. Zwei Schalter für die ganze Runde:
- *Neunen* (`neunen`), voreingestellt an [T 2.2.1]. Aus: 40 Karten, „weit verbreitet“ [D2].
- *Zweite Herz-Zehn sticht* (`dulle2`), voreingestellt aus [T 5.3.3]. An: Die zweite sticht die erste, auch im letzten Stich (E), nicht im angesagten Solo [D2]. Im stillen Solo und nach einer Hochzeit ohne Partner gilt sie weiter (E, Grund in 5).
- **Bewusst weggelassen:** Schweine (ändern die Trumpfordnung mitten im Spiel, jede Runde meint etwas anderes), Armut (verdeckter Kartentausch, mehrere Wechsel zusätzlich), Schmeißen, Bockrunden, Karlchen fangen, Fuchs im letzten Stich, Herzdurchlauf, Überstechpflicht, Klopfen. Pflichtsolo [T 4.2] (E: an 24 Spiele gebunden). Abkürzen und Aufgeben [T 5.4] (E: Ein Knopf dafür verriete das stille Solo). Alle Strafregeln [T 9]: Die App nimmt nur Erlaubtes an.
- **Eigene Festlegungen (E):** Die Art des Vorbehalts wird gleich mitgewählt; am Tisch nennt man sie erst in einer zweiten Runde [T 4.1.4]. Runde endet auf Wunsch nach einem Vielfachen von 4 Spielen: Jeder hat gleich oft gegeben. Erster Geber ausgelost. Gleichstand bleibt geteilter Platz.
## 2 Karten, Rang, Augen, Bedienen
Jede Karte zweimal, beide mit demselben Text. Augen: Ass 11, Zehn 10, König 4, Dame 3, Bube 2, Neun 0; zusammen immer 240.

| `trumpf` | Trumpf von hoch nach niedrig | Trümpfe (ohne Neunen) | Fehl von hoch nach niedrig |
| --- | --- | --- | --- |
| `normal`: Normalspiel, Hochzeit | `hZ`, Damen `k p h o`, Buben `k p h o`, `oA oZ oK o9` | 26 (24) | A Z K 9; Herz nur A K 9 |
| `k p h o`: Farbsolo | wie oben, statt Karo die gewählte Farbe | 26 (24), Herz 24 (22) | A Z K 9; Herz ohne Zehn |
| `d` Damensolo / `b` Bubensolo | Damen / Buben, je `k p h o` | 8 | A Z K B 9 / A Z K D 9 |
| `a` Fleischlos | keiner | 0 | A Z K D B 9 |
- Herz-Zehn, Damen und Buben gehören im Normalspiel und Farbsolo **nie** zu ihrer Farbe. Bei `d`, `b`, `a` ist die Herz-Zehn eine gewöhnliche Zehn.
- Bedienen: Trumpf auf Trumpf, sonst Farbe auf Farbe; wer nicht kann, spielt beliebig. Kein Stichzwang [T 5.2]. Den Stich macht der höchste Trumpf, sonst die höchste Karte der ausgespielten Farbe.
- **Von zwei gleichen Karten ist die zuerst gelegte höher** [T 5.3.3]; `dulle2` dreht das nur bei der Herz-Zehn um.
- **Sortierung:** Trümpfe wie in der Tabelle, dann ♣ ♠ ♥ ♦ von hoch nach niedrig. Bis zum letzten Vorbehalt wie `normal`, danach einmal nach dem Spiel. Die Sicht liefert die Hand fertig sortiert.
## 3 Ablauf
Geben ab Geber + 1: viermal 3 [T 3.3.7]; ohne Neunen 3, 4, 3 [D3]. Der Geber wechselt nach jedem Spiel. **Es spielt immer Geber + 1 aus, auch beim Solo** [T 4.3.1, 5.1.1].

| Phase | wer | | Handlungen | danach |
| --- | --- | --- | --- | --- |
| `vorbehalt` | reihum ab Geber + 1, jeder einmal | allein | `gesund`, `hochzeit` (nur mit beiden `kD`), `solo k\|p\|h\|o\|d\|b\|a` | nach vier Antworten `spiel` |
| `spiel` | reihum; `sage …` jeder jederzeit | allein | `spiele kD`, `sage re\|kontra\|90\|60\|30\|schwarz` | nach 12 (10) Stichen `ende` |
- **Vorbehalt:** Öffentlich wird zuerst nur „gesund“ oder „Vorbehalt“. Solo geht vor Hochzeit, bei mehreren Soli gilt das des weiter vorn Sitzenden [T 4.1.5–4.1.7]. Nur der gewinnende Vorbehalt wird genannt.
- **Nie früher zu Ende**, auch wenn das Spiel entschieden ist: Das verriete Parteien und Augen. Den letzten Stich legt `schluss()`.
### Parteien
- **Normalspiel:** Wer eine `kD` hat, ist Re, die beiden anderen sind Kontra [T 2.4.4]. **Solo:** der Spieler ist Re, die drei anderen Kontra.
- **Hochzeit:** Der Hochzeiter ist Re. Sein Partner wird, wer in den ersten drei Stichen den ersten Stich macht, den nicht der Hochzeiter macht (**Klärungsstich**), egal ob Trumpf oder Fehl [T 4.4.3]. Macht der Hochzeiter alle drei, ist der dritte der Klärungsstich, und er spielt allein gegen drei.
- **Stilles Solo** (beide `kD`, „gesund“): sieht aus wie ein Normalspiel, wird gewertet wie ein Solo [T 4.4.5]. Beide `kD` in einer Hand: 23,4 % der Gaben, ohne Neunen 23,1 %.
### Ansagen und Absagen
Stände je Partei: 0 nichts, 1 *Re* oder *Kontra*, 2 *keine 90*, 3 *keine 60*, 4 *keine 30*, 5 *schwarz*. `n` = Karten in der Hand dessen, der spricht.
**Frist: `n ≥ N − Stand − v`.** `N` = 12, ohne Neunen 10 [D2, D3]. `v` = 0; bei Hochzeit Nummer des Klärungsstichs − 1, auch wenn er allein bleibt [T 6.4.2]. Für Stand 1 bis 5 also 11 / 10 / 9 / 8 / 7 Karten [T 6.2.2, 6.3.4], ohne Neunen 9 / 8 / 7 / 6 / 5; bei Klärung im 2. Stich je eine, im 3. je zwei weniger.
1. Frühestens nach dem letzten Vorbehalt, bei Hochzeit erst nach dem Klärungsstich [T 6.2.1]. Früh ansagen verschiebt keine spätere Frist [T 6.1.2]. Unwiderruflich, mit Rückfrage; gezeigt werden Name, Partei und Stand.
2. Absagen nur, wenn die eigene Partei Re oder Kontra gesagt hat [T 6.3.2]; der Partner darf weitermachen. Jeder Stand einmal je Partei [T 6.4.7], beide Parteien dürfen absagen [T 6.4.5].
3. **Überspringen** gilt als Ansage aller übersprungenen Stände, sie müssen alle noch erlaubt sein [T 6.4.3]. Also entscheidet die Frist des **nächsten** offenen Stands. `sage 60` ohne Re heißt Re, keine 90, keine 60.
4. **Erwiderung:** Hat die Gegenpartei den Stand `g`, darf man Re oder Kontra noch mit einer Karte weniger sagen, als `g` verlangt: `n ≥ Frist(g) − 1` [T 6.4.4], egal wann `g` wirklich gesagt wurde. War es nur dadurch erlaubt, sagt die eigene Partei **nichts mehr ab** (Merker `spaet`).
5. **Wer nur am eigenen Zug ansagt, versäumt keine Frist** (20.000 Zufallsspiele, 655.482 Möglichkeiten; einzelne erloschen nur, weil der Partner inzwischen spät erwidert hatte). Darum sagt der Computer nur am eigenen Zug an (E).
## 4 Wertung und Ende
**Ziel einer Partei** [T 7.1]:
- Sie hat selbst abgesagt (keine 90 / 60 / 30 / schwarz): 151 / 181 / 211 Augen / alle Stiche.
- Nur die andere hat abgesagt: 90 / 60 / 30 Augen / ein Stich.
- Niemand hat abgesagt: Re 121, Kontra 120. Ist **nur** Kontra angesagt: Re 120, Kontra 121.
- Nie erreichen beide ihr Ziel. Beide verfehlen es nur, wenn beide abgesagt haben: Dann gewinnt **niemand** [T 7.1.3].

**Wert für die Sieger** [T 7.2.2]: 1 gewonnen; je 1, wenn die **Verlierer** unter 90, unter 60, unter 30, ohne Stich blieben; 2 für Re, 2 für Kontra, egal wer es sagte; je 1 für jeden abgesagten Stand beider Parteien; je 1, wenn die Sieger gegen eine Absage der Verlierer 120 (keine 90), 90 (keine 60), 60 (keine 30), 30 (schwarz) Augen haben; jeder abgesagte Stand zählt einzeln.
**Ohne Sieger:** Jede Partei bekommt nur „unter 90 …“ über die andere und „120 gegen keine 90 …“, dazu ihre Sonderpunkte; der Unterschied zählt.
**Sonderpunkte**, nur im Normalspiel und in der Hochzeit mit Partner [T 7.2.3, 7.2.4], je 1: Kontra gewinnt (gegen die Kreuz-Damen) · **Doppelkopf:** Stich ab 40 Augen · **Fuchs:** `oA` der Gegenpartei im eigenen Stich · **Karlchen:** `kB` macht den letzten Stich. Verrechnet mit denen der anderen Partei; der Sieger kann dadurch 0 oder weniger bekommen. Gerechnet wird mit den endgültigen Parteien, auch für Stiche vor der Klärung.
**Abrechnung:** Jeder Sieger + Wert, jeder Verlierer − Wert. Solo, stilles Solo und Hochzeit ohne Partner: Alleinspieler dreifach, die drei anderen einfach. Summe immer 0.
**Ergebnis:** gemeinsame Felder, dazu `partei: [4]`, `seiten: [Augen Re, Augen Kontra]`, `still`; `sieger` ist ohne Sieger leer. `rechnung` aus Sicht der Sieger, ohne Sieger aus Sicht von Re; höchstens 9 Posten und die Summe: gewonnen · unter 90 … · Re, Kontra · Absagen · dagegen gehalten · gegen die Kreuz-Damen · Doppelkopf · Fuchs · Karlchen. Gleiche Posten zusammen („Doppelkopf × 2“), bei beiden Parteien verrechnet („Doppelkopf: Re 2, Kontra 1“, +1).
## 5 Wer sieht was
Geheim ist hier nicht nur das Blatt, sondern auch die **Partei**. Schlüsse zieht jeder selbst; die Sicht nennt sie nie.

| Was | Wissen | Anzeige |
| --- | --- | --- |
| Handkarten, Art des eigenen Vorbehalts | nur der Besitzer | nur im offenen Blatt |
| „gesund“ oder „Vorbehalt“, gewinnender Vorbehalt, Ansagen, Kartenzahl, Stiche je Platz | alle | auf dem Tisch |
| gespielte Karten | alle | laufender und voriger Stich [T 5.3.5] |
| Augen je Platz | alle (mitzählbar) | erst am Ende [T 5.3.8, 9.1.4] |
| eigene Partei | jeder seine; bei Hochzeit der Hochzeiter sofort, die anderen ab der Klärung | nur im offenen Blatt: Der Knopf heißt *Re* oder *Kontra* |
| fremde Partei | alles Erschließbare, etwa aus Fehl auf Trumpf | nur die Zeichen am Namen |
| stilles Solo | der Spieler selbst; ab seiner zweiten gelegten `kD` alle | erst am Ende |
| unterlegener Vorbehalt | Art wird nie genannt; **vor** dem Solospieler war es immer Hochzeit, sonst hätte er selbst Vorrang | „Vorbehalt“ |
| Augen je Partei, Doppelkopf, Fuchs, Karlchen | soweit erschließbar | erst am Ende |
- **Zeichen am Namen** [T 5.5.1 Nr. 1–4]: nach angesagtem Solo und nach dem Klärungsstich bei allen vier. Sonst nur, wer es selbst gezeigt hat: Hochzeit, eigene Ansage, gelegte `kD`. Kein „Kontra“ für die Übrigen, kein anderes Zeichen nach der zweiten `kD` desselben Spielers, nichts nach Abwerfen auf Trumpf.

**Wo sich die App verraten könnte:**
- **Knopf *Ansage*:** `zwischenruf(sicht)` rechnet nur mit der größten Kartenzahl und den öffentlichen Ständen: an, solange irgendwer irgendeiner Partei noch könnte. Die Namen dahinter sind immer alle Menschen, auch wer nichts mehr sagen kann. Auf dem Tisch wird nie eine Ansage gewählt, also nie eine abgelehnt; im Blatt stehen nur erlaubte. Unvermeidbar wie am Tisch: Wer drückt und nichts sagt, zeigt, dass er überlegt hat.
- ***Re* und *Kontra*, Rückfragen, „Gesund · allein“, *Hochzeit*, Wahl des Solos** nur in der Deckfläche.
- **„Gesund“** kostet jeden genau zwei Tipps, auch beim stillen Solo: Jeder zusätzliche wäre zu sehen.
- **`dulle2` im stillen Solo** gilt weiter: Ginge der Stich an die erste, wüssten es alle.
- **Nie im Spiel:** „Fuchs gefangen“, „Karlchen“, „letzte Gelegenheit“, „Kontra erwidern?“.
- **Computer:** jede Karte und jeder Vorbehalt nach 1,5 s; ob er ansagt, entscheidet er innerhalb dieser Zeit. Er bekommt nur die Sicht seines Platzes, auch er weiß nicht, wer sein Partner ist.
## 6 Zustand und Sicht
Zu den gemeinsamen Feldern (`trumpf` nach Abschnitt 2, vor dem letzten Vorbehalt `""`; beim stillen Solo `normal`, auch für den Spieler selbst) kommen:
- **Zustand:** `hand: [4 × []]`, `damen: [n, n, n, n]` (gegebene `kD`, daraus die Partei), `ruf: [4 × ""|gesund|vorbehalt]`, `wunsch: [4]`, `allein: -1|Platz` (angesagtes Solo), `hochzeit: -1|Platz`, `klaer: 0–3`, `partner: -1|Platz`, `ansage: [Re, Kontra]` (Stände 0–5), `spaet: [bool, bool]`, `ansagen: [[platz, partei, stand]]`, `ausspiel`. `gelegt`: je Platz, Stelle i = Stich i.
- **Sicht:** dieselben Felder ohne `damen`, `partner` und `regeln`; `hand` und `wunsch` nur eigene. Dazu `neunen`, `dulle2`, `zahl: [n, n, n, n]`, `partei: [4 × ""|re|kontra]` (eigene und Zeichen am Namen); am Ende `wuensche` und alle Parteien. `spaet`, `neunen`, `dulle2` stehen in **jeder** Sicht, auch in der des Tischs: `erlaubt` und `zwischenruf` rechnen nur daraus.
- `erlaubt` ist auch bei Plätzen gefüllt, die nicht dran sind, dort nur mit `sage …`. Zwei gleiche Karten ergeben eine Handlung.
- **Verlauf:** `0 vorbehalt` statt der Art; nach dem letzten Vorbehalt eine Folge (`2 solo d`, `0 hochzeit`), sonst keine. So hat er vor dem letzten Stich höchstens 59 Einträge und kommt beim Computer immer ganz an. Zu `2 sage 90` steht die Partei in `ansagen`, gleiche Reihenfolge.
- `phasen: {vorbehalt: "allein", spiel: "allein"}`, `schluss: "stich"`. Höchstens 62 Handlungen, 986 Bytes je Spiel.
- **Zwillingstest:** fremde Hände neu austeilen, `damen` neu zählen, fremde `wunsch` zu „Vorbehalt“ neu ziehen. Verwerfen, was Öffentlichem widerspricht: angesagte Partei, gelegte `kD`; vor dem Solospieler ist nur Hochzeit möglich, und Hochzeit nur mit beiden `kD`. **Danach in beiden Fassungen dieselbe Handlung ausführen und wieder vergleichen** (außer der letzten Vorbehaltsantwort): Ein Fehler mit `dulle2` im stillen Solo fällt nur so auf. Einzubauende Lecks: Augen je Partei, Partei der anderen, *Ansage* nur wenn wirklich jemand kann, unterlegener Vorbehalt, `dulle2`, erlaubte Karten des Nächsten.
## 7 Seite (`SeiteDoko`), für 1 bis 4 Menschen dieselbe
```
   76 [‹]        Damensolo · Ben              ‹ x 48 · 48 px, mittig x 541, y 84
  212 ┌A♣┌K♣┌9♣┌10♣ Dora      [ Ansage ]      voriger Stich klein x 48, Schritt 64, Strich unter der Siegerkarte y 366 · Sieger x 356, y 272 · Ansage x 566, y 235, 224 × 104
  392 ┌A♠──┐ ┌K♠──┐ ┏━━━━┓ ┌────┐             Stich in Spielfolge x 41, 265, 489, 713, je 200 × 300; eigener Platz Rand 8, außen 60 px ohne Tippfläche
  700   Dora   Anna    Ben    Carl            Name 32 px
  742   ▐Re▌  2 Stiche ▐Kontra▌ Vorbehalt · 2 St.   höchstens drei Zeilen 28 px, y 742, 778, 814: Partei, höchste Absage, Stiche
  856       ┃  Ben · halten  ┃                Streifen x 277, 400 × 130; offen Fertig / Zurück, y 869, 400 × 104
         [Anna][Ben][Carl][Dora]              nach Ansage: je 150 × 104, y 869; 4: x 153, 319, 485, 651 · 3: x 236, 402, 568 · 2: x 319, 485
 1008 ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓          Deckfläche x 48, 858 × 612, bis 1620
```
**Titel:** „Vorbehalt“, dann „Normalspiel“, „Damensolo · Ben“, „Hochzeit · Anna“, ohne Partner „Hochzeit · Anna allein“ (36 px). **Partei am Namen:** schwarz auf weiß nach Hochzeit, Klärung, Solo oder gelegter `kD`; **weiß auf schwarz erst, wenn dieser Spieler angesagt hat**. Während der Vorbehalte steht dort „gesund“ oder „Vorbehalt“; ein unterlegener bleibt, mit den Stichen in einer Zeile (ab 10 Stichen 26 px).
**Deckfläche offen** (Zeilen 104 hoch; Karten sonst wie BAUENTWURF):
```
 vorbehalt  1020 [    Gesund     ][   Vorbehalt   ]   423, x 48 und 483 · 12 Karten 6 + 6
   Art      1144 ┌10♥┌D♣┌D♥ …                         kleine Reihe, Schritt 68, sortiert nach der Wahl
            1318 [♣][♠][♥][♦]                         205, x 48, 266, 483, 701
            1434 [Damen][Buben][Fleischlos][Hochzeit] Hochzeit nur mit beiden Kreuz-Damen, sonst bleibt die Stelle leer
 spiel      1020 [Re][keine 90][keine 60][keine 30][schwarz]   162, Schritt 174, feste Stellen, nur Erlaubtes
 Rückfrage  1020 Stand 1–3: Nein x 48, 510 · „Re, keine 60“ x 570, 336   Stand 4–5: Nein x 396, 510 · Ansage x 48, 336
```
- **Vorbehalt:** Tippen markiert (Rand 10), *Fertig* im Streifen gilt. *Fertig* sieht immer gleich aus und tut ohne Wahl nichts (E): Ein blasser Knopf zeigte dem Tisch, wann jemand sich umentscheidet. Mit beiden `kD` steht auf dem Knopf „Gesund · allein“, ohne Nachfrage.
- **Ansagen:** selbst dran über die Zeile im Blatt, danach bleibt es offen. **Außer der Reihe:** (1) *Ansage* antippen: Ein offenes Blatt wird zuerst mit der ganzen Reinigung gedeckt. Dann `ruhe(true)`; an derselben Stelle steht *Zurück*, im Streifen stehen die Namen aller Menschen. (2) Namen antippen öffnet noch nichts; im Streifen steht „Anna · halten“, *Zurück* bleibt. (3) **Erst Halten ruft `rufe(platz)` und deckt auf**: Blatt mit den erlaubten Ansagen, Karten nicht wählbar, im Streifen *Zurück*. Darf er nichts sagen, fehlt die Zeile. (4) Nach der Ansage oder *Zurück*: decken, `ruhe(false)`, weiter mit dem, der dran ist. War er selbst dran, bleibt sein Blatt nach der Ansage offen.
- *Ansage* fehlt während der Vorbehalte, vor dem Klärungsstich (öffentlich) und bei nur einem Menschen. Bei ihm ist die Ansagezeile immer bedienbar; solange die Rückfrage offen ist, gilt `ruhe(true)`. Nach jeder Ruhe zählen die 1,5 s des Computers neu (E), sonst wäre seine Rechenzeit zu sehen.
- **`SeiteNeu`:** zwei Schalter. Zwei Menschen sitzen am besten auf Platz 0 und 2, beim ersten Mal so vorbelegt (E). Sie sind in rund einem Drittel der Spiele Partner.
- **Wechsel je Spiel** (simuliert, 10–90 %): 2 / 3 / 4 Menschen 19 (17–21) / 32 (30–34) / 45 (43–46), ohne Neunen 15 / 27 / 38. Gehalten wird 21- / 33- / 45-mal, weil auch vor einem Computer gedeckt wird. Warten zu zweit rund 75 s, zu viert 2,5 Minuten je Spiel; allein rund 54 s auf Computer. Eine Ansage außer der Reihe kostet einen Wechsel, zwei, wenn der Nächste das Tablet schon hat.
- **Ende:** Titel „Re gewinnt · 4“ oder „Niemand gewinnt · Re +1“, zweite Zeile die Spielart, erst hier „Stilles Solo · Anna“. y 212 zwei Spalten x 48 und 489: Re und Kontra mit Augen und Namen (drei Namen in zwei Zeilen) · y 330 Rechnung, höchstens 10 Zeilen zu 44 · y 800 vier Spalten, Schritt 217: Name, dieses Spiel, Summe · y 960 Stiche klein, 2 × 2 je Blatt, Schritt 441 und 220, Karten 104 · y 1400 ‹ › · y 1560 *Weiter*, *Beenden* (nach einem Vielfachen von 4). Keine Blätter, kein Urteil.
## 8 Computer
„Welt“ = eine mögliche Verteilung der unbekannten Karten; daraus folgt auch, wer zusammengehört. Ganz offen durchrechnen wie beim Skat scheidet aus: im 1. Stich im Median 13 Mio. Knoten je Welt, und es täte so, als kennten alle ihre Partner. Messreihen: `.werkzeuge/entwurf/doko-gegner.md`, Versuch `.werkzeuge/entwurf/doko-versuch/`.
**Ein Zug** (Rechenzeit 0,8 s, Karte 1,5 s nach Beginn des Zugs; nach Planwert rund 430 Welten):
1. Nur eine erlaubte Karte: legen. Gleichwertige (gleiche Augen; keine ungesehene oder im Stich liegende Karte dazwischen oder gleich einer von ihnen) einmal rechnen, dann nach BAUENTWURF wählen; `kD` und `kB` nie mit anderen zusammenfassen.
2. Welten **gleichverteilt** ziehen: sechs Gruppen (vier Farben, Trumpf ohne `kD`, `kD`), je Gruppe alle Aufteilungen zählen, die zu Kartenzahl und „konnte nicht bedienen“ passen (gleiche Karten einzeln gezählt, sonst lägen beide `kD` in 48 statt 31 % in einer Hand), mit diesen Gewichten ziehen. Nur im Normalspiel gilt: Wer Re gesagt und keine `kD` gelegt hat, hat mindestens eine; wer Kontra gesagt hat, keine. Bei Hochzeit liegen beide beim Hochzeiter; im Solo verrät eine Ansage nichts über `kD`. Stilles Solo bleibt möglich. Höchstens 1.000 mögliche (Mittel: 40): alle rechnen, Stark jede mit ihrem Gewicht aus Schritt 3 (E).
3. **Bisheriges Spiel einrechnen** (nur Stark): in Paketen, je 250 Welten ziehen und 50 davon nach Gewicht auswählen, bis die Zeit um ist (E; gemessen mit fester Zahl, 300 aus 1.500). Gewicht = Produkt über alle fremden Züge mit Wahl: `0,9 · e^((Note − beste Note)/20) / Summe darüber + 0,1 / Zahl der erlaubten Karten`; je Re oder Kontra (nur im Normalspiel) dazu `0,05 + 0,95 / (1 + e^((Schwelle − Handformel)/8))`.
4. Je Welt und Karte, **dieselben Welten für alle Karten**: legen, von Faustregel-Spielern zu Ende spielen lassen, die ihre Partner nicht kennen und nichts ansagen, die letzten 3 Stiche genau. Bei eigenem Zug in den letzten 4 Stichen gleich genau. Maß: Punkte des eigenen Platzes nach der Abrechnung, Solo dreifach, dazu 0,01 je Auge.
5. Beste Karte. Liegt die der Faustregel höchstens 0,1 Punkte dahinter, gilt diese. Früher aufhören, wenn die beste nach 50 Welten mehr als drei Standardfehler führt (E). Schafft er in der Zeit keine 40 Welten, spielt er die Faustregel (10 Welten sind schlechter als sie). Gibt es weniger als 40 mögliche, zählen alle.
- **Löser:** Alpha-Beta mit Tabelle. Hand = 64 Bit, 24 Sorten: untere Hälfte „mindestens eine“, obere „beide“. In den Schlüssel gehören außer Händen und Ausspieler: bisherige Augen von Re, welche Partei schon einen Stich hat, Parteien, Ansagen, Spielart, Solo und `dulle2`.
- **Faustregel-Spieler** (Stufe Leicht und alle vier Plätze in den gedachten Partien) sieht nur Öffentliches und die eigene Hand. `f[q]` = Chance, dass `q` Partner ist: 1 oder 0, wenn bekannt, sonst 1 / Zahl der noch Unbekannten; eigenes stilles Solo alle 0; Hochzeit vor der Klärung je ⅓. Nach jeder `kD`, Ansage und Klärung neu bestimmen, in jeder Welt.
- **Note** je Karte `c`, die höchste gewinnt: `(2p − 1) · (A − 0,3 · r) + Zuschläge − Kosten`. `A` = Augen im Stich mit `c`, `r` = Spieler, die noch folgen, `p` = Chance, dass der Stich an die eigene Partei geht.
  - `p` beginnt mit 1, wenn `c` führt, sonst mit `f` des Führenden. Je folgendem Spieler `q`: `p ← p · (1 − 0,74 · b · (1 − f[q])) + (1 − p) · 0,9 · b · f[q]`.
  - `b` = Chance, dass er übersticht. `H = 1 − (2/3)^` ungesehene höhere Karten; `L = (2/3)^` ungesehene Karten der ausgespielten Farbe, 1, wenn er sie schon einmal nicht bedient hat; `U = 1 − (2/3)^` ungesehene Trümpfe, 0, wenn er Trumpf nicht bedient hat. Führt ein Trumpf: `b = H` bei Trumpfausspiel, sonst `L · H`; hat er keinen Trumpf mehr: 0. Führt Fehl: `b = L · U + (1 − L) · H`.
  - **Zuschläge:** eigener Fuchs `9,5 · p − 18 · (1 − p)`; Fuchs von `q` im Stich `18 · (p · (1 − f[q]) − (1 − p) · f[q])`; bei `A + 7r ≥ 40` `19 · (2p − 1)`; letzte Karte einer Fehlfarbe, solange man Trumpf hat, 2,7; Trumpf ausspielen 1,5 (Re) oder 4,4 (Kontra; vor der Klärung alle außer dem Hochzeiter); erste `kD`, solange man sich nicht gezeigt hat und keine Hochzeit läuft, 15,8 beim Ausspielen, sonst 7,9. Fuchs, 40 Augen und `kD` entfallen im Solo.
  - **Kosten**, außer im letzten Stich: Trumpf `1,5 + 30 · Anteil der ungesehenen Trümpfe, die er schlägt oder denen er gleicht` (keine mehr: 1); `kB` in den letzten 4 Stichen 7,7 dazu, nicht im Solo.
  - Solo: eigene Gewichte je Klasse und Rolle in `solopar.h`, die vollständige Note in `spieler.h`; beim Bauen übernehmen.
- **Vorbehalt** (alle Stufen gleich, nur mit dem eigenen Blatt, am Tablet geschätzt 0,1 s): „Gesund“ mit 200 Welten bis zum Ende spielen lassen, mit beiden `kD` auch Hochzeit; das Bessere zählt. Jedes der sieben Soli mit 33 Welten, die besten zwei mit 200. Solo nur, wenn es dreifach gerechnet mehr als **0,3 Punkte** besser ist. Ergebnis: Solo je Platz in 2,0 % der Spiele (ohne Neunen 5,6 %), +3,1 statt +0,7 Punkte; mit beiden `kD` fast immer Hochzeit.
- **Ansagen** (alle Stufen gleich): nur Re und Kontra, **keine Absagen** (ihr Nutzen ließ sich nicht nachweisen). Vor der ersten eigenen Karte nach der Handformel: erwartete Augen der eigenen Partei = Grund + alle zutreffenden Spalten; `hZ`, Damen und `oA` zählen auch als Trumpf (Blatt 2 aus Abschnitt 10 als Kontra, ohne Ausspiel: 110,3). **Re ab 135, Kontra ab 122**, auch als Erwiderung; nur mit Faustregel-Spielern gemessen.

| | Grund | je Trumpf | je `hZ` | je `kD` `pD` | je `hD` `oD` | je `oA` | je Fehlfarbe mit Ass | je Doppelass | je leere Fehlfarbe | spielt aus |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Re (ohne Neunen) | 66,0 (64,6) | 5,9 (6,1) | 16,9 (18,3) | 3,6 (4,7) | 1,3 (1,8) | 2,1 (1,8) | 5,3 (4,5) | 4,6 (3,5) | 8,9 (9,8) | 5,1 (4,2) |
| Kontra (ohne Neunen) | 46,7 (44,2) | 5,6 (5,6) | 16,0 (17,0) | 3,5 (4,4) | 1,3 (1,6) | 1,9 (1,6) | 4,9 (4,3) | 4,8 (3,1) | 10,0 (11,3) | 5,2 (4,3) |
- Alleinspieler (auch still) und Hochzeiter sagen stattdessen Re, wenn ihr Gewinnanteil aus dem Vorbehalt mindestens 70 % war: vor der ersten Karte, bei Hochzeit am ersten eigenen Zug nach der Klärung. Der Prozess merkt sich den Anteil, nach einem Neustart rechnet er neu. Die anderen sagen in Solo und Hochzeit nichts an (E); von einem stillen Solo wissen sie nichts, für sie gilt die Formel. Eine Antwort ist eine Handlung: Nach `sage re` folgt ein neuer Auftrag für die Karte, beides in denselben 1,5 s.

| Stufe | Karten | Punkte je Spiel gegen Leicht | gibt dem sicheren Partner Zehn oder Ass | schenkt sie dem Gegner | übernimmt den Partner unnötig | verliert den Fuchs | erste `kD` bis Stich 3 / 6 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Leicht | Faustregel | – | 94 % | 12 % | 7 % | 24 % | 1 / 7 % |
| Mittel | 40 Welten, ohne Schritt 3 | +0,63 ± 0,04 | 86 % | 7 % | 8 % | 30 % | 34 / 54 % |
| Stark | 0,8 s, Ziel mindestens 300 Welten | +0,95 ± 0,03 | 93 % | 7,5 % | 7 % | 31 % | 29 / 51 % |
- Stark gegen Mittel +0,34 ± 0,03. Nur Computer gegen Computer, Normalspiel ohne Ansagen. Stark gewinnt gegen Leicht 61 % der Spiele: Das meiste entscheiden die Karten.
- **Tests:** Löser (101.500 Lagen), Endspiel in Punkten (99.000) und Ziehen der Welten (3.000) gegen vollständige Aufzählung, auch mit winziger Tabelle, waren fehlerfrei: übernehmen. Zwilling mit gleicher Saat: Karte, Mittelwerte und Ansage gleich. Abrechnung in C gleich JavaScript. Turnier mit fester Weltenzahl, 1.000 Gaben, Parteien getauscht: höhere Stufe mindestens +0,2 Punkte und mehr als vier Standardfehler vorn. Verhalten höchstens 5 Prozentpunkte schlechter als in der Tabelle (E). Vorhergesagter Gewinnanteil bei je 1.000 Soli und Hochzeiten: je Zehnerstufe höchstens 10 Punkte zu hoch.
- **Fallen:** Die Zugabe je Auge um 120 versetzt rechnen, sonst bekommt jede Welt als Re 1,2 Punkte geschenkt, im Solo 3,6, und der Computer sagt viel zu viele Soli an. Karten im Auftrag immer als Text, nie als Nummer: Es gibt jede zweimal.
**Beim Bauen abgewichen** (`backend/gegner/doko.c`, `doko_*.h`):
- Löser nur in Punkten; den reinen Augen-Löser braucht niemand. Der Vorbehalts-Anteil wird nicht gemerkt, sondern jedes Mal gleich aus dem Blatt gerechnet.
- Nur für Tests: Feld `welten` (feste Zahl statt Uhr) und `probe` (nur mit `-DDOKO_PRUEFEN`).
- Prüffälle: T1, T4, T7 in `tests/doko.test.js`, T2, T3, T5, T6, T8 über die Seite in `tests/doko_ui_test.py`.
- `rechnung` hat höchstens 9 Zeilen ohne Summe; die Summe schreibt die Abrechnungsseite.- Turnier mit Ansagen, 1.000 Gaben (`TURNIER=1000 node --test tests/doko_turnier.test.js`): Mittel gegen Leicht +1,01 ± 0,07, Stark (150 Welten) gegen Leicht +1,62 ± 0,06, Stark (300) gegen Mittel +0,75 ± 0,06. Mit Ansagen kommt die erste `kD` später (Mittel 24 / 47 %, Stark 19 / 44 %), ohne sie wie in der Tabelle (35 / 56 %, 33 / 51 %).
## 9 Lektionen
| id | Titel | danach kannst du … | Schritte | Beweis |
| --- | --- | --- | --- | --- |
| `doko-karten` | Alles doppelt, 26 Trümpfe | die Trümpfe ordnen, richtig bedienen; sagen, wem ein Stich mit zwei gleichen Karten gehört | `zeigen`, `karte`, `waehlen` | `rechnung` |
| `doko-parteien` | Re oder Kontra | deine Partei nennen; Hochzeit und Solo erklären; lesen, was gezeigt ist und was daraus **nicht** folgt | `zeigen`, `waehlen` | `rechnung` |
| `doko-ansagen` | Ansagen | Fristen ablesen, erwidern, ausrechnen, was eine Ansage kostet und bringt | `zeigen`, `waehlen`, `schaetzen` | `rechnung` |
| `doko-wertung` | Was ein Spiel zählt | die Rechnung samt Fuchs, Karlchen und Doppelkopf aufstellen; eine ganze Partie | `zeigen`, `waehlen`, `ausspielen` | `rechnung` |
- Vorrat: die Prüffälle K, W, F, P. Dazu nachgerechnet, immer mit „bei zufälliger Verteilung“: Hast du 1 / 2 / 3 / 4 Karten in Kreuz oder Pik, haben alle drei anderen die Farbe in 87,6 / 79,4 / 66,8 / 48,4 % (ohne Neunen 1 / 2 / 3: 67,9 / 49,3 / 24,6 %); mit 1 / 2 / 3 in Herz in 66,8 / 48,4 / 24,2 % (ohne Neunen nur mit 1: 24,6 %). Hast du keine `kD`, liegen in 31,4 % beide in **einer** fremden Hand. Für einen Kontra-Spieler folgt aus „Anna ist Re“ also nicht, dass es einen zweiten Re-Spieler gibt.
- Ansagen, Solo oder gesund, Ausspiel, Schmieren, wann man die `kD` zeigt: nur `schaetzen` oder „Faustregel“. Bei solchen Zahlen steht „Computer gegen Computer“; der Beweis `rechnung` gilt für sie nicht.
- Aufgaben erst in Etappe 7: Wertung, Frist und `stich`. Beispiel dazu: beide `hZ` gefallen, im Stich `oK oA` von Platz 2 und 3, Hand `kD pD kB hA`, ungesehen `kD hD oB oB oZ kA kK pK h9 k9`, Platz 1 hat 4 Karten. Nur `kD` sticht sicher (4.200 von 4.200; `pD` 2.520, `kB` 1.400). Hat Platz 1 schon einmal Trumpf nicht bedient (`nicht`), sind alle drei sicher.
## 10 Prüffälle
Mit Neunen und ohne `dulle2`, wenn nichts dabeisteht. Alle Lagen kommen in wirklichen Spielen vor. **W:** Augen Re : Kontra; Punkte je Re-Spieler / je Kontra-Spieler; ohne Sonderpunkte, wenn nichts dabeisteht.

| Nr | Lage | Rechnung | Punkte |
| --- | --- | --- | --- |
| W1 / W2 | nichts angesagt, 121 : 119 / 120 : 120 | 1 / 1 + 1 gegen die Damen | **+1 −1 / −2 +2** |
| W3 | nur Kontra, 120 : 120 / 119 : 121 | Re gewinnt: 1+2 / Kontra: 1+2+1 | **+3 −3 / −4 +4** |
| W4 | Re und Kontra, 120 : 120 | Kontra: 1+2+2+1 | **−6 +6** |
| W5 | Re, 151 : 89 / 150 : 90 | 1+1+2 / 1+2 | **+4 −4 / +3 −3** |
| W6 | Re keine 90, 151 : 89 / 150 : 90 | 1+1+2+1 / Kontra: 1+2+1+1 | **+5 −5 / −5 +5** |
| W7 | Re keine 90, 120 : 120 | 1+2+1+1 gegen die Damen + 1 (120 gegen keine 90) | **−6 +6** |
| W8 | Re keine 60, 170 : 70 | 1+2+2+1; dass Kontra selbst unter 90 blieb, zählt nicht [D2] | **−6 +6** |
| W9 | Re keine 60, Kontra, 150 : 90 | 1+4+2+1 + 1 (90 gegen keine 60) [D6] | **−9 +9** |
| W10 | Kontra keine 60, 57 : 183 | 1+2+2+1 + 2 (unter 90, 60) [D6] | **−8 +8** |
| W11 | Re schwarz, alle Stiche / Kontra macht einen Stich aus vier Neunen, 240 : 0 | 1+4+2+4 / Kontra: 1+2+4+1 | **+11 −11 / −8 +8** |
| W12 | beide keine 90, 130 : 110 / 120 : 120 | kein Sieger: 1 (120 gegen keine 90) / 1−1 | **+1 −1 / 0 0** |
| W13 | Re keine 60, Kontra keine 90, 160 : 80 | kein Sieger: 1 (unter 90) + 1 (120 gegen keine 90) | **+2 −2** |
| W14 | Re keine 90, Kontra keine 60, 151 : 89 | 1+1+4+3 + 2 (120 und 90 erreicht) | **+11 −11** |
| W15 | nichts angesagt, 130 : 110, Kontra fängt zwei Füchse und macht Karlchen | 1 − 3; Re gewinnt trotzdem | **−2 +2** |
| W16 / W17 | Solo ohne Ansage, 153 : 87 / Re keine 90, 87 : 153 | 1+1 / Kontra: 1+1+2+1+1 [D6] | **+6 −2 / −18 +6** |
| W18 | stilles Solo, 120 : 120, Fuchs verloren | Kontra: 1; keine Sonderpunkte, nichts „gegen die Damen“ | **−3 +1** |
| W19 | Stich `pA pA pZ pK` / `pZ pZ kZ hZ` / `oZ oA oA hZ` | 36 / 40 / 42 Augen: Doppelkopf ab 40 | – |
| W20 | nichts angesagt, 240 : 0, alle Stiche / Kontra ein Stich aus vier Neunen | 1+4 / 1+3 | **+5 −5 / +4 −4** |
| W21 | Re, Kontra keine 90, 90 : 150 / 89 : 151 | Re: 1+4+1 / Kontra: 1+1+4+1+1 | **+6 −6 / −8 +8** |
| W22 | nichts angesagt, 129 : 111, Doppelkopf Re 2, Kontra 1, Fuchs je 1 | 1+1+0, vier Zeilen mit Summe | **+2 −2** |

**K** Karten (Ergebnis bei Stichen = Platz im Stich) · **F** Fristen (Karten in der Hand des Sprechenden) · **P** Parteien und Vorbehalte · **T** Tisch, durch `tisch.js` und die Seite. **Blätter für P**, Geber 3, Platz 0 spielt aus: 0 `hZ kD kD oZ o9 kA kZ k9 pA p9 hA hK` · 1 `pD hD oD kB oA o9 kA kK pA pZ hK h9` · 2 `hZ pD pB hB oB oK oZ kZ k9 pK p9 hA` · 3 `hD oD kB pB hB oB oA oK kK pZ pK h9`

| Nr | Lage | Ergebnis |
| --- | --- | --- |
| K1 / K2 | `hZ kD oA hZ` ohne · mit `dulle2` / `kZ kA k9 kA` · `pD o9 pD kB` | 1 · 4 / 2 · 1 |
| K3 | gespielt `hA`, Hand `hZ hK pA` · gespielt `k9`, Hand `kD kB pA` | nur `hK` · alles erlaubt |
| K4 | gespielt `o9`, Hand `hZ kB kA`: Normalspiel / Kreuz-Solo | `hZ kB` / alles erlaubt |
| K5 | Damensolo: gespielt `hA`, Hand `hZ hB kD` · Stich `hK hZ h9 hZ` mit `dulle2` | `hZ hB` · 2 |
| K6 | Bubensolo `kK kD kB kA` · Fleischlos `kB kD pA kK` · Herz-Solo `oA hA hZ kD` | 3 · 4 · 3 |
| K7 | `dulle2`, `o9 hZ oK hZ` im stillen Solo / im angesagten Karo-Solo | 4 / 2 |
| K8 | Blatt 48 / 40 Karten; Hand mit beiden `kD` | je Karte zweimal, 240 Augen, Trümpfe wie Abschnitt 2; `spiele kD` steht einmal in `erlaubt`, danach ist noch eine da |
| K9 / K10 | Karten `kA kA kZ kZ kK kK kD kD kB kB k9 k9 pA pA …`, Geber 3 / ohne Neunen | Platz 0 `kA kA kZ pA pA pZ hA hA hZ oA oA oZ`, Platz 3 `kB k9 k9 pB p9 p9 hB h9 h9 oB o9 o9` / Platz 0 `kA kA kZ pZ pZ pK pK hB hB oA` |
| F1 | nichts gesagt, 11 / 10 Karten | jeder Stand / nichts |
| F2 | Re gesagt, Re-Spieler mit 10 / 9 | keine 90 bis schwarz / nichts (keine 60 holt keine 90 nicht nach) |
| F3 | Re gesagt, Kontra-Spieler mit 11 / 10 / 9 | jeder Stand / nur Kontra, `spaet` / nichts |
| F4 | Re bis keine 90 / 60 / 30 / schwarz, gesagt mit 12 Karten; letzte Erwiderung mit | 9 / 8 / 7 / 6, mit einer weniger nichts |
| F5 | Kontra mit 10 erwidert; Partner will mit 10 oder 11 Karten keine 90 | nein; Re darf mit 10 weiter absagen |
| F6 | Hochzeit, 1. Stich an den Hochzeiter, noch keine Klärung | niemand darf ansagen, auch er nicht; *Ansage* fehlt |
| F7 / F8 | Klärung im 1. / 2. / 3. Stich: Re mit 11 / 10 / 9 · nach keine 30: schwarz mit 7 / 6 / 5 | ja; mit einer Karte weniger nein |
| F9 | ohne Neunen: Re mit 9 / 8; schwarz mit 5 / 4; Kontra auf „schwarz“ mit 4 / 3 | ja / nein |
| P1 | 0 Hochzeit, 2 Damensolo, sonst gesund | Platz 2 allein, Platz 0 spielt aus; von Platz 0 bleibt „Vorbehalt“, keine fremde Sicht nennt Hochzeit; Zeichen Kontra, Kontra, Re, Kontra |
| P2 | 1 Fleischlos, 2 Damensolo | Platz 1 spielt Fleischlos |
| P3 | alle gesund; Stiche `kD oA oK oD`, `kD o9 oZ oK` | stilles Solo; Platz 0 sieht sich als Re, Platz 1 als Kontra; am Tisch erst kein Zeichen, dann nur Re bei Platz 0 |
| P4 | 0 Hochzeit; Stiche `hZ oA oB oK`, `o9 pD hB hB` | 1 ist Partner, `v` = 1; der Fuchs zählt nicht |
| P5 | ebenso, 2. Stich `o9 o9 hZ oB` | 2 ist Partner; der Fuchs zählt 1 für Re |
| P6 | ebenso; `hZ oA oB oK`, `kD o9 oK oB`, `kD kB hB hB` | allein gegen drei, dreifach, keine Sonderpunkte, Re noch mit 9 Karten |
| P7 | ebenso, 1. Stich `kZ kA k9 kK` | 1 ist Partner durch einen Fehlstich, `v` = 0, Kontra noch mit 11 Karten |
| P8 | `1 gesund` vor Platz 0 · `1 hochzeit` · `0 sage re` vor dem letzten Vorbehalt (danach erlaubt, wenn alle gesund sagen) · `1 spiele pD`, wenn 0 dran ist | alles null |
| P9 | jede Sicht, auch −1, in jeder Phase | enthält `spaet`, `neunen`, `dulle2`; `zwischenruf` aus `sicht(z, −1)` ist wahr, sobald irgendein Platz ansagen darf |
| T1 | Menschen 0 und 2, Computer 1 rechnet, *Ansage*, dann *Zurück* | `auftrag()` null, späte Antwort verfällt, dann neuer Auftrag; nie ein Blatt offen |
| T2 | Namen antippen, *Zurück*, *Ansage*, anderen Namen antippen | nichts öffnet sich; erst Halten öffnet den zuletzt gewählten |
| T3 | Blatt von 2 offen, *Ansage* | gedeckt, bevor die Namen erscheinen |
| T4 | `rufe(p)` für jeden Menschen | öffentliche Sicht unverändert, ob er etwas sagen darf oder nicht; `spiele …` null, außer er ist dran |
| T5 | Schließen nach *Ansage*, nach dem Namen, bei offenem Blatt · Doppeltippen auf jeden der fünf Stände | Neustart gedeckt, nichts gebucht · trifft *Nein*, nichts gebucht |
| T6 | ein Mensch, Rückfrage offen, Computer dran | keine Karte erscheint; nach *Nein* 1,5 s neu |
| T7 | 11 (ohne Neunen 9) Stiche liegen | `wartetAuf()` −1, `auftrag()` null; `schluss()` legt vier Karten, Ergebnis wie von Hand |
| T8 | je 4 Spiele mit 1, 2, 3 und 4 Menschen, mit Hochzeit, Solo, Ansage außer der Reihe, später Erwiderung | bei mehreren Menschen nach jeder Karte gedeckt und nach jedem Neustart; *Beenden* erst nach dem 4. Spiel |

**Dauerprüfung:** 240 Augen aus Händen, Stich und Stichen nach jeder Handlung; Punktsumme 0; alle vier Punktzahlen gerade oder alle ungerade [T 7.3.3]; nie erreichen beide Parteien ihr Ziel; Rechnung höchstens 10 Zeilen, ihre Summe ist der Wert; was außer der Reihe erlaubt war, ist am eigenen Zug noch erlaubt, schon gesagt oder durch `spaet` erloschen; beide Zwillingstests.
## 11 Unbelegt und Quellen
- Nur am Tablet zu klären: Tempo des Rechners (Planwert Mac × 20), Lesbarkeit der 28-px-Zeilen, ob 45 Wechsel zu viert flüssig genug sind und ob man *Ansage* nutzt oder bis zum eigenen Zug wartet. Spielstärke gegen Menschen: nicht gemessen. Ganze Spiele mit und ohne Soli des Computers (1.000 Gaben): −0,11 ± 0,12 Punkte, zu ungenau für eine Aussage. Mit `dulle2` sind nur Löser und Endspiel geprüft; Gewichte und Handformel stammen aus Spielen ohne diese Regel.
- Bei W8 rechnet [D4] nach verfehlter Absage anders; [D2] und [D6] stützen die Fassung hier. Wie verbreitet Hausregeln sind, sagen nur Einschätzungen in D2 und D3.
- Quellen: T https://doko-verband.de/shared-files/11534/ (im Wortlaut gelesen) · D2 https://de.wikipedia.org/wiki/Doppelkopf · D3 https://de.wikibooks.org/wiki/Kartenspiele:_Doppelkopf · D4 https://www.pagat.com/schafkopf/doko.html · D6 https://en.wikipedia.org/wiki/Doppelkopf · Versuche: `.werkzeuge/entwurf/`, dort `doko-regeln-versuch/`, `doko-tisch-versuch/`, `doko-versuch/`, `doko-pruefung-tisch/`
