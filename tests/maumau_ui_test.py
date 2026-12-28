"""Mau-Mau durch Antippen, 1 bis 4 Menschen. Aufruf: .werkzeuge/venv/bin/python tests/maumau_ui_test.py"""
import hashlib
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hilfe  # noqa: E402

BLATT = [f + w for f in "kpho" for w in "AZKDB987"]
AN = {"siebenWeiter": True, "bubeAufBube": False}
AUS = {"siebenWeiter": False, "bubeAufBube": False}


def karten(haende, start, stapel=()):
    """Kartenfolge, bei der Platz 0 beginnt und diese Hände bekommt; der letzte Platz gibt."""
    haende = [h.split() for h in haende]
    weg = [k for h in haende for k in h] + [start, *stapel]
    rest = [k for k in BLATT if k not in weg]
    folge = [(h[i] if i < len(h) else rest.pop()) for i in range(5) for h in haende]
    return {"karten": "".join(folge + [start, *stapel, *rest]), "geber": len(haende) - 1, "handlungen": []}


class Basis(hilfe.Basis):
    def lege(self, karte, farbe=None):
        self.v.tippe(f"hand-{self.sicht()['hand'].index(karte)}", pause=0.01)
        if farbe:
            self.v.tippe(f"farbe-{farbe}", pause=0.01)
        self.v.tippe("ablage", pause=0.01)

    def seite(self):
        return self.v.suche("ablage").parentItem()

    def eintraege(self):
        return json.loads(self.v.js("JSON.stringify(eintraege())", self.seite()))

    def geheim(self):
        """Karten, die der Betrachter weder in der Hand noch je offen gesehen hat."""
        s = self.sicht()
        gelegt = {h.split()[2] for h in self.datei()["spiel"]["handlungen"] if "spiele" in h}
        start = json.loads(self.v.js("JSON.stringify(zustand.runde.spiel.karten.match(/../g))"))[5 * len(s["zahl"])]
        return hilfe.KARTEN - set(s["hand"]) - gelegt - {start}

    def zug(self):
        """Ein Zug des Menschen mit offenem Blatt: legen, wenn etwas passt, sonst ziehen."""
        self.pruefe_geheim()
        s = self.sicht()
        if s["phase"] == "zug" and s["erlaubt"] == ["ziehe"] or self.zufall.random() < 0.1 and s["phase"] == "zug":
            self.decke_auf("ziehen")
            self.v.warte_bis(lambda: self.sicht()["phase"] != "zug" or self.sicht()["platz"] != s["platz"], 5, "gezogen")
            self.pruefe_geheim()
            s = self.sicht()
        if s["platz"] < 0 or s["phase"] == "ende":
            return
        legen = [h.split() for h in s["erlaubt"] if h.startswith("spiele")]
        if legen:
            h = self.zufall.choice(legen)
            self.lege(h[1], h[2] if len(h) > 2 else None)
        else:
            self.v.tippe("fertig", pause=0.01)
        self.assertNotEqual(self.sicht(), s)

    def pruefe_geheim(self):
        geheim = self.geheim()
        self.assertFalse(self.bilder() & geheim)
        self.assertFalse([k for k in geheim if f'"{k}"' in self.v.js("JSON.stringify([zustand.sicht, zustand.ergebnis])")])

    def spiele_zu_ende(self, neustarts=()):
        zahl = still = 0
        stand = None
        while not self.v.suche("weiter"):
            zahl += 1
            # Zufallsspiele dauern verschieden lang (hier bis 357 Handlungen): Nur Stillstand ist ein Fehler.
            jetzt = self.v.js("zustand.runde.spiel.handlungen.length")
            still, stand = still + 1 if jetzt == stand else 0, jetzt
            self.assertLess(still, 200, "es geht nicht weiter")
            if zahl in neustarts:
                self.oeffne()
                if self.v.js("zustand.menschen.length") > 1:
                    self.assertEqual(self.sicht()["platz"], -1, "Neustart gedeckt")
                self.v.tippe("start-weiterspielen")
            s = self.sicht()
            if self.v.js("zustand.ergebnis !== null"):
                self.v.warte(0.05)
            elif self.v.suche("streifen"):
                self.assertEqual(s["hand"], [])
                self.pruefe_geheim()
                self.decke_auf()
            elif s["platz"] >= 0 and s["platz"] == s["amZug"]:
                self.zug()
            else:
                self.v.warte(0.02)
        self.v.ohne_sperre()


