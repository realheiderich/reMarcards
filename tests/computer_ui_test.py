"""Computerzug in der App: feste Zeit, Ruhe, hängender, sterbender und unsinniger Gegner.
Als Gegner läuft diese Datei selbst (siehe unten), das echte Programm prüft gegner.test.js."""
import os
import re
import sys
import time

if os.path.basename(__file__) == "gegner":      # so heißt die Kopie neben entry
    import json
    art = json.load(open(os.environ["KARTEN_DATEN"] + "/verhalten"))
    merker = os.environ["KARTEN_DATEN"] + "/start"
    erster = not os.path.exists(merker)
    open(merker, "a").write("x")
    for zeile in sys.stdin:
        nr = zeile.split()[1]
        erlaubt = re.search(r" erlaubt=([^, ]+)", zeile)[1].replace("_", " ")
        if art == "hängt" or art == "hängt einmal" and erster:
            continue
        if art == "stirbt einmal" and erster:
            os._exit(1)
        if art == "unsinnig":
            erlaubt = "spiele xx"
        time.sleep(0.4)
        print("zug", nr, erlaubt, flush=True)
    sys.exit()

import json  # noqa: E402
import unittest  # noqa: E402
from pathlib import Path  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hilfe  # noqa: E402
from PySide6.QtCore import QObject  # noqa: E402

BLATT = "".join(f + w for f in "kpho" for w in "AZKDB987")
ANSAGE = {"karten": BLATT, "geber": 0, "handlungen": []}       # der Computer sagt Trumpf an und spielt dann aus


class Computer(hilfe.Basis):
    TEMPO = 1

    def oeffne(self):
        hilfe.Basis.GEGNER = self.ordner / "falsch"
        self.GEGNER.write_text(f"#!{sys.executable}\n" + Path(__file__).read_text())
        self.GEGNER.chmod(0o755)
        (self.ordner / "daten").mkdir(exist_ok=True)
        super().oeffne()

    def los(self, art):
        (self.ordner / "daten/verhalten").write_text(json.dumps(art))
        self.beginne("offizier", ["mensch", "stark"], spiel=ANSAGE)
        self.start = time.monotonic()

    def zahl(self):
        return self.v.js("zustand.sicht.verlauf.length")

    def bis(self, zahl, sekunden=20):
        self.v.warte_bis(lambda: self.zahl() >= zahl, sekunden, f"{zahl} Handlungen")
        jetzt = time.monotonic()
        dauer, self.start = jetzt - self.start, jetzt
        return dauer

    def test_feste_zeit(self):
        self.los("gut")
        for n in (1, 2):
            self.assertAlmostEqual(self.bis(n), 1.5, delta=0.25)

    def test_ruhe_haelt_an_und_zaehlt_neu(self):
        self.los("gut")
        self.v.warte(1)
        self.v.js("zustand.ruhe(true)")
        self.v.warte(1.5)
        self.assertEqual(self.zahl(), 0)
        self.v.js("zustand.ruhe(false)")
        self.start = time.monotonic()
        self.assertAlmostEqual(self.bis(1), 1.5, delta=0.25)

    def test_haengt_einmal(self):
        self.los("hängt einmal")
        self.bis(1)
        self.assertEqual(self.v.js("zustand.meldung"), "")

    def test_stirbt_einmal(self):
        self.los("stirbt einmal")
        self.bis(1)
        self.assertEqual(self.v.js("zustand.meldung"), "")

    def ausgefallen(self, art):
        self.los(art)
        self.v.warte_bis(lambda: self.v.text("meldung") is None and self.v.suche("meldung"), 20, "Meldung")
        self.assertEqual(self.v.js("zustand.meldung"), "Computer ausgefallen. App neu öffnen.")
        self.assertEqual(self.zahl(), 0)

    def test_haengt(self): self.ausgefallen("hängt")
    def test_unsinnig(self): self.ausgefallen("unsinnig")

    def test_uhr_springt_zurueck(self):
        """Mitten im Zug eine Stunde zurück: Der zweite Versuch wartet trotzdem nicht länger."""
        self.los("hängt")
        uhr = next(o for o in self.v.wurzel.findChildren(QObject) if o.property("beginn"))
        uhr.setProperty("beginn", uhr.property("beginn") + 3600000)     # sieht für die App genauso aus
        self.v.warte_bis(lambda: self.v.js("zustand.ausgefallen"), 20, "Meldung")

    def test_neustart_mitten_im_zug(self):
        self.los("gut")
        self.v.warte(0.7)
        self.oeffne()
        self.assertEqual(self.v.js("zustand.runde.spiel.handlungen.length"), 0, "Halbes wird nicht gespeichert")
        self.start = time.monotonic()
        self.bis(1)


if __name__ == "__main__":
    unittest.main(verbosity=2)
