"""Zudecken und Testseite, bedient wie auf dem Tablet. Aufruf: .werkzeuge/venv/bin/python tests/probe_test.py
Mit BILDER=ordner entstehen Fotos der Seiten."""
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

WURZEL = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(WURZEL / "werkzeuge"))
from vorschau import AppLoad, Vorschau  # noqa: E402
from PySide6.QtCore import QObject, QPoint, QPointF, Slot  # noqa: E402
from PySide6.QtGui import QImage  # noqa: E402
from PySide6.QtTest import QTest  # noqa: E402

BILDER = os.environ.get("BILDER")
SCHRITT = 60    # ms je Bild, damit die Tests nicht lange dauern


class Putzer(QObject):
    """Stellt die Vollauffrischung der Tablet-Oberfläche nach."""
    def __init__(self):
        super().__init__()
        self.rufe = []

    @Slot(str)
    def forceClearNow(self, grund):
        self.rufe.append(grund)


class Fall(unittest.TestCase):
    pfade, umfeld = (), None

    def setUp(self):
        self.v = Vorschau(pfade=self.pfade, umfeld=self.umfeld)
        self.addCleanup(self.v.schliesse)
        self.v.warte_bereit()
        self.v.tippe("start-probe")
        self.v.warte_bis(lambda: self.v.suche("deckfeld"))
        self.v.ohne_sperre()
        self.v.warte_bis(lambda: self.v.js("zustand.tasten") == 1, 5, "Hintergrundprogramm meldet die Taste")
        self.feld = self.v.suche("deckfeld")
        self.feld.setProperty("schritt", SCHRITT)
        self.bilder = [self.feld.property("bild")]
        self.feld.bildChanged.connect(lambda: self.bilder.append(self.feld.property("bild")))

    def tearDown(self):
        self.assertEqual(self.v.meldungen, [])

    def offen(self):
        return self.feld.property("offen")

    def karten(self):
        return [t for t in self.v.sichtbare() if t.objectName().startswith("hand-")]

    def halte(self, sekunden=0.75):
        punkt = self.v.mitte("streifen")
        self.v.druecke(punkt)
        self.v.warte(sekunden)
        self.v.lasse(punkt)

    def oeffne(self):
        self.halte()
        self.v.warte_bis(self.offen, 3, "Blatt offen")
        self.v.warte(0.03)

    def bis_gedeckt(self):
        self.v.warte_bis(lambda: self.v.suche("streifen"), 5, "Streifen wieder da")


