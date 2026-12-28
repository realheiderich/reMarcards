#!/usr/bin/env python3
"""Tests für backend/entry.c am Mac: python3 tests/backend_test.py. Aus der Schach-App übernommen."""
import errno
import os
import select
import shutil
import signal
import socket
import struct
import subprocess
import tempfile
import time
import unittest

HIER = os.path.dirname(os.path.abspath(__file__))
QUELLE = os.path.join(HIER, "..", "backend", "entry.c")
FALSCH = os.path.join(HIER, "falscher_gegner.py")
BAU = None


def setUpModule():
    global BAU
    BAU = tempfile.mkdtemp(prefix="entry-bau-")
    subprocess.run(
        ["clang", "-std=c11", "-Wall", "-Wextra", "-Wpedantic", "-Werror", "-g",
         "-fsanitize=address,undefined", "-fno-sanitize-recover=all", "-DTEST_FD",
         QUELLE, "-o", os.path.join(BAU, "entry")], check=True)


def tearDownModule():
    shutil.rmtree(BAU)


class Basis(unittest.TestCase):
    umgebung = {}

    def setUp(self):
        self.ordner = tempfile.mkdtemp(prefix="entry-test-")
        self.daten = os.path.join(self.ordner, "tief", "karten")
        self.sock, fern = socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)
        for o in (socket.SO_SNDBUF, socket.SO_RCVBUF):
            self.sock.setsockopt(socket.SOL_SOCKET, o, 256 * 1024)
            fern.setsockopt(socket.SOL_SOCKET, o, 256 * 1024)
        self.sock.settimeout(10)
        self.pidliste = os.path.join(self.ordner, "pids")
        env = dict(os.environ, KARTEN_DATEN=self.daten, KARTEN_GEGNER=FALSCH, FALSCH_PIDS=self.pidliste)
        env.update(self.umgebung)
        self.fehlerlog = open(os.path.join(self.ordner, "stderr"), "w+")
        self.p = subprocess.Popen([os.path.join(BAU, "entry"), f"fd:{fern.fileno()}"],
                                  pass_fds=[fern.fileno()], env=env, stderr=self.fehlerlog)
        fern.close()

    def tearDown(self):
        if self.p.poll() is None:
            try:
                self.schicke(-1, "")
                self.p.wait(5)
            except (OSError, subprocess.TimeoutExpired):
                self.p.kill()
                self.p.wait()
                self.fail("entry ließ sich nicht beenden")
        self.sock.close()
        self.fehlerlog.seek(0)
        log = self.fehlerlog.read()
        self.fehlerlog.close()
        self.assertEqual(self.p.returncode, 0, log)
        self.assertNotIn("runtime error", log)
        self.assertNotIn("AddressSanitizer", log)
        shutil.rmtree(self.ordner)

    # ----- Hilfen -----

    def schicke(self, typ, inhalt):
        if isinstance(inhalt, str):
            inhalt = inhalt.encode()
        for paket in (struct.pack("=ii", typ, len(inhalt)), inhalt):
            while True:
                try:
                    self.sock.send(paket)
                    break
                except OSError as e:        # nur am Mac: Warteschlange kurz voll
                    if e.errno != errno.ENOBUFS:
                        raise
                    time.sleep(0.002)

    def empfange(self):
        kopf = self.sock.recv(100)
        self.assertEqual(len(kopf), 8)
        typ, laenge = struct.unpack("=ii", kopf)
        inhalt = self.sock.recv(65536)
        self.assertEqual(len(inhalt), laenge)
        self.assertTrue(0 < laenge < 32768, laenge)
        return typ, inhalt.decode()

    def nichts_mehr(self, dauer=0.3):
        self.assertEqual(select.select([self.sock], [], [], dauer)[0], [])

    def hallo(self):
        self.schicke(-2, "")
        self.assertEqual(self.empfange(), (100, "0"))


