"""Gemeinsames der Oberflächentests: App öffnen, Runde beginnen, Blatt aufdecken. Kein eigener Test."""
import json
import os
import random
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

WURZEL = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(WURZEL / "werkzeuge"))
from vorschau import Vorschau  # noqa: E402

BILDER = os.environ.get("BILDER")
KARTEN = {f + w for f in "kpho" for w in "AZKDB987"}


class Basis(unittest.TestCase):
    TEMPO = 0.05        # feste Zeiten zwanzigmal so schnell
    GEGNER = None       # anderes Programm statt des Computergegners

    def setUp(self):
        self.ordner = Path(tempfile.mkdtemp(prefix="karten-"))
        self.addCleanup(shutil.rmtree, self.ordner)
        self.zufall = random.Random(self.id())
        self.v = None
        self.oeffne()
        self.addCleanup(lambda: self.v.schliesse())

    def tearDown(self):
        self.assertEqual(self.v.meldungen, [])

    def oeffne(self):
        """App schließen und neu öffnen."""
        if self.v:
            self.assertEqual(self.v.meldungen, [])
            self.v.schliesse()
        self.v = Vorschau(daten=self.ordner / "daten", gegner=self.GEGNER)
        self.v.js(f"zustand.tempo = {self.TEMPO}")
        self.v.warte_bereit()

    def foto(self, name):
        if BILDER:
            Path(BILDER).mkdir(parents=True, exist_ok=True)
            self.v.foto(Path(BILDER) / f"{name}.png")

    def sicht(self):
        return json.loads(self.v.js("JSON.stringify(zustand.sicht)"))

    def datei(self, name="runde"):
        self.v.warte(0.05)
        return json.loads((self.ordner / "daten" / name).read_text())

    def beginne(self, art, plaetze, regeln=None, spiel=None):
        """Runde beginnen und Spielseite öffnen. plaetze: "mensch", eine Stufe; spiel: {karten, geber, handlungen} statt Zufall."""
        regeln = regeln if regeln is not None else json.loads(self.v.js(f"JSON.stringify(zustand.wahl('{art}').regeln)"))
        self.v.js(f"zustand.beginne('{art}', {json.dumps(plaetze)}, {json.dumps(regeln)})")
        if spiel:
            self.v.js(f"zustand.setze(Object.assign({{}}, zustand.runde, {{spiel: {json.dumps(spiel)}}}))")
        self.v.js("gehe(zustand.seite())")
        self.v.ohne_sperre()
        self.v.warte(0.03)

    def decke_auf(self, name="streifen"):
        """Hält den Streifen, bis das Blatt (oder nach "ziehen" die Karte) da ist."""
        self.v.warte_bis(lambda: self.v.suche(name), 10, name)
        self.v.ohne_sperre()
        punkt = self.v.mitte(name)
        self.v.druecke(punkt)
        self.v.warte(0.6 * self.TEMPO + 0.1)
        self.v.lasse(punkt)
        if name == "streifen":
            self.v.warte_bis(lambda: self.v.js("offen", self.v.suche("deckfeld")), 10, "Blatt")
            self.v.warte(0.02)

    def tippflaechen(self, seite, kleinste=94):
        """Jede Tippfläche ist groß genug und liegt ganz auf dem Bildschirm."""
        self.v.ohne_sperre()
        flaechen = [t for t in self.v.sichtbare() if t.metaObject().className().startswith("QQuickMouseArea") and t.isEnabled()]
        self.assertGreater(len(flaechen), 1, seite)
        for t in flaechen:
            r = t.mapRectToScene(t.boundingRect())
            self.assertGreaterEqual(min(r.width(), r.height()), kleinste, (seite, r))
            self.assertTrue(r.left() >= 0 and r.top() >= 0 and r.right() <= 954 and r.bottom() <= 1696, (seite, r))

    def bilder(self):
        """Namen aller sichtbaren Karten, z. B. {"kA", "x"}."""
        namen = [str(self.v.js("String(this.source)", t)) for t in self.v.sichtbare() if t.property("source")]
        return {n.split("/")[-1][:-4] for n in namen if "/zeichen/" not in n and n.endswith(".png")} - {"muster"}
