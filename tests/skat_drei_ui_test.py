"""Skat: ganze Spiele mit 3 Menschen. Aufruf: .werkzeuge/venv/bin/python tests/skat_drei_ui_test.py"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from skat_ui_hilfe import Partien  # noqa: E402


class Spiel(Partien):
    def test_drei_menschen(self):
        self.partie(["mensch"] * 3, ["einsicht", "reizen", "skat", "druecken", "spiel"])

    def test_runde_beenden_erst_nach_drei(self):
        self.spiel_beginnen(["mensch"] * 3)
        for i in range(3):
            for _ in range(3):
                self.tippe("fertig")
            self.passe()
            self.passe()
            self.passe()
            self.warte_auf("weiter")
            self.v.ohne_sperre()
            self.pruefe_ende()
            self.assertEqual(self.v.suche("beenden") is not None, i == 2)
            if i < 2:
                self.tippe("weiter")
        self.foto("skat-eingepasst")
        self.tippe("beenden")
        self.tippe("beenden-ja")
        self.assertEqual(len(self.datei()["punkte"]), 3)


if __name__ == "__main__":
    unittest.main()
