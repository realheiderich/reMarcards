"""Sechsundsechzig durch Antippen, zu zweit und allein. Aufruf: .werkzeuge/venv/bin/python tests/sechs_ui_test.py"""
import hashlib
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hilfe  # noqa: E402

BLATT = [f + w for f in "kpho" for w in "AZKDB9"]
ZWEI = ["mensch", "mensch"]


def karten(eins, zwei, trumpfkarte="hA", talon=""):
    """Platz 0 spielt aus (der andere gibt). talon: die obersten Karten in Ziehreihenfolge, der Rest wird aufgefüllt."""
    eins, zwei, talon = eins.split(), zwei.split(), talon.split()
    rest = [k for k in BLATT if k not in eins + zwei + talon + [trumpfkarte]]
    eins += [rest.pop() for _ in range(6 - len(eins))]
    zwei += [rest.pop() for _ in range(6 - len(zwei))]
    folge = eins[:3] + zwei[:3] + eins[3:] + zwei[3:] + [trumpfkarte] + talon + rest
    return {"karten": "".join(folge), "geber": 1, "handlungen": []}


class Basis(hilfe.Basis):
    def seite(self):
        return self.v.suche("trumpfzeichen").parentItem()

    def wert(self, name):
        return self.v.js(name, self.seite())

    def lege(self, karte):
        self.v.tippe(f"hand-{self.sicht()['hand'].index(karte)}", pause=0.01)
        self.v.tippe(f"stich-{len(self.sicht()['stich'])}", pause=0.01)

    def bestaetige(self, knopf):
        self.v.tippe(knopf, pause=0.01)
        self.v.tippe("ja", pause=0.01)

    def markiere(self, farbe):
        for _ in range(3):
            if self.wert("paar") == farbe:
                return
            self.v.tippe("paar", pause=0.01)
        self.fail("Paar lässt sich nicht markieren")

    def handlungen(self):
        return self.datei()["spiel"]["handlungen"]

    def pruefe_geheim(self):
        """Kein Bild zeigt eine Karte, die der Betrachter nicht gerade sehen darf, und die Sicht nennt keine fremde Hand."""
        s = self.sicht()
        neun = [s["trumpf"] + "9"] if any(s["tausch"]) else []
        darf = set(s["hand"] + s["stich"] + s["letzter"] + [k for k in s["tausch"] if k] + neun + [s["trumpfkarte"], "x"])
        self.assertLessEqual(self.bilder(), darf, s)
        self.assertNotIn("haende", s)
        self.assertNotIn("talonKarten", s)
        if s["platz"] < 0:
            self.assertEqual([s["hand"], s["neu"]], [[], ""])

    def zug(self):
        """Ein Zug des Menschen mit offenem Blatt, mit allem, was gerade geht."""
        self.pruefe_geheim()
        s = self.sicht()
        erlaubt = s["erlaubt"]
        karten_ = [h[7:] for h in erlaubt if h.startswith("spiele ")]
        paare = [h[5] for h in erlaubt if h.startswith("paar ")]
        wurf = self.zufall.random()
        if "tausche" in erlaubt:
            self.gezaehlt["tausche"] += 1
            self.v.tippe("tauschen", pause=0.01)
        elif paare:
            self.gezaehlt["paar"] += 1
            farbe = self.zufall.choice(paare)
            self.markiere(farbe)
            if "melde" in erlaubt and wurf < 0.2:
                self.bestaetige("melden")
            elif wurf < 0.4:
                self.bestaetige("zudecken")
            else:
                self.lege(farbe + self.zufall.choice("KD"))
        elif "melde" in erlaubt and wurf < 0.12:
            self.gezaehlt["melde"] += 1
            self.bestaetige("melden")
        elif "zudecke" in erlaubt and wurf > 0.9:
            self.gezaehlt["zudecke"] += 1
            self.bestaetige("zudecken")
        else:
            self.lege(self.zufall.choice(karten_))
        self.assertNotEqual(self.sicht(), s)

    def spiele_zu_ende(self, neustarts=()):
        """Spielt die Partie bis 7 und bestätigt jede Abrechnung."""
        self.gezaehlt = dict.fromkeys(["tausche", "paar", "melde", "zudecke", "spiele", "neu"], 0)
        zahl = 0
        while True:
            zahl += 1
            self.assertLess(zahl, 1500)
            if zahl in neustarts:
                self.gezaehlt["neu"] += 1
                vorher = self.datei()
                self.oeffne()
                if len(self.menschen) > 1 and self.datei()["spiel"]:
                    self.assertEqual(self.sicht()["platz"], -1, "Neustart gedeckt")
                self.assertEqual(self.datei()["punkte"], vorher["punkte"])
                self.v.tippe("start-weiterspielen")
            if self.v.suche("weiter"):
                self.v.ohne_sperre()
                self.pruefe_abrechnung()
                if self.v.js("zustand.zuEnde()"):
                    break
                self.v.tippe("weiter")
                continue
            s = self.sicht()
            if self.v.js("zustand.ergebnis !== null"):
                self.v.warte(0.05)
            elif self.v.suche("streifen"):
                self.pruefe_geheim()
                self.decke_auf()
            elif s["platz"] >= 0 and s["platz"] == s["amZug"] and s["erlaubt"] and self.v.suche("hand-0"):
                self.zug()
            else:
                self.v.warte(0.02)
        self.assertEqual(self.v.js("zustand.meldung"), "")

    def pruefe_abrechnung(self):
        e = json.loads(self.v.js("JSON.stringify(zustand.ergebnis)"))
        titel = f"{self.v.js('zustand.namen')[e['sieger'][0]]} gewinnt · {max(e['punkte'])}" if e["sieger"] else "Unentschieden"
        self.assertEqual(self.v.text("titel"), titel)
        self.assertIsNotNone(self.v.suche("rechnung-0"))
        summen = self.v.js("zustand.summen()")
        self.assertEqual(self.v.js("rechts", self.v.suche("punktestand")), " : ".join(str(int(x)) for x in summen))


