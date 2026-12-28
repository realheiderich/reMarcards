#!/usr/bin/env python3
"""Jede Lektion einmal ganz durchtippen, erst falsch, dann richtig. Bilder je Schritt: lektion-*.png"""
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hilfe  # noqa: E402


class Lernen(hilfe.Basis):
    def zur_liste(self, reiter):
        self.v.tippe("start-lernen")
        if self.v.suche(f"reiter-{reiter}"):
            self.v.tippe(f"reiter-{reiter}")
        self.tippflaechen("Liste")

    def wert(self, ausdruck):
        return json.loads(self.v.js(f"JSON.stringify({ausdruck})", self.v.suche("text")))

    def bild(self, name):
        self.v.ohne_sperre()
        self.foto(f"lektion-{name}")

    def status(self):
        return self.v.text("status")

    def lege(self, karte):
        """Karte wählen und auf den leeren Platz legen."""
        lage = self.wert("seite.lage")
        if "oben" in lage:
            self.v.tippe(f"stapel-0-{lage['oben'][0].index(karte)}")
            platz = "ablage-0"
        else:
            self.v.tippe(f"hand-{lage['hand'].index(karte)}")
            platz = f"stich-{[p['karte'] for p in lage['stich']].index('')}"
        self.assertEqual(self.wert("seite.karte"), karte)
        self.v.tippe(platz)

    def karten(self):
        lage = self.wert("seite.lage")
        return [k for k in lage["oben"][0] if k] if "oben" in lage else lage["hand"]

    def schritt(self, name, mit_fehlern):
        s = self.wert("seite.schritt")
        self.bild(name)
        self.tippflaechen(name)
        weiter = lambda: self.assertIsNotNone(self.v.suche("weiter"), name)
        if s["art"] == "zeigen":
            for i in range(len(s.get("folge", []))):
                self.v.tippe("weiter")
                self.bild(f"{name}-folge{i + 1}")
        elif s["art"] == "karte":
            self.assertIsNone(self.v.suche("weiter"), name)
            falsche = [k for k in self.karten() if k not in s["gut"]]
            self.assertTrue(falsche, name)
            if mit_fehlern:
                for nr in (1, 2):
                    self.lege(falsche[0])
                    self.assertEqual(self.status(), "Falsch", name)
                    self.assertEqual(self.v.text("text"), s["hinweis"], name)
                    self.assertEqual(self.v.suche("loesung") is not None, nr == 2, name)
                self.bild(f"{name}-falsch")
                self.v.tippe("loesung")
            else:
                self.lege(s["gut"][0])
            self.assertTrue(self.status().startswith("Richtig"), name)
            self.bild(f"{name}-richtig")
        elif s["art"] == "waehlen":
            self.assertIsNone(self.v.suche("weiter"), name)
            falsche = [i for i in range(len(s["antworten"])) if i != s["richtig"]]
            if mit_fehlern:
                self.v.tippe(f"antwort-{falsche[0]}")
                self.assertEqual(self.status(), "Falsch", name)
                self.v.tippe(f"antwort-{falsche[0]}")           # derselbe Fehler zählt nur einmal
                self.assertIsNone(self.v.suche("loesung"), name)
                if len(falsche) > 1:
                    self.v.tippe(f"antwort-{falsche[1]}")
                    self.bild(f"{name}-falsch")
                    self.v.tippe("loesung")
                else:
                    self.v.tippe(f"antwort-{s['richtig']}")
            else:
                self.v.tippe(f"antwort-{s['richtig']}")
            self.assertTrue(self.status().startswith("Richtig"), name)
            self.bild(f"{name}-richtig")
        elif s["art"] == "schaetzen":
            self.v.tippe("antwort-0")
            self.bild(f"{name}-geschaetzt")
        if s["art"] != "ausspielen":
            weiter()

    def lektionen(self, reiter, mit_fehlern):
        alle = json.loads(self.v.js("JSON.stringify(zustand.stand.lektionen)"))
        self.assertEqual(alle, [])
        self.zur_liste(reiter)
        self.bild(f"liste-{reiter}")
        namen = [t.objectName()[8:] for t in self.v.sichtbare() if t.objectName().startswith("lektion-")]
        self.assertTrue(namen)
        for lektion in namen:
            self.v.tippe(f"lektion-{lektion}")
            anzahl = self.wert("seite.lektion.schritte.length")
            for nr in range(anzahl):
                self.assertEqual(self.wert("seite.nr"), nr, lektion)
                self.schritt(f"{reiter}-{lektion}-{nr + 1}", mit_fehlern)
                if self.wert("seite.art") == "ausspielen":
                    self.spiele_und_zurueck()
                for _ in range(1):
                    self.v.tippe("weiter")
            self.assertIsNotNone(self.v.suche(f"lektion-{lektion}"), "nach der letzten zurück zur Liste")
            self.assertIn(f"{reiter}:{lektion}", self.datei("stand")["lektionen"])
        self.bild(f"liste-{reiter}-fertig")

    def spiele_und_zurueck(self):
        """Eine Übung beginnt eine Runde; solange eine offen ist, gibt es keine zweite."""
        self.v.tippe("spielen")
        self.v.warte(0.3)
        runde = self.datei()
        self.assertIsNotNone(runde["spiel"])
        self.assertNotIn(runde["art"], self.datei("stand")["wahl"], "eine Übung ändert die gemerkte Wahl nicht")
        self.bild("uebung-" + runde["art"])
        self.v.js("zurueck()")
        self.v.warte(0.05)
        self.assertIsNone(self.v.suche("spielen"))
        self.assertEqual(self.status(), "Erst die offene Runde beenden.")
        self.assertEqual(self.datei()["nr"], runde["nr"])
        self.bild("offene-runde-" + runde["art"])
        self.v.js("zustand.beende()")

    def test_grundlagen(self):
        self.lektionen("grundlagen", False)

    def test_grundlagen_mit_fehlern(self):
        self.lektionen("grundlagen", True)

    def test_offizier(self):
        self.lektionen("offizier", False)

    def test_offizier_mit_fehlern(self):
        self.lektionen("offizier", True)

    def test_sechs(self):
        self.lektionen("sechs", False)

    def test_sechs_mit_fehlern(self):
        self.lektionen("sechs", True)

    def test_skat(self):
        self.lektionen("skat", False)

    def test_skat_mit_fehlern(self):
        self.lektionen("skat", True)

    def test_doko(self):
        self.lektionen("doko", False)

    def test_doko_mit_fehlern(self):
        self.lektionen("doko", True)


if __name__ == "__main__":
    unittest.main()