class Ablage(Basis):
    def speichere(self, name, teile):
        for i, t in enumerate(teile):
            self.schicke(2, f"{name}\n{i}\n{len(teile)}\n{t}")

    def lade(self, name):
        teile = []
        while True:
            self.schicke(3, name) if not teile else None
            typ, text = self.empfange()
            self.assertEqual(typ, 103)
            n, teil, von, inhalt = text.split("\n", 3)
            self.assertEqual(n, name)
            if von == "0":
                return None
            self.assertEqual(int(teil), len(teile))
            self.assertLessEqual(len(inhalt.encode()), 8000)
            teile.append(inhalt)
            if len(teile) == int(von):
                return "".join(teile)

    def datei(self, name):
        with open(os.path.join(self.daten, name), encoding="utf-8") as f:
            return f.read()

    def test_speichern_und_laden_in_teilen(self):
        self.assertIsNone(self.lade("stand"))
        teile = ["Läufer schlägt Dame ♞\n" * 300, "€" * 2000, "😀ö" * 1000, ""]
        self.speichere("stand", teile)
        self.assertEqual(self.empfange(), (102, "stand"))
        self.assertEqual(self.lade("stand"), "".join(teile))
        self.assertEqual(self.datei("stand"), "".join(teile))
        self.nichts_mehr()

    def test_teilgrenzen(self):
        # Jede Verschiebung der Grenze innerhalb eines 4-Byte-Zeichens
        for versatz in range(4):
            text = "a" * versatz + "😀" * 4100
            self.speichere("x", [text])
            self.empfange()
            self.assertEqual(self.lade("x"), text)

    def test_leere_datei(self):
        self.speichere("leer", [""])
        self.assertEqual(self.empfange(), (102, "leer"))
        self.assertEqual(self.lade("leer"), "")

    def test_leere_datei_nach_schaden(self):
        self.speichere("s", ["eins"])
        self.empfange()
        self.speichere("s", ["zwei"])
        self.empfange()
        open(os.path.join(self.daten, "s"), "w").close()
        self.assertEqual(self.lade("s"), "eins")

    def test_rueckfall_auf_alt(self):
        for inhalt in ("eins", "zwei"):
            self.speichere("s", [inhalt])
            self.assertEqual(self.empfange(), (102, "s"))
        self.assertEqual(self.datei("s.alt"), "eins")
        self.assertEqual(self.lade("s"), "zwei")
        os.remove(os.path.join(self.daten, "s"))
        self.assertEqual(self.lade("s"), "eins")
        self.assertEqual(sorted(os.listdir(self.daten)), ["s.alt"])

    def test_unlesbar_ist_nicht_fehlend(self):
        os.makedirs(os.path.join(self.daten, "archiv"))
        for name, antwort in (("fehlt", "fehlt\n0\n0\n"), ("archiv", "archiv\n0\n0\nfehler")):
            self.schicke(3, name)
            self.assertEqual(self.empfange(), (103, antwort))

    def test_gespeichert_wird_auch_nach_verbindungsende(self):
        # Alles kommt an, bevor entry antworten kann, dann ist die Gegenseite weg.
        self.hallo()
        self.p.send_signal(signal.SIGSTOP)
        self.speichere("a", ["1", "2"])
        self.speichere("c", ["3"])
        self.sock.close()
        self.p.send_signal(signal.SIGCONT)
        self.p.wait(5)
        self.assertEqual([self.datei(n) for n in "ac"], ["12", "3"])

    def test_beenden_und_speichern_bei_stau(self):
        os.makedirs(self.daten)
        with open(os.path.join(self.daten, "archiv"), "w") as f:
            f.write("Partie\n" * 400000)
        self.schicke(3, "archiv")
        time.sleep(0.5)     # niemand liest: entry sitzt auf 2,8 MB
        self.speichere("s", ["ja"])
        self.schicke(-1, "")
        self.p.wait(5)
        self.assertEqual(self.datei("s"), "ja")

    def test_ungueltige_namen(self):
        for name in ("../weg", "a/b", "A", "a.alt", "", "x" * 33, "ä"):
            self.schicke(2, f"{name}\n0\n1\ninhalt")
            self.assertEqual(self.empfange(), (102, f"{name}\nfehler"))
            self.schicke(3, name)
            self.assertEqual(self.empfange(), (103, f"{name}\n0\n0\n"))
        self.assertFalse(os.path.exists(os.path.join(self.daten, "..", "weg")))
        self.assertFalse(os.path.exists(self.daten))
        self.speichere("x" * 32, ["ja"])
        self.assertEqual(self.empfange(), (102, "x" * 32))

    def test_falsche_teile(self):
        self.speichere("s", ["gut"])
        self.empfange()
        self.schicke(2, "s\n0\n3\na")
        self.schicke(2, "s\n2\n3\nc")       # Teil 1 fehlt
        self.assertEqual(self.empfange(), (102, "s\nfehler"))
        for kopf in ("s\n1\n1", "s\n0\n0", "s\nx\n1"):
            self.schicke(2, kopf + "\nz")
            self.assertEqual(self.empfange(), (102, "s\nfehler"))
        self.assertEqual(self.lade("s"), "gut")

    def test_nicht_schreibbar(self):
        os.makedirs(os.path.dirname(self.daten))
        with open(self.daten, "w"):
            pass
        self.speichere("s", ["x"])
        self.assertEqual(self.empfange(), (102, "s\nfehler"))

    def test_abbruch_zwischen_den_umbenennungen(self):
        os.makedirs(self.daten)
        for name, inhalt in (("s.alt", "vorher"), ("s.neu", "Rest eines abgebrochenen Speicherns")):
            with open(os.path.join(self.daten, name), "w") as f:
                f.write(inhalt)
        self.assertEqual(self.lade("s"), "vorher")

    def test_zu_gross(self):
        """Mehr als 4 MB nimmt sie nicht an, die alte Fassung bleibt."""
        self.speichere("s", ["gut"])
        self.assertEqual(self.empfange(), (102, "s"))
        for i in range(70):
            self.schicke(2, f"s\n{i}\n70\n" + "x" * 64000)
            if select.select([self.sock], [], [], 0)[0]:
                break
        self.assertEqual(self.empfange(), (102, "s\nfehler"))
        self.assertEqual(self.datei("s"), "gut")


