"""Offiziersskat zu zweit, durch Antippen gespielt. Aufruf: .werkzeuge/venv/bin/python tests/offizier_ui_test.py
Mit BILDER=ordner entstehen Fotos der Seiten."""
import json
import shutil
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hilfe  # noqa: E402


class Basis(hilfe.Basis):
    TEMPO = 1

    def starte(self):
        self.v.tippe("start-offizier")
        self.v.tippe("beginnen")

    def erlaubte(self, s):
        return [s["oben"][s["amZug"]].index(h.split()[1]) for h in s["erlaubt"]]

    def sage_an(self, farbe=None):
        self.v.tippe("trumpf-" + (farbe or self.zufall.choice("kphog")))
        self.v.tippe("ansagen")

    def lege(self, stelle=None):
        s = self.sicht()
        if stelle is None:
            stelle = self.zufall.choice(self.erlaubte(s))
        self.v.tippe(f"stapel-{s['amZug']}-{stelle}", pause=0.005)
        self.v.tippe(f"ablage-{s['amZug']}", pause=0.005)
        return s["oben"][s["amZug"]][stelle]

    def bis_stich(self, n):
        while len(self.sicht()["gewinner"]) < n:
            self.lege()


class Spiel(Basis):
    def test_ganze_partie(self):
        self.starte()
        geber, summe = [], [0, 0]
        for spiel in range(1, 7):
            geber.append(self.sicht()["geber"])
            self.sage_an()
            self.bis_stich(15)
            self.v.warte_bis(lambda: self.v.suche("weiter"), 5, "Abrechnung")
            e = json.loads(self.v.js("JSON.stringify(zustand.ergebnis)"))
            summe = [a + b for a, b in zip(summe, e["punkte"])]
            self.assertEqual(len(self.datei()["spiel"]["handlungen"]), 33)
            self.assertEqual(self.v.text("weiter"), "Weiter" if spiel < 6 else "Beenden")
            self.foto(f"offizier-ende-{spiel}")
            self.v.tippe("weiter", doppelt=True)
            self.assertEqual(self.v.js("zustand.runde.punkte.length"), spiel, "Doppeltippen zählt einmal")
            self.assertEqual(self.v.js("zustand.summen().join()"), ",".join(map(str, summe)))
        self.assertEqual(geber, [geber[0], 1 - geber[0]] * 3)
        self.assertIsNotNone(self.v.suche("start-offizier"))
        self.assertIsNone(self.v.suche("start-weiterspielen"))
        self.assertIsNone(self.datei()["spiel"])

    def test_neustart_an_jeder_stelle(self):
        self.starte()
        halte = {0, 1, 2, 3, 9, 20, 30, 31}
        for n in range(32):
            if n in halte:
                self.assertEqual(len(self.datei()["spiel"]["handlungen"]), min(n, 33))
                vorher = self.sicht()
                self.oeffne()
                self.assertEqual(self.v.js("zustand.runde.spiel.handlungen.length"), n)
                self.assertEqual(self.sicht(), vorher)
                self.v.tippe("start-weiterspielen")
            if n == 0:
                self.sage_an()
            elif n < 31:
                self.lege()
        self.v.warte_bis(lambda: self.v.suche("weiter"), 5, "letzter Stich nach Neustart")
        titel = self.v.text("titel")
        self.oeffne()
        self.v.tippe("start-weiterspielen")
        self.assertEqual(self.v.text("titel"), titel, "fertiges Spiel öffnet die Abrechnung")
        self.assertEqual(self.v.js("zustand.runde.punkte.length"), 0, "angeschrieben erst mit Weiter")

    def test_zurueck_waehrend_des_letzten_stichs(self):
        self.starte()
        self.sage_an()
        self.bis_stich(15)
        self.v.tippe("zurueck")
        self.v.warte(2.8)
        self.assertIsNotNone(self.v.suche("start-weiterspielen"), "die Startseite bleibt")
        self.assertEqual(len(self.datei()["spiel"]["handlungen"]), 33)
        self.v.tippe("start-weiterspielen")
        self.assertIsNotNone(self.v.suche("weiter"))

    def test_runde_beenden(self):
        self.starte()
        self.sage_an()
        self.v.tippe("zurueck")
        self.assertIsNone(self.v.suche("start-offizier"), "nur eine offene Runde")
        self.foto("start-offen")
        self.v.tippe("start-beenden")
        self.foto("start-frage")
        self.v.tippe("beenden-nein")
        self.assertIsNotNone(self.v.suche("start-weiterspielen"))
        self.v.tippe("start-beenden")
        self.v.tippe("beenden-ja")
        self.assertIsNone(self.v.suche("start-weiterspielen"))
        self.assertIsNone(self.datei()["spiel"])
        self.starte()
        self.assertEqual(self.sicht()["phase"], "trumpf")
        self.assertEqual(self.datei()["nr"], 2)