class Spiel(Basis):
    def spiele(self, plaetze, regeln=AN, neustarts=()):
        self.beginne("maumau", plaetze, regeln)
        self.spiele_zu_ende(neustarts)
        self.assertEqual(self.bilder(), set(), "keine Hände auf der Abrechnung")
        self.foto(f"maumau-ende-{len(plaetze)}")
        e = json.loads(self.v.js("JSON.stringify(zustand.ergebnis)"))
        self.assertEqual(self.v.text("titel"), f"{self.v.js('zustand.namen')[e['sieger'][0]]} gewinnt" if e["sieger"] else "Niemand gewinnt")
        self.assertEqual(self.v.js("zustand.meldung"), "")

    def test_zwei_menschen(self): self.spiele(["mensch"] * 2, neustarts=(3, 9))
    def test_drei_menschen(self): self.spiele(["mensch"] * 3, AUS)
    def test_vier_menschen(self): self.spiele(["mensch"] * 4)
    def test_allein(self): self.spiele(["mensch", "computer"], neustarts=(5,))
    def test_allein_gegen_drei(self): self.spiele(["mensch"] + ["computer"] * 3, AUS)
    def test_zwei_und_zwei(self): self.spiele(["mensch", "computer"] * 2, neustarts=(4,))
    def test_zwei_und_einer(self): self.spiele(["computer", "mensch", "mensch"])

    def test_weiter_und_beenden(self):
        self.beginne("maumau", ["mensch", "mensch"], AN)
        self.spiele_zu_ende()
        geber = self.v.js("zustand.runde.spiel.geber")
        self.v.tippe("weiter", doppelt=True)
        self.assertEqual(self.v.js("zustand.runde.punkte.length"), 1)
        self.assertEqual(self.v.js("zustand.runde.spiel.geber"), 1 - geber)
        self.assertEqual(self.sicht()["platz"], -1)
        self.spiele_zu_ende()
        self.v.tippe("beenden", doppelt=True)
        self.assertIsNotNone(self.v.suche("beenden-nein"), "Doppeltippen beendet nicht")
        self.foto("maumau-beenden")
        self.v.tippe("beenden-nein")
        self.v.tippe("beenden")
        self.v.tippe("beenden-ja")
        self.assertIsNotNone(self.v.suche("start-maumau"))
        self.assertEqual([len(self.datei()["punkte"]), self.datei()["spiel"]], [2, None])


class Neu(Basis):
    def plaetze(self):
        return self.v.js("plaetze", self.v.suche("beginnen").parentItem())

    def test_wahl_und_gedaechtnis(self):
        self.v.tippe("start-maumau")
        self.assertEqual(self.plaetze(), ["mensch", "mensch", "frei", "frei"])
        self.v.tippe("platz-0")
        self.v.tippe("platz-1")
        self.assertEqual(self.plaetze(), ["computer", "mensch", "frei", "frei"], "ein Mensch bleibt")
        self.v.tippe("platz-3")
        self.v.tippe("platz-3")
        self.v.tippe("schalter-bubeAufBube")
        self.tippflaechen("Neu")
        self.foto("maumau-neu")
        self.v.tippe("beginnen")
        r = self.datei()
        self.assertEqual(r["plaetze"], [{"stufe": "computer"}, {"name": "Spieler 1"}, {"stufe": "computer"}])
        self.assertEqual(r["regeln"], {"siebenWeiter": True, "bubeAufBube": True})
        self.oeffne()
        self.assertEqual(self.v.js("zustand.runde.plaetze.length"), 3)
        self.v.tippe("start-beenden")
        self.v.tippe("beenden-ja")
        self.v.tippe("start-maumau")
        self.assertEqual(self.plaetze(), ["computer", "mensch", "frei", "computer"])
        self.v.tippe("zurueck")
        self.v.tippe("start-offizier")
        self.v.tippe("platz-0")
        for stufe in ("leicht", "mittel", "stark", "mensch"):
            self.v.tippe("platz-1")
            self.assertEqual(self.plaetze(), ["mensch", stufe])