class Zudecken(Fall):
    def test_ablauf(self):
        self.assertFalse(self.offen())
        self.assertEqual(self.karten(), [])
        self.oeffne()
        self.assertEqual(self.bilder, ["muster", "schwarz", "weiss", "blatt"])
        self.assertEqual(len(self.karten()), 10)
        self.assertIsNone(self.v.suche("streifen"))
        self.v.tippe("fertig")
        self.assertEqual(self.karten(), [], "Karten sind mit dem ersten Schwarz weg")
        self.assertIsNone(self.v.suche("streifen"), "erst reinigen, dann weiterreichen")
        self.bis_gedeckt()
        self.assertEqual(self.bilder[4:], ["schwarz", "weiss", "muster"] * 2, "ohne Vollauffrischung zweimal")
        self.assertEqual(self.v.text("wert-Auffrischen"), "fehlt")

    def test_nur_halten_oeffnet(self):
        self.v.tippe("streifen")
        self.halte(0.4)
        self.v.warte(0.5)
        self.assertEqual(self.bilder, ["muster"])

    def test_wegrutschen_bricht_ab(self):
        geraet = QTest.createTouchDevice()
        m = self.v.mitte("streifen").toPoint()
        QTest.touchEvent(self.v.fenster, geraet).press(0, m, self.v.fenster).commit()
        self.v.warte(0.2)
        QTest.touchEvent(self.v.fenster, geraet).move(0, m + QPoint(0, 120), self.v.fenster).commit()
        self.v.warte(0.1)
        QTest.touchEvent(self.v.fenster, geraet).move(0, m, self.v.fenster).commit()
        self.v.warte(0.9)
        self.assertEqual(self.bilder, ["muster"])
        QTest.touchEvent(self.v.fenster, geraet).release(0, m, self.v.fenster).commit()

    def test_zweiter_finger_bricht_ab(self):
        geraet = QTest.createTouchDevice()
        m = self.v.mitte("streifen").toPoint()
        QTest.touchEvent(self.v.fenster, geraet).press(0, m, self.v.fenster).commit()
        self.v.warte(0.2)
        QTest.touchEvent(self.v.fenster, geraet).stationary(0).press(1, m + QPoint(80, 0), self.v.fenster).commit()
        self.v.warte(0.1)
        QTest.touchEvent(self.v.fenster, geraet).stationary(0).release(1, m + QPoint(80, 0), self.v.fenster).commit()
        self.v.warte(0.9)
        self.assertEqual(self.bilder, ["muster"], "auch der liegen gebliebene Finger öffnet nicht mehr")
        QTest.touchEvent(self.v.fenster, geraet).release(0, m, self.v.fenster).commit()
        QTest.touchEvent(self.v.fenster, geraet).press(2, m, self.v.fenster).commit()
        self.v.warte(0.8)
        QTest.touchEvent(self.v.fenster, geraet).release(2, m, self.v.fenster).commit()
        self.v.warte_bis(self.offen, 3, "danach geht Halten wieder")

    def test_deckt_sich_selbst_zu(self):
        def nach_frist():
            self.feld.setProperty("frist", 300)

        def verkleinert():      # AppLoad blendet das Fenster aus, die App läuft weiter
            self.v.wurzel.setVisible(False)
            self.v.warte(0.05)
            self.assertFalse(self.offen())
            self.v.wurzel.setVisible(True)

        def aufgewacht():
            uhr = next(k for k in self.feld.children() if k.property("zuletzt") is not None)
            self.v.warte(0.1)
            uhr.setProperty("zuletzt", uhr.property("zuletzt") - 60000)

        def huelle():
            self.v.taste(art=5, nummer=0)

        for ausloeser, grund in ((self.v.taste, "Taste"), (huelle, "Hülle"), (verkleinert, "Verkleinert"), (aufgewacht, "Aufgewacht"), (nach_frist, "Zeit")):
            with self.subTest(grund):
                self.oeffne()
                ausloeser()
                self.v.warte_bis(lambda: not self.offen(), 3, grund)
                self.bis_gedeckt()
                self.assertEqual(self.karten(), [])
                self.assertIn(grund, self.v.text("stand"))

    def test_taste_reinigt_auch_gedeckt(self):
        """Beim Wecken holt die Anzeige womöglich ein altes Bild zurück."""
        self.v.taste()
        self.v.warte_bis(lambda: len(self.bilder) > 1, 2, "Reinigung")
        self.bis_gedeckt()
        self.assertEqual(self.bilder[1:], ["schwarz", "weiss", "muster"] * 2)
        self.v.taste(wert=0)            # Loslassen und andere Tasten zählen nicht
        self.v.taste(nummer=115)
        self.v.warte(0.3)
        self.assertEqual(len(self.bilder), 7)

    def test_taste_beim_oeffnen(self):
        self.feld.setProperty("schritt", 200)
        self.halte(0.65)
        self.v.warte_bis(lambda: self.feld.property("bild") == "weiss", 2)
        self.v.taste()
        self.bis_gedeckt()
        self.assertNotIn("blatt", self.bilder)

    def test_beruehren_verlaengert(self):
        self.feld.setProperty("frist", 500)
        self.oeffne()
        for i in range(4):
            self.v.warte(0.3)
            self.v.tippe("hand-9")
            self.assertTrue(self.offen())
        self.v.warte_bis(lambda: not self.offen(), 2, "Frist nach dem letzten Berühren")

    def test_zurueck_deckt_erst(self):
        self.oeffne()
        self.v.tippe("zurueck")
        self.assertEqual(self.karten(), [])
        self.assertIsNotNone(self.v.suche("deckfeld"), "die Seite bleibt, bis das Muster steht")
        self.v.warte_bis(lambda: self.v.suche("start-probe"), 5, "Startseite")
        self.assertEqual(self.bilder[4:7], ["schwarz", "weiss", "muster"])

    def test_abbruch_beim_oeffnen(self):
        self.feld.setProperty("schritt", 200)
        self.halte(0.65)
        self.v.warte_bis(lambda: self.feld.property("bild") == "weiss", 2)
        self.v.wurzel.setVisible(False)
        self.v.wurzel.setVisible(True)
        self.bis_gedeckt()
        self.assertNotIn("blatt", self.bilder)

    # 200 verschiedene Blätter, gleiche Deckseite, Punkt für Punkt: vier Teile, die gleichzeitig laufen können
    def test_gedeckt_immer_gleich_1(self): self.vergleiche()
    def test_gedeckt_immer_gleich_2(self): self.vergleiche()
    def test_gedeckt_immer_gleich_3(self): self.vergleiche()
    def test_gedeckt_immer_gleich_4(self): self.vergleiche()

    def vergleiche(self):
        seite = self.feld.parentItem()
        self.feld.setProperty("schritt", 5)
        muster = QImage(str(WURZEL / "app/karten/muster.png")).convertToFormat(QImage.Format_RGB32)
        blaetter, erstes = set(), None
        for _ in range(50):
            self.v.js("gib(), feld.oeffne()", seite)     # wie nach dem Halten
            self.v.warte_bis(self.offen, 3)
            blaetter.add(str(self.v.js("blatt.join()", seite)))
            self.v.tippe("fertig")
            self.bis_gedeckt()
            bild = self.v.bild().convertToFormat(QImage.Format_RGB32)
            self.assertEqual(bild.copy(48, 1008, 858, 612), muster)
            erstes = erstes or bild
            self.assertEqual(bild, erstes)
        self.assertEqual(len(blaetter), 50)


