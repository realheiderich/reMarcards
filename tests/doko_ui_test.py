"""Doppelkopf durch Antippen, 1 bis 4 Menschen. Aufruf: .werkzeuge/venv/bin/python tests/doko_ui_test.py"""
import hashlib
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hilfe  # noqa: E402

MIT = {"neunen": True, "dulle2": False}
OHNE = {"neunen": False, "dulle2": False}
GESUND = [f"{p} gesund" for p in range(4)]


def blatt(neunen=True):
    return [f + w for f in "kpho" for w in ("AZKDB9" if neunen else "AZKDB")] * 2


def karten(haende=("", "", "", ""), neunen=True, handlungen=(), mische=None):
    """Spiel mit Geber 3 (Platz 0 spielt aus) und diesen Karten je Platz; der Rest wird aufgefüllt."""
    haende = [h.split() for h in haende]
    rest = blatt(neunen)
    for k in (k for h in haende for k in h):
        rest.remove(k)
    if mische:
        mische.shuffle(rest)
    for h in haende:
        while len(h) < (12 if neunen else 10):
            h.append(rest.pop())
    folge, i = [], 0
    for n in (3, 3, 3, 3) if neunen else (3, 4, 3):
        for h in haende:
            folge += h[i:i + n]
        i += n
    return {"karten": "".join(folge), "geber": 3, "handlungen": list(handlungen)}