class Bedienung(Basis):
    def test_bube_und_fertig(self):
        """U24, dazu: ohne Farbe nimmt die Ablage nichts an."""
        self.beginne("maumau", ["mensch", "mensch"], AN, karten(["oA hD", ""], "kK", ["hB", "oK"]))
        self.assertEqual(self.v.text("streifen"), "Spieler 1 · halten")
        self.foto("maumau-gedeckt")
        self.decke_auf()
        self.foto("maumau-offen")
        self.assertIsNone(self.v.suche("fertig"))
        stelle = self.sicht()["hand"].index("oA")
        self.v.tippe(f"hand-{stelle}")
        self.assertEqual(self.v.js("auswahl.length", self.seite()), 0, "passt nicht, kein Rahmen")
        self.v.tippe("ziehen")
        self.assertEqual(self.sicht()["phase"], "zug", "Tippen zieht nicht")
        self.decke_auf("ziehen")
        s = self.sicht()
        self.assertEqual([s["phase"], s["neu"], s["platz"]], ["gezogen", ["hB"], 0])
        ohne = self.v.bild().copy(277, 869, 400, 104)
        bube = s["hand"].index("hB")
        self.assertIsNotNone(self.v.suche(f"punkt-{bube}"))
        self.v.tippe(f"hand-{bube}")
        self.v.tippe("ablage")
        self.assertEqual(self.v.bild().copy(277, 869, 400, 104), ohne, "Fertig sieht gleich aus")
        self.v.tippe("fertig")
        self.assertEqual(self.sicht(), s, "Fertig gilt nicht, solange eine Karte gewählt ist")
        self.v.tippe("farbe-p")
        self.tippflaechen("Bube")
        self.foto("maumau-bube")
        self.v.tippe(f"hand-{bube}")
        self.assertIsNone(self.v.suche("farbe-p"))
        self.v.tippe("fertig", doppelt=True)
        self.v.warte(0.3)
        s = self.sicht()
        self.assertEqual([s["platz"], s["amZug"], s["phase"]], [-1, 1, "zug"])

    def test_seit_deinem_zug(self):
        """U25 und die Zeichen für Aussetzen, Wunsch, Ziehen."""
        spiel = karten(["k7 kD p9", "hA", "kB h8", "h9 hK"], "k9", ["oA", "oK", "pA"])
        self.beginne("maumau", ["mensch"] * 4, AUS, spiel)
        self.decke_auf()
        self.lege("k7")
        self.decke_auf()
        self.assertEqual(self.sicht()["platz"], 2)
        e = self.eintraege()
        self.assertEqual([(x["platz"], x["karte"], x["kriegt"], x["zwei"]) for x in e], [(0, "k7", 1, 2)])
        self.lege("kB", "h")
        self.decke_auf()
        self.lege("hK")
        self.decke_auf()
        self.assertEqual([(x["platz"], x["karte"], x["wunsch"]) for x in self.eintraege()], [(2, "kB", "h"), (3, "hK", "")])
        self.decke_auf("ziehen")
        self.assertEqual(len(self.eintraege()), 2, "der eigene laufende Zug steht nicht dabei")
        self.v.tippe("fertig")
        self.v.warte_bis(lambda: self.v.suche("streifen"), 5)
        self.assertEqual([(x["platz"], x["karte"], x["kam"], x["kriegt"]) for x in self.eintraege()],
                         [(0, "k7", 0, 1), (2, "kB", 0, -1), (3, "hK", 0, -1), (0, "", 1, -1)][0:4])
        self.foto("maumau-seit")
        self.decke_auf()
        self.lege("hA")
        self.decke_auf()
        self.lege("h8")
        self.decke_auf()
        self.assertEqual(self.sicht()["platz"], 0)
        self.assertEqual([x["aus"] for x in self.eintraege()], [-1, 3])
        self.foto("maumau-aus")

    def test_acht_zu_zweit_bleibt_offen(self):
        self.beginne("maumau", ["mensch", "mensch"], AN, karten(["k8 k9 kD", "k7"], "kK"))
        self.decke_auf()
        self.lege("k8")
        self.v.warte(0.2)
        self.assertEqual(self.sicht()["platz"], 0)
        self.assertIsNotNone(self.v.suche("hand-0"))
        self.lege("k9")
        self.assertIsNone(self.v.suche("hand-0"))

    def test_computer_nach_dem_eigenen_zug(self):
        """U22: Gedeckt ist sofort, der Computer spielt erst danach und nach fester Zeit."""
        self.v.js("zustand.tempo = 0.3")
        self.beginne("maumau", ["mensch", "computer", "mensch", "computer"], AN, karten(["k9 kD", "", "", ""], "kK"))
        self.v.warte_bis(lambda: self.v.suche("streifen"), 5)
        punkt = self.v.mitte("streifen")
        self.v.druecke(punkt)
        self.v.warte(0.3)
        self.v.lasse(punkt)
        self.v.warte_bis(lambda: self.v.suche("hand-0"), 5)
        self.lege("k9")
        s = self.sicht()
        self.assertEqual([s["platz"], s["amZug"], s["verlauf"]], [-1, 1, ["0 spiele k9"]])
        self.assertIsNone(self.v.suche("hand-0"))
        self.v.warte(0.3)
        self.assertEqual(len(self.sicht()["verlauf"]), 1)
        self.assertIsNone(self.v.suche("streifen"), "leer, solange ein Computer dran ist")
        self.v.warte(0.3)
        self.assertGreater(len(self.sicht()["verlauf"]), 1)

    def test_zurueck_deckt_erst(self):
        self.v.js("zustand.tempo = 0.3")
        self.beginne("maumau", ["mensch", "mensch"], AN)
        self.v.warte_bis(lambda: self.v.suche("streifen"), 5)
        punkt = self.v.mitte("streifen")
        self.v.druecke(punkt)
        self.v.warte(0.3)
        self.v.lasse(punkt)
        self.v.warte_bis(lambda: self.v.suche("hand-0"), 5)
        self.v.tippe("zurueck")
        self.assertIsNone(self.v.suche("hand-0"))
        self.assertIsNotNone(self.v.suche("deckfeld"), "erst decken")
        self.v.warte_bis(lambda: self.v.suche("start-weiterspielen"), 5)
        self.assertEqual(self.sicht()["platz"], -1)
        self.v.tippe("start-weiterspielen")
        self.assertIsNotNone(self.v.suche("streifen"))

    def test_taste_deckt(self):
        self.beginne("maumau", ["mensch", "mensch"], AN)
        self.decke_auf()
        self.v.taste()
        self.v.warte_bis(lambda: not self.v.suche("hand-0"), 3)
        self.assertEqual(self.sicht()["platz"], -1)
        self.decke_auf()
        self.assertIsNotNone(self.v.suche("hand-0"))

    def test_frist_und_beruehren(self):
        self.beginne("maumau", ["mensch", "mensch"], AN)
        self.decke_auf()
        self.v.suche("deckfeld").setProperty("frist", 400)
        for _ in range(4):
            self.v.warte(0.25)
            self.v.tippe(600, 1550)
        self.assertIsNotNone(self.v.suche("hand-0"), "Berühren verlängert")
        self.v.warte_bis(lambda: not self.v.suche("hand-0"), 3)
        self.assertEqual(self.sicht()["platz"], -1)

    def test_grosse_hand(self):
        """U26: zwei Reihen groß, ab 17 vier Reihen klein, alles in der Deckfläche."""
        self.beginne("maumau", ["mensch", "computer"], AN)
        for zahl in (1, 4, 5, 6, 7, 12, 13, 16, 17, 24, 30, 32):
            hand = json.dumps(BLATT[:zahl])
            self.v.js(f"sicht = Object.assign({{}}, zustand.sicht, {{hand: {hand}, neu: ['{BLATT[zahl - 1]}'], platz: 0, amZug: 0, phase: 'gezogen'}})", self.seite())
            self.v.warte(0.03)
            felder = [self.v.suche(f"hand-{i}") for i in range(zahl)]
            rechtecke = [t.mapRectToScene(t.boundingRect()) for t in felder]
            self.assertEqual(rechtecke[0].width(), 100 if zahl > 16 else 200)
            for i, r in enumerate(rechtecke):
                self.assertTrue(r.left() >= 48 and r.right() <= 906 and r.top() >= 1008 and r.bottom() <= 1620, (zahl, i, r))
                rechts = [q.left() - r.left() for q in rechtecke[i + 1:] if q.top() == r.top()]
                unten = [q.top() - r.top() for q in rechtecke[i + 1:] if q.top() > r.top()]
                self.assertGreaterEqual(min([r.width(), *rechts]), 94)
                self.assertGreaterEqual(min([r.height(), *unten]), 94)
            if zahl in (16, 30):
                self.foto(f"maumau-hand-{zahl}")