class Computer(hilfe.Basis):
    def test_ein_spiel_allein(self):
        """Gegen das echte Gegnerprogramm; der Computer sitzt oben, seine Karten stehen aufrecht."""
        self.beginne("offizier", ["mensch", "leicht"])
        self.assertEqual(self.v.suche("stapel-1-0").rotation(), 0)
        for _ in range(16):
            self.v.warte_bis(lambda: self.sicht()["erlaubt"] or self.v.js("zustand.ergebnis"), 15, "Computer")
            s = self.sicht()
            if s["phase"] == "trumpf":
                self.v.tippe("trumpf-k", pause=0.005)
                self.v.tippe("ansagen", pause=0.005)
                self.v.warte_bis(lambda: self.sicht()["erlaubt"], 15, "Computer")
                s = self.sicht()
            if not s["erlaubt"]:
                break
            self.v.tippe(f"stapel-0-{s['oben'][0].index(s['erlaubt'][0].split()[1])}", pause=0.005)
            self.v.tippe("ablage-0", pause=0.005)
        self.v.warte_bis(lambda: self.v.suche("weiter"), 15, "Abrechnung")
        self.assertEqual(len(self.datei()["spiel"]["handlungen"]), 33)
        self.assertEqual(self.v.js("zustand.meldung"), "")
        self.foto("offizier-ende-computer")