class Basis(hilfe.Basis):
    def titel(self):
        return self.v.text("titel")

    def lege(self, karte):
        s = self.sicht()
        self.v.tippe(f"hand-{s['hand'].index(karte)}", pause=0.01)
        self.v.tippe(f"stich-{len(s['stich'])}", pause=0.01)

    def melde(self, wahl):
        """Vorbehalt antippen und Fertig: "gesund", "hochzeit" oder "solo x"."""
        if wahl == "gesund":
            self.v.tippe("gesund", pause=0.01)
        else:
            self.v.tippe("vorbehalt", pause=0.01)
            self.v.tippe("art-" + wahl.split()[-1], pause=0.01)
        self.v.tippe("fertig", pause=0.01)

    def warte_streifen(self):
        self.v.warte_bis(lambda: self.v.suche("streifen"), 10, "Streifen")

    def warte_dran(self):
        """Bis ein Mensch mit offenem Blatt am Zug ist."""
        def dran():
            if self.v.suche("streifen"):
                self.decke_auf()
            s = self.sicht()
            return s["platz"] >= 0 and s["platz"] == s["amZug"] and self.v.suche("hand-0") is not None
        self.v.warte_bis(dran, 20, "am Zug")

    def rufe(self, platz):
        """Außer der Reihe: Ansage, Name, halten."""
        self.v.tippe("ansage", pause=0.01)
        self.v.warte_bis(lambda: self.v.suche(f"ruf-{platz}"), 5, "Namen")
        self.assertIsNone(self.v.suche("hand-0"), "erst gedeckt")
        self.v.tippe(f"ruf-{platz}", pause=0.01)
        self.assertIsNone(self.v.suche("hand-0"), "der Name öffnet noch nichts")
        self.decke_auf()
        self.assertEqual(self.sicht()["platz"], platz)

    def oeffentlich(self, s, p):
        """Darf die Partei von p am Namen stehen?"""
        if s["allein"] >= 0 or s["hochzeit"] >= 0 and (p == s["hochzeit"] or s["klaer"]):
            return True
        if s["hochzeit"] >= 0 or s["phase"] == "vorbehalt":
            return False
        return any(a[0] == p for a in s["ansagen"]) or "kD" in s["gelegt"][p]

    def pruefe_geheim(self):
        s = self.sicht()
        offen = set(s["hand"]) | {k for g in s["gelegt"] for k in g}
        self.assertLessEqual(self.bilder(), offen, "fremde Karte im Bild")
        if s["platz"] < 0:
            self.assertEqual(s["hand"], [])
        if s["phase"] == "ende":
            return
        for p in range(4):
            self.assertEqual(self.v.suche(f"partei-{p}") is not None, self.oeffentlich(s, p), (p, s))
            if p != s["platz"] and not self.oeffentlich(s, p):
                self.assertEqual(s["partei"][p], "", "fremde Partei in der Sicht")

    def ansage(self):
        """Eine erlaubte Ansage des offenen Blatts, manchmal mit Nein."""
        stufen = [i for i in range(1, 6) if self.v.suche(f"sage-{i}")]
        if not stufen:
            return
        vorher = self.sicht()["ansagen"]
        self.v.tippe(f"sage-{self.zufall.choice(stufen)}", pause=0.01)
        if self.zufall.random() < 0.3:
            self.v.tippe("sage-nein", pause=0.01)
            self.assertEqual(self.sicht()["ansagen"], vorher)
        else:
            gesagt = len(self.datei()["spiel"]["handlungen"])
            self.v.tippe("sage-ja", pause=0.01)
            self.assertIn(" sage ", self.datei()["spiel"]["handlungen"][gesagt])

    def zug(self):
        """Der Mensch mit offenem Blatt ist dran."""
        self.pruefe_geheim()
        s = self.sicht()
        if s["phase"] == "vorbehalt":
            self.melde(self.zufall.choice(s["erlaubt"]) if self.zufall.random() < 0.15 else "gesund")
        else:
            if self.zufall.random() < 0.1:
                self.ansage()
                s = self.sicht()
            self.lege(self.zufall.choice([h.split()[1] for h in s["erlaubt"] if h.startswith("spiele")]))
        self.assertNotEqual(self.sicht(), s)

    def spiele_zu_ende(self, neustarts=(), rufe=0.04):
        zahl = 0
        while not self.v.suche("weiter"):
            zahl += 1
            self.assertLess(zahl, 800)
            if zahl in neustarts:
                self.neustart()
            if self.v.js("zustand.ergebnis !== null"):
                self.v.warte(0.05)
                continue
            s = self.sicht()
            if self.v.suche("ansage") and self.zufall.random() < rufe:
                self.rufe(int(self.zufall.choice(self.v.js("zustand.menschen"))))
                self.pruefe_geheim()
                s = self.sicht()
                self.ansage()
                if s["platz"] == s["amZug"]:
                    self.zug()
                else:
                    if self.v.suche("blatt-zu"):
                        self.v.tippe("blatt-zu", pause=0.01)
                    self.assertIsNone(self.v.suche("hand-0"), "nach Ansage oder Zurück gedeckt")
            elif self.v.suche("streifen"):
                self.pruefe_geheim()
                self.decke_auf()
            elif s["platz"] >= 0 and s["platz"] == s["amZug"] and (s["phase"] == "vorbehalt" or any(h.startswith("spiele") for h in s["erlaubt"])):
                self.zug()
            else:
                self.v.warte(0.02)
        self.v.ohne_sperre()

    def neustart(self):
        # Erst die Computer anhalten: Sonst spielen sie zwischen Lesen und Schließen weiter.
        self.v.js("zustand.ruhe(true)")
        vorher = self.datei()
        self.oeffne()
        # Nach dem Öffnen dürfen die Computer schon weiter sein, verloren gehen darf nichts.
        alt, neu = vorher["spiel"], self.datei()["spiel"]
        self.assertEqual({**neu, "handlungen": neu["handlungen"][:len(alt["handlungen"])]}, alt)
        self.v.tippe("start-weiterspielen")
        if self.v.js("zustand.menschen.length") > 1:
            self.assertEqual(self.sicht()["platz"], -1, "Neustart gedeckt")
            self.assertIsNone(self.v.suche("hand-0"))

    def pruefe_ende(self, name):
        e = json.loads(self.v.js("JSON.stringify(zustand.ergebnis)"))
        summe = sum(z[1] for z in e["rechnung"])
        self.assertTrue(self.titel().endswith(str(abs(summe))), self.titel())
        for p in range(4):
            n = e["punkte"][p]
            self.assertEqual(self.v.text(f"punkte-{p}"), f"+{n}" if n > 0 else f"{n}".replace("-", "−"))
        ohne = [t.property("text") for t in self.v.sichtbare() if str(t.property("text") or "").startswith("-")]
        self.assertEqual(ohne, [], "echtes Minus, kein Bindestrich")
        self.assertLessEqual(len(e["rechnung"]), 9)
        self.tippflaechen("Ende")
        self.foto(name)