class Spiel(Basis):
    def partie(self, plaetze, neustarts):
        self.menschen = [p for p in plaetze if p == "mensch"]
        self.beginne("sechs", plaetze)
        self.spiele_zu_ende(neustarts)
        summen = self.v.js("zustand.summen()")
        self.assertGreaterEqual(max(summen), 7)
        self.assertIsNotNone(self.v.suche("rundensieger"))
        self.assertIsNone(self.v.suche("beenden"))
        self.foto(f"sechs-ende-partie-{len(self.menschen)}")
        self.v.tippe("weiter")
        self.assertIsNotNone(self.v.suche("start-sechs"))
        self.assertIsNone(self.datei()["spiel"])

    def test_zu_zweit(self): self.partie(ZWEI, (4, 11, 30, 31))
    def test_allein(self): self.partie(["mensch", "stark"], (3, 9, 20))
    def test_allein_als_zweiter(self): self.partie(["leicht", "mensch"], (2, 7))
    def test_allein_mittel(self): self.partie(["mensch", "mittel"], (5,))


class Bedienung(Basis):
    def vorbereitet(self, spiel, plaetze=ZWEI):
        self.menschen = [p for p in plaetze if p == "mensch"]
        self.beginne("sechs", plaetze, spiel=spiel)

    def lage(self):
        spiel = karten("kA h9 hK hD pA o9", "k9 kB p9 pB oB oD", talon="kK pK")
        spiel["handlungen"] = ["0 spiele kA", "1 spiele k9"]
        return spiel

    def test_tauschen_ansagen_zudecken(self):
        self.vorbereitet(self.lage())
        self.assertIsNone(self.v.suche("tauschen"), "gedeckt ohne Knöpfe")
        self.foto("sechs-gedeckt")
        self.decke_auf()
        for name in ("tauschen", "paar", "zudecken", "melden"):
            self.assertIsNotNone(self.v.suche(name), name)
        self.assertEqual(self.v.text("paar"), "40")
        neu = self.sicht()["hand"].index("kK")
        self.assertIsNotNone(self.v.suche(f"punkt-{neu}"))
        self.tippflaechen("Ausspiel")
        self.foto("sechs-offen")
        self.v.tippe("tauschen")
        self.assertEqual(self.handlungen()[2:], ["0 tausche"])
        self.assertEqual([self.sicht()["platz"], self.v.text("tausch-name")], [0, "Spieler 1"])
        self.assertIsNotNone(self.v.suche("tausch-genommen"))
        self.assertIsNone(self.v.suche("tauschen"))
        self.pruefe_geheim()
        rand = lambda name: (lambda t: t.mapRectToScene(t.boundingRect()))(self.v.suche(name))
        for name in ("Wwgjpqwwwy", "Spieler 1"):
            self.v.suche("tausch-name").setProperty("text", name)
            self.v.warte(0.02)
            for karte in ("tausch-genommen", "tausch-neun"):
                self.assertGreaterEqual(rand("tausch-name").top(), rand(karte).bottom(), "Name frei unter dem Tausch")
            self.assertLessEqual(rand("tausch-name").bottom(), rand("stich-0").top(), "Name frei über dem Stich")
            self.assertFalse(self.v.js("truncated", self.v.suche("tausch-name")), name)
            self.foto("sechs-tausch-" + name.split()[0])

        self.v.tippe("paar")
        self.assertEqual(self.wert("paar"), "h")
        hand = self.sicht()["hand"]
        self.assertEqual(self.wert("feldAuswahl()"), sorted([hand.index("hK"), hand.index("hD")]))
        self.v.tippe(f"hand-{hand.index('pA')}")
        self.assertEqual(self.wert("karte"), "", "andere Karten nehmen keinen Rahmen an")
        self.v.tippe("stich-0")
        self.assertEqual(len(self.handlungen()), 3, "ohne Karte liegt nichts")
        self.foto("sechs-paar")
        self.v.tippe(f"hand-{hand.index('hD')}")
        self.assertEqual([self.wert("karte"), self.wert("feldAuswahl()")], ["hD", [hand.index("hD")]], "angetippt heißt gewählt")
        self.v.tippe(f"hand-{hand.index('hD')}")
        self.assertEqual(len(self.wert("feldAuswahl()")), 2)
        self.v.tippe("paar")
        self.assertEqual(self.wert("paar"), "", "noch einmal hebt auf")
        self.assertEqual(len(self.handlungen()), 3)

        self.v.tippe("paar")
        self.v.tippe("zudecken", doppelt=True)
        self.assertEqual(len(self.handlungen()), 3, "Z24")
        self.assertIsNotNone(self.v.suche("nein"))
        self.tippflaechen("Rückfrage")
        self.foto("sechs-frage-zudecken")
        self.v.tippe("nein")
        self.assertIsNone(self.v.suche("ja"))
        self.v.tippe("melden", doppelt=True)
        self.assertEqual(len(self.handlungen()), 3, "Z24")
        self.assertEqual(self.v.text("ja"), "66 melden")
        self.foto("sechs-frage-melden")
        self.v.tippe("nein")
        self.bestaetige("zudecken")
        self.assertEqual(self.handlungen()[3:], ["0 paar h", "0 zudecke"])
        s = self.sicht()
        self.assertEqual([s["zu"], s["angesagt"], self.v.text("talonzahl")], [0, [40, 0], "zu · Spieler 1"])
        self.assertIsNotNone(self.v.suche("zugedeckt"))
        self.assertIsNone(self.v.suche("trumpfkarte"))
        self.assertIsNone(self.v.suche("zudecken"))
        self.assertIsNotNone(self.v.suche("marke-0"))
        self.oeffne()
        self.v.tippe("start-weiterspielen")
        self.assertEqual(self.sicht()["platz"], -1)
        self.foto("sechs-zugedeckt")
        self.decke_auf()
        self.assertEqual(self.wert("feldAuswahl()"), [], "nach dem Neustart ist nichts gewählt")
        hand = self.sicht()["hand"]
        self.v.tippe(f"hand-{hand.index('pA')}")
        self.assertEqual(self.wert("karte"), "", "nur König oder Dame")
        self.lege("hK")
        self.assertEqual(self.sicht()["platz"], -1, "nach dem eigenen Zug gedeckt")
        self.decke_auf()
        self.assertEqual(self.sicht()["phase"], "nachspiel")
        for name in ("tauschen", "paar", "zudecken", "melden"):
            self.assertIsNone(self.v.suche(name), "Z23: " + name)
        self.tippflaechen("Nachspiel")
        self.pruefe_geheim()
        self.foto("sechs-nachspiel")
        self.lege(self.sicht()["erlaubt"][0][7:])
        self.decke_auf()
        self.assertIsNotNone(self.v.suche("klein-0"))
        self.assertIsNotNone(self.v.suche("klein-marke"))
        self.assertIsNotNone(self.v.suche("tausch-genommen"), "Tausch bleibt beim vorigen Stich sichtbar")
        self.foto("sechs-voriger-stich")

    def test_melden_und_abrechnung(self):
        spiel = karten("kA kZ pA pZ hA hZ", "k9 kB p9 pB oB o9", "hB", "oA oD")
        spiel["handlungen"] = ["0 spiele kA", "1 spiele k9", "0 spiele pA", "1 spiele p9", "0 spiele hA", "1 spiele kB"]
        self.vorbereitet(spiel)
        self.decke_auf()
        self.assertIsNone(self.v.suche("paar"))
        self.bestaetige("melden")
        self.v.warte_bis(lambda: self.v.suche("weiter"), 5, "Abrechnung")
        self.v.ohne_sperre()
        self.pruefe_abrechnung()
        self.assertIsNone(self.v.suche("beenden"))
        self.tippflaechen("Ende")
        self.assertEqual(self.v.js("rechts", self.v.suche("punktestand")), "0 : 3", "falsch gemeldet ohne Stich des Gegners zählt 3")
        self.assertIsNone(self.v.suche("rundensieger"))
        self.foto("sechs-ende-haende")
        self.v.tippe("blatt-vor")
        self.assertEqual(len([t for t in self.v.sichtbare() if t.objectName() == "karte"]), 6)
        self.foto("sechs-ende-stiche")
        self.v.tippe("weiter", doppelt=True)
        self.assertEqual(self.v.js("zustand.runde.punkte.length"), 1)
        self.assertEqual(self.sicht()["platz"], -1)

    def test_paar_mit_karte_und_letzte_antwort(self):
        self.vorbereitet(karten("kK kD pA pZ hA hZ", "k9 kB p9 pB oB o9", "hB"), ["mensch", "stark"])
        self.assertEqual(self.sicht()["platz"], 0, "allein liegt das Blatt offen")
        self.assertEqual(self.v.text("paar"), "20")
        self.markiere("k")
        self.lege("kD")
        self.assertEqual(self.handlungen()[:2], ["0 paar k", "0 spiele kD"])
        self.foto("sechs-allein")
        self.pruefe_geheim()

    def test_volle_hand_beide_paare(self):
        self.vorbereitet(karten("kK kD hK hD pA pZ", "k9 kB p9 pB oB o9"))
        self.decke_auf()
        self.assertEqual(self.v.text("paar"), "20/40")
        for farbe in ("h", "k", ""):
            self.v.tippe("paar")
            self.assertEqual(self.wert("paar"), farbe, "Trumpf zuerst")
        self.tippflaechen("Paare")

    def test_zudecken_und_schluss(self):
        """Gegen den Computer bis zum Ende: die letzte Antwort legt die App selbst."""
        self.vorbereitet(karten("hA hZ hK kA pA oA", "k9 kB p9 pB oB o9", "hB"), ["mensch", "leicht"])
        self.bestaetige("zudecken")
        for k in ("hA", "hZ", "hK", "kA"):
            self.v.warte_bis(lambda: self.sicht()["erlaubt"] or self.v.suche("weiter"), 5)
            if self.v.suche("weiter"):
                break
            self.lege(k)
        self.v.warte_bis(lambda: self.sicht()["erlaubt"] or self.v.suche("weiter"), 5)
        if not self.v.suche("weiter"):
            self.bestaetige("melden")
        self.v.warte_bis(lambda: self.v.suche("weiter"), 5)


class Deckseite(Basis):
    TEMPO = 0.01

    def test_gedeckt_immer_gleich(self):
        """Verschiedene Blätter mit demselben öffentlichen Stand ergeben Punkt für Punkt dieselbe gedeckte Seite."""
        self.menschen = ZWEI
        self.beginne("sechs", ZWEI)
        bilder = set()
        for lauf in range(30):
            rest = [k for k in BLATT if k not in ("kA", "hA")]
            self.zufall.shuffle(rest)
            spiel = karten("kA " + " ".join(rest[:5]), " ".join(rest[5:11]), "hA", " ".join(rest[11:]))
            spiel["handlungen"] = ["0 spiele kA"]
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