class MitVollauffrischung(Fall):
    def setUp(self):
        self.ordner = tempfile.TemporaryDirectory()
        self.addCleanup(self.ordner.cleanup)
        modul = Path(self.ordner.name) / "xofm/libs/ghostbuster"
        modul.mkdir(parents=True)
        (modul / "qmldir").write_text("module xofm.libs.ghostbuster\nLeer 1.0 Leer.qml\n")
        (modul / "Leer.qml").write_text("import QtQml\nQtObject {}\n")
        self.putzer = Putzer()
        self.pfade, self.umfeld = (self.ordner.name,), {"ghostBuster": self.putzer}
        super().setUp()

    def test_ruft_sie_einmal(self):
        self.assertEqual(self.v.text("wert-Auffrischen"), "an")
        self.oeffne()
        self.assertEqual(self.putzer.rufe, [], "nur beim Zudecken")
        self.v.tippe("fertig")
        self.bis_gedeckt()
        self.assertEqual(self.putzer.rufe, ["remarcards"])
        self.assertEqual(self.bilder[4:], ["schwarz", "weiss", "muster"])

    def test_ausgeschaltet(self):
        self.v.tippe("wert-Auffrischen")
        self.oeffne()
        self.v.tippe("fertig")
        self.bis_gedeckt()
        self.assertEqual(self.putzer.rufe, [])
        self.assertEqual(self.bilder[4:], ["schwarz", "weiss", "muster"] * 2)

    def test_aufruf_scheitert(self):
        self.v.fenster.rootContext().setContextProperty("ghostBuster", None)
        self.oeffne()
        self.v.tippe("fertig")
        self.bis_gedeckt()
        self.assertEqual(self.bilder[4:], ["schwarz", "weiss", "muster"] * 2, "dann von Hand")
        self.assertEqual(self.v.text("wert-Auffrischen"), "fehlt")