class Spiel(Basis):
    def spiele(self, plaetze, regeln=MIT, neustarts=()):
        self.beginne("doko", plaetze, regeln)
        self.spiele_zu_ende(neustarts)
        self.pruefe_ende(f"doko-ende-{plaetze.count('mensch')}")
        self.assertEqual(self.v.js("zustand.meldung"), "")

    def test_allein(self): self.spiele(["mensch", "mittel", "leicht", "stark"], neustarts=(5,))
    def test_allein_ohne_neunen(self): self.spiele(["leicht", "mensch", "leicht", "leicht"], OHNE)
    def test_zwei_menschen(self): self.spiele(["mensch", "leicht", "mensch", "mittel"], neustarts=(3, 30))
    def test_drei_menschen(self): self.spiele(["mensch", "mensch", "leicht", "mensch"], OHNE, neustarts=(9,))
    def test_vier_menschen(self): self.spiele(["mensch"] * 4, neustarts=(2, 21))
    def test_vier_menschen_ohne_neunen(self): self.spiele(["mensch"] * 4, OHNE)

    def test_weiter_und_beenden(self):
        self.beginne("doko", ["mensch", "leicht", "leicht", "leicht"], OHNE)
        for nr in range(4):
            self.spiele_zu_ende(rufe=0)
            self.assertEqual(self.v.suche("beenden") is not None, nr == 3, "Beenden nach einem Vielfachen von 4")
            if nr == 0:
                self.oeffne()
                self.v.tippe("start-weiterspielen")
                self.assertIsNotNone(self.v.suche("weiter"), "Neustart auf der Abrechnung")
            if nr < 3:
                self.v.tippe("weiter", doppelt=True)
                self.assertEqual(self.v.js("zustand.runde.punkte.length"), nr + 1)
        self.v.tippe("beenden")
        self.v.tippe("beenden-ja")
        self.assertIsNotNone(self.v.suche("start-doko"))
        self.assertEqual([len(self.datei()["punkte"]), self.datei()["spiel"]], [4, None])


class Neu(Basis):
    def test_wahl(self):
        self.v.tippe("start-doko")
        seite = self.v.suche("beginnen").parentItem()
        self.assertEqual(self.v.js("plaetze", seite), ["mensch", "mittel", "mensch", "mittel"], "zwei Menschen gegenüber")
        self.assertEqual(self.v.js("JSON.stringify(regeln)", seite), '{"neunen":true,"dulle2":false}')
        self.foto("doko-neu")
        self.v.tippe("schalter-neunen")
        self.tippflaechen("Neu")
        self.v.tippe("beginnen")
        self.assertEqual(self.datei()["regeln"], {"neunen": False, "dulle2": False})
        self.assertEqual(len(self.datei()["spiel"]["karten"]), 80)


class Vorbehalt(Basis):
    def test_hochzeit(self):
        self.beginne("doko", ["mensch"] * 4, MIT, karten(("kD kD hZ pD hD pB oA oZ kA pA hA k9", "", "", "")))
        self.decke_auf()
        self.foto("doko-vorbehalt")
        self.assertEqual(self.titel(), "Vorbehalt")
        self.assertEqual(self.v.suche("gesund").property("text"), "Gesund · allein")
        self.assertIsNone(self.v.suche("ansage"))
        self.v.tippe("fertig")
        self.assertEqual(self.sicht()["amZug"], 0, "Fertig ohne Wahl tut nichts")
        self.v.tippe("vorbehalt")
        self.v.tippe("fertig")
        self.assertEqual(self.sicht()["amZug"], 0, "Vorbehalt ohne Art tut nichts")
        self.v.tippe("art-hochzeit")
        self.tippflaechen("Vorbehalt")
        self.foto("doko-vorbehalt-art")
        self.neustart()
        self.decke_auf()
        self.melde("hochzeit")
        self.warte_streifen()
        self.foto("doko-vorbehalt-gemeldet")
        self.assertEqual(self.v.text("unten-0"), "Vorbehalt")
        for _ in range(3):
            self.warte_dran()
            self.melde("gesund")
        self.warte_streifen()
        self.assertEqual(self.titel(), "Hochzeit · Spieler 1")
        self.assertEqual([self.v.text("partei-text-0"), self.v.suche("partei-1"), self.v.suche("ansage")], ["Re", None, None])
        self.foto("doko-hochzeit")
        for _ in range(4):
            self.warte_dran()
            s = self.sicht()
            self.lege("hZ" if s["platz"] == 0 else [h.split()[1] for h in s["erlaubt"] if h.startswith("spiele")][-1])
        self.warte_streifen()
        s = self.sicht()
        self.assertEqual(s["klaer"] > 0, s["gewinner"][0] != 0)
        self.foto("doko-hochzeit-stich")

    def test_solo_und_unterlegener(self):
        self.beginne("doko", ["mensch"] * 4, MIT, karten(("kD kD", "", "hD pD", "")))
        for wahl in ("hochzeit", "gesund", "solo d"):
            self.warte_dran()
            self.melde(wahl)
        self.warte_dran()
        self.v.tippe("vorbehalt")
        self.v.tippe("art-p")
        self.foto("doko-vorbehalt-pik")
        self.v.tippe("fertig")
        self.warte_streifen()
        self.assertEqual(self.titel(), "Damensolo · Spieler 3")
        self.assertEqual([self.v.text(f"unten-{p}") for p in range(4)],
                         ["Vorbehalt · 0 St.", "0 Stiche", "0 Stiche", "Vorbehalt · 0 St."])
        self.assertEqual([self.v.text(f"partei-text-{p}") for p in range(4)], ["Kontra", "Kontra", "Re", "Kontra"])
        self.foto("doko-solo")
        self.pruefe_geheim()

    def test_stilles_solo(self):
        self.beginne("doko", ["mensch", "leicht", "leicht", "leicht"], OHNE,
                     karten(("kD kD hZ hZ pD pD hD hD oA oA", "", "", ""), neunen=False))
        self.warte_dran()
        self.melde("gesund")
        self.warte_dran()
        self.assertEqual(self.titel(), "Normalspiel")
        self.assertIsNone(self.v.suche("partei-0"), "stilles Solo bleibt still")
        self.spiele_zu_ende()
        self.assertEqual(self.v.text("untertitel"), "Stilles Solo · Spieler 1")
        self.pruefe_ende("doko-stilles-solo")

    def test_titel_aller_soli(self):
        namen = ("Kreuz-Solo", "Herz-Solo", "Karo-Solo", "Pik-Solo", "Damensolo", "Bubensolo", "Fleischlos")
        self.beginne("doko", ["mensch", "leicht", "leicht", "leicht"], MIT)
        for trumpf, name in zip("khopdba", namen):
            spiel = karten(handlungen=[f"0 solo {trumpf}", *GESUND[1:]])
            self.v.js(f"zustand.setze(Object.assign({{}}, zustand.runde, {{spiel: {json.dumps(spiel)}}}))")
            self.assertEqual(self.titel(), name + " · Spieler 1")