def lebt(pid):
    """Auch ein nicht eingesammelter Toter (Zombie) zählt als lebend."""
    try:
        os.kill(pid, 0)
        return True
    except ProcessLookupError:
        return False


class Gegner(Basis):
    def pids(self):
        if not os.path.exists(self.pidliste):
            return []
        with open(self.pidliste) as f:
            return [int(z) for z in f.read().split()]

    def frage(self, zeile="zug 1 1000 7 art=offizier"):
        self.schicke(1, zeile)
        typ, text = self.empfange()
        self.assertEqual(typ, 101)
        return text

    def warte_tot(self, pid):
        ende = time.time() + 5
        while lebt(pid):
            self.assertLess(time.time(), ende, "läuft noch oder wurde nicht eingesammelt")
            time.sleep(0.02)

    def test_startet_erst_beim_auftrag(self):
        self.hallo()
        self.nichts_mehr()
        self.assertEqual(self.pids(), [])
        self.assertEqual(self.frage(), "zug 1 spiele kA")
        self.assertEqual(self.frage("zug 2 1000 7 art=offizier\n"), "zug 2 spiele kA")
        self.nichts_mehr()
        self.assertEqual(len(self.pids()), 1)

    def test_keine_geerbten_dateien(self):
        self.assertEqual(self.frage("dateien"), "0 1 2")

    def test_absturz_und_neustart(self):
        for befehl in ("absturz", "segfault", "halb"):
            self.frage()
            alt = self.pids()[-1]
            self.schicke(1, befehl)
            self.assertEqual(self.empfange(), (104, "neu"))
            self.warte_tot(alt)
            self.assertEqual(self.frage(), "zug 1 spiele kA", befehl)
        # Der vierte Neustart in 60 s bleibt aus, auch auf Wunsch.
        self.schicke(1, "absturz")
        self.assertEqual(self.empfange(), (104, "aus"))
        for typ, inhalt in ((1, "zug 2 1000 7"), (5, "x")):
            self.schicke(typ, inhalt)
            self.assertEqual(self.empfange(), (104, "aus"))
        self.assertEqual(len(self.pids()), 4)
        self.hallo()                                    # Speichern geht weiter
        self.schicke(2, "s\n0\n1\nja")
        self.assertEqual(self.empfange(), (102, "s"))

    def test_haenger(self):
        self.assertEqual(self.frage("taub"), "taub")
        alt = self.pids()[-1]
        self.schicke(1, "zug 1 100 7")
        self.nichts_mehr()
        self.schicke(5, "neu")
        self.warte_tot(alt)
        self.assertEqual(self.frage("zug 2 100 7"), "zug 2 spiele kA")
        self.nichts_mehr()                              # zu Typ 5 kommt kein "neu"

    def test_liest_nicht_mehr(self):
        self.frage("taub")
        antworten = []
        for _ in range(8):
            self.schicke(1, "zug 1 1 1 " + "x" * 30000)
            if select.select([self.sock], [], [], 0.1)[0]:
                antworten.append(self.empfange())
        self.assertIn((104, "neu"), antworten)

    def test_datenmuell(self):
        self.schicke(1, "muell")
        self.assertEqual(self.sock.recv(100), struct.pack("=ii", 101, 8))
        self.assertEqual(self.sock.recv(100), b"\x00\xff\xfe halb")
        self.assertEqual(self.empfange(), (101, "danach"))
        self.assertEqual(self.frage("riesig"), "danach")
        self.schicke(1, "z" * 40000)                    # länger als jede Zeile: fällt weg
        self.schicke(1, "")
        self.assertEqual(self.frage(), "zug 1 spiele kA")
        self.assertEqual(len(self.pids()), 1)

    def test_viel_bei_langsamer_oberflaeche(self):
        self.schicke(1, "viel 2000")
        time.sleep(0.5)
        for i in range(2000):
            self.assertEqual(self.empfange()[1].split()[0], str(i))

    def test_endet_mit_der_oberflaeche(self):
        self.hallo()
        self.frage()
        self.schicke(-3, "0")
        self.warte_tot(self.pids()[-1])
        self.nichts_mehr()                              # kein "neu"
        self.hallo()
        for _ in range(5):                              # gewolltes Ende zählt nicht als Neustart
            self.frage()
            self.schicke(-3, "0")

    def test_beenden_bei_haengendem_gegner(self):
        self.frage("taub")
        pid = self.pids()[-1]
        os.kill(pid, signal.SIGTERM)
        self.p.send_signal(signal.SIGTERM)
        self.schicke(-1, "")
        self.p.wait(5)
        self.assertFalse(lebt(pid))

    def test_verbindung_weg(self):
        self.frage("taub")
        self.sock.close()
        self.p.wait(5)
        self.assertFalse(lebt(self.pids()[-1]))


class GegnerStirbtSofort(Basis):
    umgebung = {"FALSCH_MODUS": "stirbt"}

    def test_begrenzung(self):
        self.schicke(1, "zug 1 100 7")
        antworten = [self.empfange() for _ in range(4)]
        self.assertEqual(antworten, [(104, "neu")] * 3 + [(104, "aus")])
        self.nichts_mehr()


class GegnerFehlt(Basis):
    umgebung = {"KARTEN_GEGNER": "/gibt/es/nicht"}

    def test_aus(self):
        self.schicke(1, "zug 1 100 7")
        antworten = [self.empfange() for _ in range(4)]
        self.assertEqual(antworten[-1], (104, "aus"))
        self.hallo()


if __name__ == "__main__":
    unittest.main()