class Seite(Fall):
    def test_raten_und_zaehlen(self):
        self.oeffne()
        self.assertIsNone(self.v.suche("aufloesen"), "vor dem ersten Blatt gab es keines")
        erstes = self.v.js("blatt.slice()", self.feld.parentItem())
        self.v.tippe("fertig")
        self.bis_gedeckt()
        self.assertIsNone(self.v.suche("aufloesen"), "auf dem Muster wird erst gesucht")
        self.foto("probe-gedeckt")
        self.oeffne()
        self.v.tippe("hand-3")
        self.foto("probe-offen")
        self.v.tippe("aufloesen")
        self.assertEqual(self.v.js("voriges.slice()", self.feld.parentItem()), erstes)
        self.foto("probe-aufgeloest")
        self.v.tippe("nicht-erkannt")
        self.assertEqual(self.v.text("stand"), "0 von 1 erkannt · Zugedeckt: Fertig")
        self.assertIsNone(self.v.suche("aufloesen"))

    def test_kartenzahlen(self):
        for zahl in (10, 12, 6, 8):
            with self.subTest(zahl):
                self.oeffne()
                karten = self.karten()
                self.assertEqual(len(karten), zahl)
                orte = [(k.mapToScene(QPointF(0, 0)).x(), k.mapToScene(QPointF(0, 0)).y()) for k in karten]
                for i, (x, y) in enumerate(orte):
                    self.assertTrue(48 <= x and x + 200 <= 906 and 1144 <= y and y + 300 <= 1620, (x, y))
                    daneben = [a for a, b in orte if b == y and a > x]
                    self.assertGreaterEqual(min(daneben, default=x + 200) - x, 94)
                self.foto(f"probe-{zahl}")
                self.v.tippe("fertig")
                self.bis_gedeckt()
                self.v.tippe("wert-Karten")

    def foto(self, name):
        if BILDER:
            Path(BILDER).mkdir(parents=True, exist_ok=True)
            self.v.foto(Path(BILDER) / f"{name}.png")