class Ansagen(Basis):
    BLATT = karten(("kD hZ oA oZ pA pZ hA kA kK pK p9 k9", "kD hZ pD hD", "", ""), handlungen=GESUND)

    def test_am_zug_mit_rueckfrage(self):
        self.beginne("doko", ["mensch"] * 4, MIT, self.BLATT)
        self.decke_auf()
        self.assertEqual([self.v.suche(f"sage-{i}") is not None for i in range(1, 6)], [True] * 5)
        self.tippflaechen("Ansagen")
        self.foto("doko-ansagen")
        for stand in range(1, 6):
            punkt = self.v.mitte(f"sage-{stand}")
            self.v.tippe(f"sage-{stand}", doppelt=True)
            self.assertIsNotNone(self.v.suche("sage-ja"), "der zweite Tipp gilt noch nicht")
            self.v.tippe(punkt.x(), punkt.y())
            self.assertIsNone(self.v.suche("sage-ja"), "dort liegt Nein")
            self.assertEqual(self.sicht()["ansagen"], [])
        self.v.tippe("sage-3")
        self.assertEqual(self.v.suche("sage-ja").property("text"), "Re, keine 60")
        self.tippflaechen("Rückfrage")
        self.foto("doko-rueckfrage")
        self.neustart()
        self.decke_auf()
        self.v.tippe("sage-5")
        self.foto("doko-rueckfrage-schwarz")
        self.v.tippe("sage-nein")
        self.v.tippe("sage-2")
        self.v.tippe("sage-ja")
        s = self.sicht()
        self.assertEqual([s["platz"], s["amZug"], s["ansagen"]], [0, 0, [[0, "re", 2]]], "danach bleibt das Blatt offen")
        self.assertIsNotNone(self.v.suche("hand-0"))
        self.assertEqual([self.v.text("partei-text-0"), self.v.text("absage-0")], ["Re", "keine 90"])
        self.foto("doko-angesagt")
        self.lege("pA")
        self.assertIsNone(self.v.suche("hand-0"))
        self.neustart()
        self.assertEqual(self.v.text("absage-0"), "keine 90")

    def test_ausser_der_reihe(self):
        self.beginne("doko", ["mensch"] * 4, MIT, self.BLATT)
        self.decke_auf()
        self.v.tippe("ansage")
        self.assertIsNone(self.v.suche("hand-0"), "offenes Blatt wird gedeckt")
        self.v.warte_bis(lambda: self.v.suche("ruf-1"), 5)
        self.assertEqual([self.v.suche(f"ruf-{p}") is not None for p in range(4)], [True] * 4)
        self.tippflaechen("Namen")
        self.foto("doko-namen")
        self.v.tippe("ansage-zurueck")
        self.assertIsNone(self.v.suche("ruf-1"))
        self.v.tippe("ansage")
        self.v.warte_bis(lambda: self.v.suche("ruf-1"), 5)
        self.v.tippe("ruf-2")
        self.v.tippe("ansage-zurueck")
        self.v.tippe("ansage")
        self.v.warte_bis(lambda: self.v.suche("ruf-1"), 5)
        self.v.tippe("ruf-1")
        self.assertEqual(self.v.text("streifen"), "Spieler 2 · halten")
        self.foto("doko-halten")
        self.neustart()
        self.rufe(1)
        self.assertIsNone(self.v.suche("ansage"))
        self.assertIsNotNone(self.v.suche("sage-1"))
        self.foto("doko-ausser-der-reihe")
        self.tippflaechen("außer der Reihe")
        self.v.tippe("hand-0")
        self.assertEqual(self.v.js("auswahl.length", self.v.suche("hand-0").parentItem()), 0, "nicht wählbar")
        self.v.tippe("blatt-zu")
        self.assertIsNone(self.v.suche("hand-0"))
        self.assertEqual(self.datei()["spiel"]["handlungen"], GESUND)
        self.rufe(1)
        self.v.tippe("sage-1")
        self.v.tippe("sage-ja")
        self.assertIsNone(self.v.suche("hand-0"), "nach der Ansage gedeckt")
        self.assertEqual(self.datei()["spiel"]["handlungen"], GESUND + ["1 sage re"])
        self.warte_streifen()
        self.assertEqual(self.v.text("streifen"), "Spieler 1 · halten", "weiter mit dem, der dran ist")
        self.assertEqual(self.v.text("partei-text-1"), "Re")
        self.foto("doko-nach-ansage")

    def test_wer_nichts_sagen_darf(self):
        self.beginne("doko", ["mensch"] * 4, MIT, self.BLATT)
        self.decke_auf()
        self.v.tippe("sage-5")
        self.v.tippe("sage-ja")
        self.lege("pA")
        self.warte_streifen()
        self.rufe(0)
        self.assertEqual([self.v.suche(f"sage-{i}") for i in range(1, 6)], [None] * 5)
        self.foto("doko-nichts-zu-sagen")
        self.v.tippe("blatt-zu")

    def test_allein_mit_computern(self):
        self.v.js("zustand.tempo = 0.5")
        self.beginne("doko", ["leicht", "mensch", "leicht", "leicht"], MIT, karten(("", "kD hZ", "", ""), handlungen=["0 gesund"]))
        self.warte_dran()
        self.melde("gesund")
        self.assertIsNone(self.v.suche("ansage"), "allein ist die Zeile immer bedienbar")
        self.v.warte_bis(lambda: self.v.suche("sage-1") and self.sicht()["amZug"] != 1, 15, "Ansagezeile, Computer dran")
        self.v.tippe("sage-1", pause=0.01)
        vorher = len(self.sicht()["verlauf"])
        self.v.warte(1.2)
        self.assertEqual(len(self.sicht()["verlauf"]), vorher, "Computer warten bei offener Rückfrage")
        self.foto("doko-allein-rueckfrage")
        self.v.tippe("sage-nein", pause=0.01)
        self.v.warte_bis(lambda: len(self.sicht()["verlauf"]) > vorher, 10, "Computer spielt weiter")


