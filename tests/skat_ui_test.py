"""Skat: ganze Spiele mit 1 und 2 Menschen, gedeckte Seite. Aufruf: .werkzeuge/venv/bin/python tests/skat_ui_test.py"""
import hashlib
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from skat_ui_hilfe import BLATT, Basis, Partien  # noqa: E402


class Spiel(Partien):
    def test_ein_mensch(self):
        self.partie(["mensch", "stark", "leicht"], ["reizen", "skat", "spiel"], 3)

    def test_zwei_menschen(self):
        self.partie(["mensch", "mensch", "mittel"], ["einsicht", "reizen", "druecken", "spiel"])


class Deckseite(Basis):
    def bild(self):
        self.v.warte(0.05)
        b = self.v.bild()
        return hashlib.sha256(bytes(b.constBits())).hexdigest()

    def test_gleich_bei_verschiedenen_blaettern(self):
        seiten = {"einsicht": set(), "reizen": set()}
        for _ in range(8):
            folge = self.zufall.sample(BLATT, 32)
            self.spiel_beginnen(["mensch"] * 3, {"karten": "".join(folge), "geber": 2, "handlungen": []})
            self.v.warte_bis(lambda: self.v.suche("streifen"), 10, "Streifen")
            seiten["einsicht"].add(self.bild())
            self.spiel_beginnen(["mensch"] * 3, {"karten": "".join(folge), "geber": 2, "handlungen": ["0 gesehen", "1 gesehen", "2 gesehen", "1 reize 18"]})
            self.v.warte_bis(lambda: self.v.suche("ja"), 10, "Reizen")
            seiten["reizen"].add(self.bild())
            self.v.js("zustand.beende()")
        self.assertEqual({k: len(v) for k, v in seiten.items()}, {"einsicht": 1, "reizen": 1})


if __name__ == "__main__":
    unittest.main()
