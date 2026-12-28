"""Skat: Reizen, Aufnehmen, Drücken, Ansage, Aufgeben Schritt für Schritt. Aufruf: .werkzeuge/venv/bin/python tests/skat_ablauf_ui_test.py"""
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from skat_ui_hilfe import Basis, mit_blatt  # noqa: E402


class Ablauf(Basis):
    BLATT_VORHAND = "kB pB hB kA kZ kK kD k9 pA hA"

    def bis_reizen(self, plaetze=("mensch",) * 3, spiel=None):
        self.spiel_beginnen(list(plaetze), spiel or mit_blatt(self.BLATT_VORHAND, "o7 o8"))
        for i in range(plaetze.count("mensch")):
            self.warte_auf("fertig")
            self.pruefe_geheim()
            if i == 0:
                self.foto("skat-einsicht")
                self.tippflaechen("Einsicht")
            self.v.tippe("fertig", pause=0.01)
        self.v.warte_bis(lambda: self.sicht()["phase"] == "reizen", 10, "Reizen")

    def test_reizen_und_blatt(self):
        self.bis_reizen()
        self.warte_auf("bieten")
        self.foto("skat-reizen")
        self.tippflaechen("Reizen")
        self.assertEqual(self.bilder() - {"x"}, set())
        self.tippe("gebot-mehr")
        self.assertEqual(self.v.text("bieten"), "20")
        self.tippe("gebot-weniger")
        self.tippe("bieten")
        self.assertEqual(self.v.text("ja"), "Ja 18")
        # Blatt: Namen, halten, ansehen, zurück; am Zug ändert sich nichts
        vorher = self.handlungen()
        for platz in (0, 1, 2):
            self.tippe("blatt")
            self.warte_auf(f"ruf-{platz}")
            if platz == 0:
                self.foto("skat-blatt-namen")
            self.assertEqual(self.sicht()["hand"], [])
            self.v.tippe(f"ruf-{platz}", pause=0.01)
            self.decke_auf()
            self.assertEqual(self.sicht()["platz"], platz)
            self.assertEqual(self.sicht()["amZug"], 0)
            self.pruefe_geheim()
            self.assertEqual(self.v.suche("ja") is not None, platz == 0, "nur wer dran ist, kann mit offenem Blatt antworten")
            if platz == 1:
                self.foto("skat-blatt-offen")
                self.tippflaechen("Blatt")
            self.tippe("zurueck-blatt")
            self.v.warte_bis(lambda: not self.v.js("offen", self.v.suche("deckfeld")), 10, "gedeckt")
        self.tippe("blatt")
        self.tippe("blatt")
        self.assertIsNone(self.v.suche("ruf-0"))
        self.assertEqual(self.handlungen(), vorher)
        self.tippe("ja")
        self.tippe("gebot-mehr")
        self.tippe("bieten")
        self.tippe("passe")
        self.foto("skat-passe-rueckfrage")
        self.tippe("passe-nein")
        self.assertEqual(self.sicht()["amZug"], 0)
        self.neustart()
        self.passe()
        self.warte_auf("bieten")
        self.assertEqual(self.v.text("bieten"), "23")
        self.foto("skat-reizen-hinterhand")

    def test_aufnehmen_druecken_ansage(self):
        self.bis_reizen()
        self.vorhand_spielt()
        self.warte_auf("nimm")
        self.foto("skat-aufnehmen-oder-hand")
        self.tippflaechen("Skat")
        self.tippe("nimm")
        self.foto("skat-aufnehmen-rueckfrage")
        self.tippe("nimm-nein")
        self.tippe("nimm")
        self.tippe("nimm-ja")
        self.warte_auf("gedrueckt")
        self.assertEqual(len(self.sicht()["hand"]), 12)
        hand = self.sicht()["hand"]
        for k in ("o7", "o8", "pA"):
            self.v.tippe(f"hand-{hand.index(k)}", pause=0.01)
        self.assertEqual(json.loads(self.v.js("JSON.stringify(auswahl)", self.seite())), sorted([hand.index("o7"), hand.index("o8")]),
                         "die dritte Karte nimmt keinen Rahmen an")
        self.foto("skat-druecken")
        self.tippflaechen("Druecken")
        self.neustart()
        self.warte_auf("gedrueckt")
        self.assertEqual(self.v.js("auswahl.length", self.seite()), 0)
        self.druecke(["o7", "o8"])
        self.warte_auf("ansagen")
        self.assertEqual([h[1] for h in self.handlungen()].count("druecke"), 0, "noch nichts gebucht")
        self.assertIsNone(self.v.suche("zusatz-schneider"))
        self.tippe("art-o")
        self.foto("skat-ansage")
        self.tippflaechen("Ansage")
        # zurück zum Drücken, die zwei sind noch markiert
        self.tippe("zurueck")
        self.warte_auf("gedrueckt")
        self.assertEqual(self.v.js("auswahl.length", self.seite()), 2)
        self.tippe("gedrueckt")
        self.tippe("art-n")
        self.foto("skat-ansage-null")
        self.assertIsNotNone(self.v.suche("zusatz-ouvert"))
        self.tippe("art-k")
        self.assertIsNone(self.v.suche("zusatz-ouvert"))
        self.tippe("ansagen")
        self.foto("skat-ansage-rueckfrage")
        self.tippe("ansagen-nein")
        self.tippe("ansagen")
        self.tippe("ansagen-ja")
        h = self.handlungen()
        self.assertEqual(h[-2][1:], ["druecke", "o8", "o7"] if h[-2][2] == "o8" else ["druecke", "o7", "o8"])
        self.assertEqual(h[-1][1:], ["sage", "k"])
        self.warte_auf("aufgeben")
        self.assertEqual(self.v.text("titel"), "Kreuz · Spieler 1")
        self.assertEqual(self.v.text("untertitel"), "Reiz 18")
        self.foto("skat-spiel")
        self.tippflaechen("Spiel")
        for i in range(4):
            self.warte_auf("aufgeben" if i == 0 else "hand-0")
            self.v.warte_bis(lambda: self.v.suche("streifen") or self.sicht()["platz"] == self.sicht()["amZug"] >= 0, 10, "dran")
            if self.v.suche("streifen"):
                self.decke_auf()
            self.pruefe_geheim()
            self.spiele_karte()
        self.warte_auf("klein-0")
        self.decke_auf()
        self.foto("skat-spiel-voriger-stich")
        self.neustart()
        self.spiele_zu_ende()
        self.foto("skat-ende-gespielt")
        self.tippflaechen("Ende")
        self.tippe("blatt-vor")
        self.foto("skat-ende-blatt-2")

    def seite(self):
        return next(t for t in self.v.sichtbare() if t.property("vorab") is not None)

    def test_hand_mit_zusaetzen_und_ouvert(self):
        self.bis_reizen()
        self.vorhand_spielt()
        self.tippe("hand")
        self.warte_auf("ansagen")
        self.tippe("art-g")
        self.tippe("zusatz-schwarz")
        self.assertEqual(self.v.js("zusatz", self.seite()), "schwarz")
        self.assertTrue(self.v.suche("zusatz-schneider").property("gewaehlt"))
        self.tippe("zusatz-ouvert")
        self.assertTrue(all(self.v.suche(f"zusatz-{z}").property("gewaehlt") for z in ("schneider", "schwarz", "ouvert")))
        self.foto("skat-hand-ouvert")
        self.tippe("zusatz-ouvert")
        self.assertEqual(self.v.js("zusatz", self.seite()), "schwarz")
        self.tippe("zusatz-schneider")
        self.assertEqual(self.v.js("zusatz", self.seite()), "")
        self.tippe("zurueck")
        self.warte_auf("nimm")
        self.assertEqual(len(self.handlungen()), 6)
        self.tippe("hand")
        self.tippe("art-g")
        self.tippe("zusatz-ouvert")
        self.tippe("ansagen")
        self.tippe("ansagen-ja")
        self.assertEqual([h[1:] for h in self.handlungen()[-2:]], [["hand"], ["sage", "g", "ouvert"]])
        self.v.warte_bis(lambda: self.v.suche("offen-9"), 10, "offenes Blatt")
        self.pruefe_geheim()
        self.assertEqual(self.v.text("untertitel"), "Reiz 18 · Hand · Ouvert")
        self.assertFalse(self.v.suche("klein-sieger"))
        self.foto("skat-ouvert-gedeckt")
        self.neustart()
        self.v.warte_bis(lambda: self.v.suche("offen-9"), 10, "offenes Blatt")
        self.spiele_zu_ende()
        self.foto("skat-ende-ouvert")

    def test_doppeltippen_und_aufgeben(self):
        self.bis_reizen()
        self.warte_auf("passe")
        self.v.tippe("passe", doppelt=True)
        self.assertEqual(len(self.handlungen()), 3, "Doppeltippen passt nicht")
        self.tippe("passe-nein")
        self.vorhand_spielt()
        self.warte_auf("nimm")
        self.v.tippe("nimm", doppelt=True)
        self.assertEqual(self.sicht()["phase"], "skat")
        self.assertIsNotNone(self.v.suche("nimm-nein"))
        self.tippe("nimm-nein")
        self.tippe("hand")
        self.tippe("art-k")
        self.v.tippe("ansagen", doppelt=True)
        self.assertEqual(self.sicht()["phase"], "skat")
        self.tippe("ansagen-nein")
        self.tippe("ansagen")
        self.tippe("ansagen-ja")
        self.warte_auf("aufgeben")
        self.v.tippe("aufgeben", doppelt=True)
        self.assertEqual(self.sicht()["phase"], "spiel")
        self.foto("skat-aufgeben-rueckfrage")
        self.tippe("aufgeben-nein")
        self.tippe("aufgeben")
        self.tippe("aufgeben-ja")
        self.warte_auf("weiter")
        self.v.ohne_sperre()
        self.pruefe_ende()
        self.assertRegex(self.v.js("links", self.v.suche("augen")), r" : 0$", "die Gegner haben noch keinen Stich")
        self.foto("skat-ende-aufgegeben")

    def test_allein_hinweis_und_ueberreizt(self):
        """Ein Mensch: Blatt immer offen; Reiz 40 auf Karo ohne ... zeigt nach dem Aufnehmen den Hinweis."""
        spiel = mit_blatt("kB pB hB oB oZ oK o9 o8 o7 p7", "h7 h8")
        self.spiel_beginnen(["mensch", "leicht", "leicht"], spiel)
        self.warte_auf("passe")
        self.assertIsNone(self.v.suche("blatt"))
        self.assertIsNone(self.v.suche("streifen"))
        self.assertEqual(len(self.sicht()["hand"]), 10)
        self.foto("skat-allein-reizen")
        for _ in range(60):
            if self.v.suche("nimm"):
                break
            if self.v.suche("ja"):
                self.tippe("ja")
            elif self.v.suche("spielen18"):
                self.tippe("spielen18")
            elif self.v.suche("bieten"):
                self.reize(216)
            else:
                self.v.warte(0.02)
        self.tippe("nimm")
        self.tippe("nimm-ja")
        self.druecke(["h7", "h8"])
        self.tippe("art-o")
        reiz = self.sicht()["reiz"]
        if reiz > 72:
            self.assertEqual(self.v.text("hinweis"), f"höchstens 72, Reiz {reiz}")
        self.foto("skat-hinweis")


if __name__ == "__main__":
    unittest.main()