class Deckseite(Basis):
    TEMPO = 0.01

    def vergleiche(self, fest, handlungen):
        """Verschiedene Blätter mit demselben öffentlichen Stand: die gedeckte Seite ist Punkt für Punkt gleich."""
        bilder = set()
        self.beginne("doko", ["mensch"] * 4, MIT)
        for lauf in range(14):
            spiel = karten((fest, "", "", ""), handlungen=handlungen, mische=self.zufall)
            self.v.js(f"zustand.setze(Object.assign({{}}, zustand.runde, {{spiel: {json.dumps(spiel)}}}))")
            if lauf % 2:
                self.decke_auf()
                self.assertIsNotNone(self.v.suche("hand-0"))
                self.v.suche("deckfeld").setProperty("frist", 1)
                self.v.warte_bis(lambda: self.sicht()["platz"] < 0, 3)
                self.v.suche("deckfeld").setProperty("frist", 120000)
            self.warte_streifen()
            self.v.ohne_sperre()
            bild = self.v.bild().convertToFormat(self.v.bild().Format.Format_RGB32)
            bilder.add(hashlib.sha256(bytes(bild.constBits())).hexdigest())
        self.assertEqual(len(bilder), 1)

    def test_gedeckt_im_vorbehalt(self):
        self.vergleiche("", ["0 gesund", "1 solo d"])

    def test_gedeckt_im_spiel(self):
        self.vergleiche("pA", GESUND + ["0 spiele pA"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