class Hintergrund(unittest.TestCase):
    """backend/entry.c und werkzeuge/aufspielen.sh; "ssh" führt die Befehle hier in einem Ordner aus."""

    def starte(self):
        self.v = Vorschau()
        self.addCleanup(self.v.schliesse)
        self.v.warte_bis(lambda: self.v.js("zustand.tasten") == 1, 5)
        return AppLoad.aktiv._prozess

    def test_stirbt_nie_durch_ein_signal(self):
        p = self.starte()
        for s in (signal.SIGTERM, signal.SIGUSR1, signal.SIGPIPE):
            p.send_signal(s)
        self.v.warte(0.3)
        self.assertIsNone(p.poll(), "bei offener App")
        AppLoad.aktiv._sende(-3, "0")
        self.v.warte(0.2)
        p.send_signal(signal.SIGUSR1)
        self.assertEqual(p.wait(3), 0, "geschlossen: endet geordnet")

    def test_endet_mit_der_app(self):
        p = self.starte()
        AppLoad.aktiv.beende()
        self.assertEqual(p.returncode, 0)

    def falsches_kabel(self):
        """Ein „ssh“, das die Befehle in einem Ordner am Mac ausführt statt auf dem Tablet."""
        ordner = Path(tempfile.mkdtemp(prefix="kabel-"))
        self.addCleanup(shutil.rmtree, ordner)
        (ordner / "ssh").write_text(f"""#!/bin/bash
while [ $# -gt 0 ]; do case "$1" in -o) shift 2;; -O) exit 0;; root@*) shift; break;; *) shift;; esac; done
exec bash -c "${{*//\\/etc\\/os-release/{ordner}/os-release}}"
""")
        (ordner / "ssh").chmod(0o755)
        (ordner / "proc").mkdir()
        return ordner

    def rufe(self, ordner, *befehl):
        return subprocess.run([WURZEL / "werkzeuge" / befehl[0], *befehl[1:]], capture_output=True, text=True, stdin=subprocess.DEVNULL,
                              env={**os.environ, "HEIM": str(ordner), "PROC": str(ordner / "proc"), "PATH": f"{ordner}:{os.environ['PATH']}"})

    def test_sichern_und_zurueckspielen(self):
        ordner = self.falsches_kabel()
        daten, ziel = ordner / ".local/share/remarcards", ordner / "sicherung"
        self.assertNotEqual(self.rufe(ordner, "sichern.sh", ziel).returncode, 0, "noch nichts da")
        daten.mkdir(parents=True)
        (daten / "runde").write_text("eins")
        lauf = self.rufe(ordner, "sichern.sh", ziel)
        self.assertEqual(lauf.returncode, 0, lauf.stderr)
        sicherung, = ziel.iterdir()
        self.assertEqual((sicherung / "runde").read_text(), "eins")
        (daten / "runde").write_text("zwei")
        (ordner / "leer").mkdir()
        self.assertNotEqual(self.rufe(ordner, "zurueckspielen.sh", ordner / "leer").returncode, 0)
        self.assertEqual((daten / "runde").read_text(), "zwei")
        lauf = self.rufe(ordner, "zurueckspielen.sh", sicherung)
        self.assertEqual(lauf.returncode, 0, lauf.stderr)
        self.assertEqual((daten / "runde").read_text(), "eins")
        vorher, = daten.parent.glob("remarcards.vorher-*")
        self.assertEqual((vorher / "runde").read_text(), "zwei")

    def test_aufspielen_nur_bei_geschlossener_app(self):
        if not (WURZEL / "ausgabe/remarcards/resources.rcc").exists():
            self.skipTest("erst bauen.sh")
        ordner = self.falsches_kabel()
        ziel = ordner / "xovi/exthome/appload/remarcards"
        ziel.mkdir(parents=True)
        (ziel / "alt").touch()
        (ordner / "xovi/extensions.d").mkdir()
        (ordner / "xovi/extensions.d/appload.so").touch()
        (ordner / "os-release").write_text('IMG_VERSION="3.29.1"\n')
        p = self.starte()
        proc = ordner / "proc" / str(p.pid)
        proc.mkdir(parents=True)
        (proc / "cmdline").write_text("backend/entry\0/tmp/remarcards.sock\0")
        lauf = self.rufe(ordner, "aufspielen.sh")
        self.assertNotEqual(lauf.returncode, 0)
        self.assertIn("noch offen", lauf.stderr)
        self.assertTrue((ziel / "alt").exists())
        self.assertIsNone(p.poll())
        shutil.rmtree(ordner / "proc")
        lauf = self.rufe(ordner, "aufspielen.sh")
        self.assertEqual(lauf.returncode, 0, lauf.stderr)
        self.assertEqual((ziel / "backend/entry").read_bytes(), (WURZEL / "ausgabe/remarcards/backend/entry").read_bytes())
        self.assertFalse((ziel / "alt").exists())


class Paket(unittest.TestCase):
    def baue(self, *art):
        ordner = tempfile.mkdtemp(prefix="paket-")
        self.addCleanup(shutil.rmtree, ordner)
        subprocess.run([str(WURZEL / "werkzeuge/bauen.sh"), *art], check=True, capture_output=True, env={**os.environ, "AUSGABE": ordner})
        v = Vorschau(rcc=Path(ordner) / "remarcards/resources.rcc")
        self.addCleanup(v.schliesse)
        v.warte_bereit()
        return v

    def test_testseite_nur_auf_wunsch(self):
        v = self.baue()
        self.assertEqual(v.text("titel"), "reMarcards")
        self.assertIsNone(v.suche("start-probe"))
        v.warte(1.1)
        v.tippe("zurueck")
        v.warte_bis(lambda: v.geschlossen, 2, "App zu")

        v = self.baue("probe")
        v.tippe("start-probe")
        v.ohne_sperre()
        punkt = v.mitte("streifen")
        v.druecke(punkt)
        v.warte_bis(lambda: v.suche("hand-0"), 4, "Blatt aus dem Paket")
        v.lasse(punkt)
        self.assertEqual(v.meldungen, [], "alle Bilder sind im Paket")


if __name__ == "__main__":
    unittest.main(verbosity=2)
