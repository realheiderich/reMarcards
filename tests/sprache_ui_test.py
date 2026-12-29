"""Englische Oberfläche: Umschalten, jede Lektion und jedes Spiel ohne deutsche oder abgeschnittene Texte.
Aufruf: .werkzeuge/venv/bin/python tests/sprache_ui_test.py"""
import json
import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hilfe  # noqa: E402

DEUTSCH = re.compile(r"[äöüßÄÖÜ]|\b(Spieler|Spiel|Stiche?|Augen|Punkte|Karten?|und|von|oder|der|die|das|ist|nicht|keine|gewinnt|verliert|Nein|Ja|Weiter|Beenden|"
                     r"Fertig|Herz|Kreuz|Pik|Karo|Reiz|passt|halten|Stand|Ansagen?|gesund|Vorbehalt|allein|mit|ohne|gemeldet|zu|St)\b")


class Englisch(hilfe.Basis):
    def oeffne(self):
        super().oeffne()
        if self.v.js("zustand.stand.sprache") != "en":
            self.v.ohne_sperre()
            self.v.tippe("start-sprache")

    def pruefe(self, wo):
        for t in self.v.sichtbare():
            if not t.metaObject().className().startswith("QQuickText"):
                continue
            text = t.property("text")
            if text != "Deutsch":
                self.assertIsNone(DEUTSCH.search(text), (wo, text))
            self.assertFalse(t.property("truncated"), (wo, text, "abgeschnitten"))
            if text:
                r = t.mapRectToScene(t.boundingRect())
                self.assertTrue(r.left() >= -1 and r.right() <= 955, (wo, text, "ragt hinaus"))

    def test_umschalten(self):
        self.pruefe("Start")
        self.foto("en-start")
        self.assertEqual(self.datei("stand")["sprache"], "en")
        self.oeffne()
        self.assertEqual(self.v.js("zustand.stand.sprache"), "en")
        self.pruefe("Start")
        self.v.ohne_sperre()
        self.v.tippe("start-sprache")
        self.assertEqual(self.datei("stand")["sprache"], "de")
        self.assertIn("Lernen", [t.property("text") for t in self.v.sichtbare()])

    def test_erster_start(self):
        for tablet, stand, soll in (("en", None, "en"), ("fr", None, "en"), ("de", None, "de"), ("en", '{"fassung":1,"wahl":{},"lektionen":[]}', "de")):
            self.v.schliesse()
            datei = self.ordner / "daten/stand"
            datei.unlink(missing_ok=True)
            if stand:
                datei.write_text(stand)
            self.v = hilfe.Vorschau(daten=self.ordner / "daten", sprache=tablet)
            self.v.warte_bereit()
            self.assertEqual(self.v.js("zustand.stand.sprache"), soll, (tablet, stand))
            self.assertIn("Learn" if soll == "en" else "Lernen", [t.property("text") for t in self.v.sichtbare()])

    def test_lektionen(self):
        self.v.js("gehe('SeiteLektionen')")
        self.v.warte(0.05)
        reiter = [t.objectName()[7:] for t in self.v.sichtbare() if t.objectName().startswith("reiter-")]
        self.assertEqual(len(reiter), 5)
        for r in reiter:
            self.v.ohne_sperre()
            self.v.tippe("reiter-" + r)
            self.pruefe(r)
            for l in [t.objectName()[8:] for t in self.v.sichtbare() if t.objectName().startswith("lektion-")]:
                self.v.js(f"gehe('SeiteLektion', {{reiter: '{r}', id: '{l}'}})")
                self.v.warte(0.03)
                seite = next(t for t in self.v.sichtbare() if t.metaObject().indexOfProperty("geloest") >= 0)
                for i in range(int(self.v.js("lektion.schritte.length", seite))):
                    self.v.js(f"beginne({i})", seite)
                    self.v.warte(0.01)
                    self.pruefe((l, i))
                    if self.v.js("art === 'karte' || art === 'waehlen' || art === 'schaetzen'", seite):
                        self.v.js("fehler = 2", seite)
                        self.v.warte(0.01)
                        self.pruefe((l, i, "Hinweis"))
                        self.v.js("loesung()", seite)
                        self.v.warte(0.01)
                        self.pruefe((l, i, "gelöst"))
                    if i == 3:
                        self.foto(f"en-{l}")
                self.v.js("zurueck()")
                self.v.warte(0.02)

    def spiele(self, art, plaetze, runden):
        self.v.js(f"gehe('SeiteNeu', {{art: '{art}'}})")
        self.v.warte(0.03)
        self.pruefe(art + " neu")
        self.beginne(art, plaetze)
        fotos = set()
        for _ in range(runden):
            for n in range(2000):
                if self.v.js("zustand.ergebnis !== null"):
                    break
                self.v.js("zustand.deckeAuf()")
                self.v.warte(0.01)
                sicht = self.sicht()
                self.pruefe((art, sicht.get("phase")))
                if (sicht.get("phase"), n > 12) not in fotos:
                    fotos.add((sicht.get("phase"), n > 12))
                    self.foto(f"en-{art}-{sicht.get('phase')}-{n > 12}")
                erlaubt = sicht["erlaubt"]
                if not erlaubt:
                    self.v.warte(0.03)
                    continue
                wahl = [h for h in erlaubt if h not in ("gibauf", "passe", "ziehe")] or erlaubt
                if art == "skat" and sicht["phase"] == "reizen" and self.zufall.random() < 0.5 and "passe" in erlaubt:
                    wahl = ["passe"]
                self.v.js(f"zustand.handle({json.dumps(self.zufall.choice(wahl))})")
            self.assertTrue(self.v.js("zustand.ergebnis !== null"), art)
            self.v.js("ersetze(zustand.seite())")
            self.v.warte(0.05)
            self.pruefe(art + " Ende")
            self.foto(f"en-{art}-ende")
            self.v.js("zustand.weiter()")
            if not self.v.js("zustand.offen"):
                break
            self.v.js("ersetze(zustand.seite())")
            self.v.warte(0.03)

    def test_offizier(self):
        self.spiele("offizier", ["mensch"] * 2, 2)

    def test_maumau(self):
        self.spiele("maumau", ["mensch"] * 4, 2)

    def test_sechs(self):
        self.spiele("sechs", ["mensch"] * 2, 6)

    def test_skat(self):
        self.spiele("skat", ["mensch"] * 3, 6)

    def test_doko(self):
        self.spiele("doko", ["mensch"] * 4, 5)


if __name__ == "__main__":
    unittest.main()