class Bedienung(Basis):
    def test_ansage(self):
        self.starte()
        ansager = self.sicht()["amZug"]
        self.v.tippe("ansagen")
        self.v.tippe("trumpf-k", doppelt=True)
        self.v.tippe("ansagen")
        self.assertEqual(self.sicht()["phase"], "trumpf", "Doppeltippen sagt nichts an")
        self.v.tippe(f"stapel-{ansager}-0")
        self.assertIsNone(self.v.suche(f"ablage-{ansager}"))
        self.assertIsNotNone(self.v.suche(f"balken-{ansager}"))
        self.foto("offizier-ansage")
        self.v.tippe("trumpf-g")
        self.v.tippe("ansagen")
        self.assertEqual(self.sicht()["trumpf"], "g")
        self.assertEqual(self.v.text("grand"), "G")

    def test_legen(self):
        self.starte()
        self.sage_an("h")
        seite = self.v.suche("stapel-0-0").parentItem()
        wahl = lambda: self.v.js("auswahl", seite)
        dran = self.sicht()["amZug"]
        x = 585 if dran == 0 else 369
        self.v.tippe(f"stapel-{1 - dran}-0")
        self.assertEqual(wahl(), -1, "fremde Karte")
        self.v.tippe(f"ablage-{dran}")
        self.assertEqual(self.sicht()["stich"], [], "ohne Wahl nichts gelegt")
        self.v.tippe(f"stapel-{dran}-2")
        self.assertEqual(wahl(), 2)
        self.v.tippe(x, 960)
        self.v.tippe(x, 730)
        self.v.tippe(f"ablage-{1 - dran}")
        self.assertEqual(self.sicht()["stich"], [], "Rand und fremder Platz legen nicht")
        self.v.tippe(f"stapel-{dran}-2")
        self.assertEqual(wahl(), -1)
        self.v.tippe(f"stapel-{dran}-2")
        self.foto("offizier-gewaehlt")
        self.v.tippe(f"ablage-{dran}", doppelt=True)
        self.assertEqual(len(self.sicht()["stich"]), 1, "Doppeltippen legt nicht zwei Karten")
        s = self.sicht()
        for stelle in range(8):
            self.v.tippe(f"stapel-{1 - dran}-{stelle}")
            self.assertEqual(wahl(), stelle if stelle in self.erlaubte(s) else -1, "nur Erlaubtes nimmt den Rahmen an")
            if wahl() >= 0:
                self.v.tippe(f"stapel-{1 - dran}-{stelle}")

    def test_voller_stich_bleibt_bis_zur_wahl(self):
        self.starte()
        self.sage_an("p")
        self.bis_stich(1)
        self.v.warte(0.3)
        self.assertIsNone(self.v.suche("klein-0"))
        s = self.sicht()
        seite = self.v.suche("stapel-0-0").parentItem()
        self.assertEqual({self.v.js(f"imStich({p})", seite) for p in (0, 1)}, set(s["letzter"]))
        self.foto("offizier-voll")
        self.v.tippe(f"stapel-{1 - s['amZug']}-7")
        self.assertIsNone(self.v.suche("klein-0"), "nur der Gewinner räumt")
        stelle = self.erlaubte(s)[0]
        for _ in range(2):      # wählen, dann aufheben
            self.v.tippe(f"stapel-{s['amZug']}-{stelle}")
            self.assertIsNotNone(self.v.suche("klein-1"))
            self.assertEqual([self.v.js(f"imStich({p})", seite) for p in (0, 1)], ["", ""])
        self.lege(stelle)
        self.bis_stich(4)
        self.lege()
        self.foto("offizier-mitte")

    def test_tippflaechen(self):
        """Jede Tippfläche ist mindestens 94 px groß und liegt ganz auf dem Bildschirm."""
        def pruefe(seite):
            flaechen = [t for t in self.v.sichtbare() if t.metaObject().className().startswith("QQuickMouseArea")]
            self.assertGreater(len(flaechen), 1, seite)
            for t in flaechen:
                r = t.mapRectToScene(t.boundingRect())
                self.assertGreaterEqual(min(r.width(), r.height()), 94, seite)
                self.assertTrue(r.left() >= 0 and r.top() >= 0 and r.right() <= 954 and r.bottom() <= 1696, (seite, r))
        self.v.ohne_sperre()
        pruefe("Start")
        self.v.tippe("start-offizier")
        self.v.ohne_sperre()
        pruefe("Neu")
        self.v.tippe("beginnen")
        self.v.ohne_sperre()
        pruefe("Ansage")
        self.sage_an()
        pruefe("Spiel")
        self.bis_stich(15)
        self.v.warte_bis(lambda: self.v.suche("weiter"), 5, "Abrechnung")
        self.v.ohne_sperre()
        pruefe("Ende")

    def test_verdecktes_bleibt_verdeckt(self):
        """Solange eine Karte verdeckt liegt, nennt sie weder die Sicht noch ein Bild auf der Seite."""
        self.starte()
        self.sage_an()
        for _ in range(12):
            self.lege()
            s, d = self.sicht(), self.datei()["spiel"]
            bekannt = {k for reihe in s["oben"] + s["gelegt"] for k in reihe if k}
            alle = {d["karten"][i:i + 2] for i in range(0, 64, 2)}
            geheim = alle - bekannt
            self.assertEqual(len(geheim), sum(k == "x" for reihe in s["unten"] for k in reihe))
            self.assertFalse([k for k in geheim if k in json.dumps(s)])
            bilder = " ".join(str(self.v.js("String(this.source)", t).split("/")[-1]) for t in self.v.sichtbare() if t.property("source"))
            self.assertFalse([k for k in geheim if k + ".png" in bilder])

    def test_speichern_scheitert(self):
        self.starte()
        self.v.warte(0.1)
        shutil.rmtree(self.ordner / "daten")
        (self.ordner / "daten").write_text("im Weg")
        self.sage_an()
        self.v.warte_bis(lambda: self.v.suche("meldung"), 3, "Meldung")
        self.foto("offizier-meldung")
        (self.ordner / "daten").unlink()
        self.lege()
        self.v.warte_bis(lambda: not self.v.suche("meldung"), 3, "Meldung weg")

    def test_beschaedigte_datei(self):
        (self.ordner / "daten").mkdir(exist_ok=True)
        (self.ordner / "daten/runde").write_text('{"fassung": 1, "nr": ')
        self.oeffne()
        self.assertIsNotNone(self.v.suche("start-offizier"))
        self.starte()
        self.v.warte(0.1)
        self.assertEqual((self.ordner / "daten/runde-unlesbar").read_text(), '{"fassung": 1, "nr": ')
        self.sage_an()
        self.oeffne()
        self.assertIsNotNone(self.v.suche("start-weiterspielen"))


if __name__ == "__main__":
    unittest.main(verbosity=2)