class Deckseite(Basis):
    TEMPO = 0.01

    def test_gedeckt_immer_gleich(self):
        """Verschiedene Blätter mit demselben öffentlichen Stand ergeben Punkt für Punkt dieselbe gedeckte Seite, auch nach dem Aufdecken."""
        bilder = set()
        self.beginne("maumau", ["mensch"] * 3, AN)
        for lauf in range(40):
            rest = [k for k in BLATT if k not in ("k9", "kK")]
            self.zufall.shuffle(rest)
            spiel = karten(["kK", "", ""], "k9", rest[:1])
            folge = [spiel["karten"][i:i + 2] for i in range(0, 64, 2)]
            tausch = [i for i in range(32) if folge[i] not in ("k9", "kK")]
            for i, k in zip(tausch, rest):
                folge[i] = k
            spiel["karten"] = "".join(folge)
            spiel["handlungen"] = ["0 spiele kK"]
            self.v.js(f"zustand.setze(Object.assign({{}}, zustand.runde, {{spiel: {json.dumps(spiel)}}}))")
            if lauf % 2:
                self.decke_auf()
                self.assertIsNotNone(self.v.suche("hand-0"))
                self.v.suche("deckfeld").setProperty("frist", 1)
                self.v.warte_bis(lambda: self.sicht()["platz"] < 0, 3)
                self.v.suche("deckfeld").setProperty("frist", 120000)
            self.v.warte_bis(lambda: self.v.suche("streifen"), 3)
            bild = self.v.bild().convertToFormat(self.v.bild().Format.Format_RGB32)
            bilder.add(hashlib.sha256(bytes(bild.constBits())).hexdigest())
        self.assertEqual(len(bilder), 1)


if __name__ == "__main__":
    unittest.main(verbosity=2)
