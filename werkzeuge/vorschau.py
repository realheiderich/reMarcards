"""Zeigt die App am Mac und spielt dabei AppLoad nach. Das echte Hintergrundprogramm läuft mit. Aufruf: .werkzeuge/venv/bin/python werkzeuge/vorschau.py [--daten ordner] [--rcc datei] [--sprache en]
Als Modul: from vorschau import Vorschau  (siehe tests/oberflaeche_test.py)
"""
import argparse
import hashlib
import os
import random
import shutil
import socket
import string
import struct
import subprocess
import sys
import tempfile
import time
from pathlib import Path

WURZEL = Path(__file__).resolve().parent.parent
BREITE, HOEHE = 954, 1696

os.environ.setdefault("QML_DISABLE_DISK_CACHE", "1")

from PySide6.QtCore import QEvent, QLocale, QObject, QPointF, QResource, QSocketNotifier, Qt, QUrl, Signal, Slot, Property, qInstallMessageHandler
from PySide6.QtGui import QGuiApplication, QMouseEvent
from PySide6.QtQml import QJSValue, QQmlEngine, QQmlExpression, qmlRegisterType
from PySide6.QtQuick import QQuickView


CC = ["clang", "-std=c11", "-Wall", "-Wextra"]


def uebersetze(ziel, befehl):
    """Schreibt erst daneben: Mehrere Tests übersetzen gleichzeitig."""
    ziel.parent.mkdir(parents=True, exist_ok=True)
    neben = ziel.with_name(f"{ziel.name}.{os.getpid()}")
    lauf = subprocess.run([*CC, *map(str, befehl), "-o", str(neben)], capture_output=True, text=True)
    if lauf.returncode == 0:
        neben.replace(ziel)
    return lauf


def baue_gegner():
    """Übersetzt das Gegnerprogramm für den Mac, je Inhalt der Quellen einmal. Fehlende oder kaputte Spiele bleiben draußen."""
    quellen = sorted((WURZEL / "backend/gegner").glob("*.[ch]"))
    inhalt = hashlib.sha256()
    for q in quellen:
        inhalt.update(q.name.encode() + q.read_bytes())
    ziel = WURZEL / ".werkzeuge/tests/gegner" / inhalt.hexdigest()[:16]
    if ziel.exists():
        return ziel
    ordner = WURZEL / "backend/gegner"
    teile, ohne = [], []
    for art in ("offizier", "sechs", "skat", "doko"):
        teil = ziel.with_name(f"{ziel.name}-{art}.o")
        lauf = (ordner / f"{art}.c").exists() and uebersetze(teil, ["-O2", "-c", ordner / f"{art}.c"])
        if lauf and lauf.returncode == 0:
            teile.append(teil)
        else:
            ohne.append(f"-DOHNE_{art.upper()}")
            if lauf:
                print(f"{art}.c fehlt im Gegnerprogramm:\n{lauf.stderr}", file=sys.stderr)
    lauf = uebersetze(ziel, ["-O2", *ohne, ordner / "gegner.c", *teile])
    if lauf.returncode:
        raise RuntimeError(lauf.stderr)
    return ziel


def baue_hintergrund(ziel):
    """Übersetzt backend/entry.c für den Mac (Datagramm-Socket statt SEQPACKET); daneben liegt "gegner"."""
    lauf = uebersetze(ziel, ["-O1", "-g", "-DTEST_FD", WURZEL / "backend/entry.c"])
    if lauf.returncode:
        raise RuntimeError(lauf.stderr)
    shutil.copy(baue_gegner(), ziel.with_name("gegner"))
    return ziel


class AppLoad(QObject):
    """Nachbau des QML-Typs aus rm-appload: gleiche Eigenschaften, gleiches Paketformat."""

    messageReceived = Signal(int, str)
    applicationIDChanged = Signal()
    hintergrund = None  # Pfad des übersetzten Programms
    umgebung = {}
    aktiv = None

    def __init__(self, parent=None):
        super().__init__(parent)
        self._id = ""
        self._kanal = None
        self._prozess = None

    def _lese_id(self):
        return self._id

    def _setze_id(self, wert):
        self._id = wert
        self._starte()

    applicationID = Property(str, _lese_id, _setze_id, notify=applicationIDChanged)

    def _starte(self):
        hier, dort = socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)
        for s in (hier, dort):
            for art in (socket.SO_SNDBUF, socket.SO_RCVBUF):
                s.setsockopt(socket.SOL_SOCKET, art, 1 << 20)
        self._prozess = subprocess.Popen([str(self.hintergrund), f"fd:{dort.fileno()}"], pass_fds=[dort.fileno()],
                                         env={**os.environ, **self.umgebung})
        dort.close()
        self._kanal = hier
        self._kopf = None
        self._melder = QSocketNotifier(hier.fileno(), QSocketNotifier.Read, self)
        self._melder.activated.connect(self._empfange)
        AppLoad.aktiv = self
        self._sende(-2, "1")

    def _sende(self, typ, inhalt):
        daten = inhalt.encode()
        self._kanal.send(struct.pack("=ii", typ, len(daten)))
        self._kanal.send(daten)

    def _empfange(self):
        paket = self._kanal.recv(1 << 20)
        if self._kopf is None:
            if len(paket) != 8:
                raise RuntimeError(f"Kopf mit {len(paket)} Bytes")
            self._kopf = struct.unpack("=ii", paket)
            if self._kopf[1] <= 0:
                raise RuntimeError("Hintergrundprogramm sendet eine leere Nachricht")
            return
        (typ, laenge), self._kopf = self._kopf, None
        if len(paket) != laenge or laenge >= 32768:
            raise RuntimeError(f"Nachricht {typ}: {len(paket)} statt {laenge} Bytes")
        self.messageReceived.emit(typ, paket.decode())

    @Slot(int, str)
    def sendMessage(self, typ, inhalt):
        if self._prozess:   # nach dem Schließen laufen die Uhren der Oberfläche noch kurz weiter
            self._sende(typ, inhalt)

    @Slot()
    def terminate(self):
        raise RuntimeError("terminate() bringt die Tablet-Oberfläche zum Absturz")

    def beende(self):
        if self._prozess is None:
            return
        self._melder.setEnabled(False)
        try:
            self._sende(-3, "0")
            self._sende(-1, "close")
            self._prozess.wait(5)
        except (OSError, subprocess.TimeoutExpired):
            self._prozess.kill()
        self._kanal.close()
        self._prozess = None


class Vorschau:
    """Eine laufende App mit Hilfen zum Antippen, Warten und Fotografieren."""

    app = None

    def __init__(self, daten=None, rcc=None, sichtbar=False, pfade=(), umfeld=None, gegner=None, sprache="de"):
        """pfade: weitere Ordner mit QML-Modulen; umfeld: Namen, die wie in der Tablet-Oberfläche überall gelten;
        gegner: Programm anstelle des echten Computergegners; sprache: die des Tablets, zählt nur beim ersten Start."""
        QLocale.setDefault(QLocale(sprache))
        if Vorschau.app is None:
            if not sichtbar:
                os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
            Vorschau.app = QGuiApplication(["remarcards"])
            qmlRegisterType(AppLoad, "net.asivery.AppLoad", 1, 0, "AppLoad")
        self.temp = Path(tempfile.mkdtemp(prefix="remarcards-"))
        os.mkfifo(self.temp / "tasten")     # steht für die Einschalttaste
        self._tasten = os.open(self.temp / "tasten", os.O_RDWR)
        AppLoad.hintergrund = baue_hintergrund(self.temp / "entry")
        if gegner:
            shutil.copy(gegner, self.temp / "gegner")
        AppLoad.umgebung = {"KARTEN_TASTEN": str(self.temp / "tasten"), "KARTEN_DATEN": str(daten or self.temp / "daten")}
        self.meldungen = []
        qInstallMessageHandler(self._meldung)

        self.fenster = QQuickView()
        for pfad in (WURZEL / "werkzeuge/ersatz", *pfade):
            self.fenster.engine().addImportPath(str(pfad))
        for name, wert in (umfeld or {}).items():
            self.fenster.rootContext().setContextProperty(name, wert)
        self.fenster.setResizeMode(QQuickView.SizeRootObjectToView)
        self.fenster.resize(BREITE, HOEHE)
        if rcc:
            # AppLoad hängt die Ressourcen unter einem zufälligen Präfix ein.
            praefix = "/" + "".join(random.choices(string.ascii_lowercase, k=10))
            if not QResource.registerResource(str(rcc), praefix):
                raise RuntimeError("resources.rcc lässt sich nicht laden")
            self.fenster.setSource(QUrl(f"qrc:{praefix}/ui/Main.qml"))
        else:
            self.fenster.setSource(QUrl.fromLocalFile(str(WURZEL / "app/ui/Main.qml")))
        if self.fenster.status() != QQuickView.Ready:
            raise RuntimeError("\n".join(str(f.toString()) for f in self.fenster.errors()))
        self.geschlossen = False
        self.wurzel.close.connect(self._geschlossen)
        self.fenster.show()
        self.warte(0.1)

    def _meldung(self, art, ort, text):
        if text.startswith("Populating font family aliases"):   # nur am Mac
            return
        self.meldungen.append(text)
        print("QML:", text, file=sys.stderr)

    def _geschlossen(self):
        """Die App hat sich selbst geschlossen: Wie AppLoad die Oberfläche sofort abräumen."""
        self.geschlossen = True
        AppLoad.aktiv.beende()
        self.fenster.setSource(QUrl())

    @property
    def wurzel(self):
        return self.fenster.rootObject()

    def warte(self, sekunden):
        ende = time.monotonic() + sekunden
        while time.monotonic() < ende:
            self.app.processEvents()
            time.sleep(0.005)

    def warte_bis(self, bedingung, sekunden=15, was=""):
        ende = time.monotonic() + sekunden
        while time.monotonic() < ende:
            self.app.processEvents()
            if bedingung():
                return
            time.sleep(0.005)
        raise AssertionError(f"Zeit abgelaufen: {was or bedingung}")

    def warte_bereit(self):
        """Bis die gespeicherte Runde geladen ist und die Startseite steht."""
        self.warte_bis(lambda: self.js("zustand.bereit"), 5, "bereit")
        self.warte(0.03)

    def sichtbare(self):
        """Alle sichtbaren Elemente, von hinten nach vorn."""
        def durch(teil):
            if teil.isVisible():
                yield teil
                for kind in teil.childItems():
                    yield from durch(kind)
        return list(durch(self.wurzel))

    def suche(self, name):
        """Sichtbares Element mit diesem objectName oder None."""
        return next((t for t in self.sichtbare() if t.objectName() == name), None)

    def js(self, ausdruck, teil=None):
        """Wertet JavaScript in einem Element aus, sonst in der Wurzel."""
        teil = teil or self.wurzel
        lauf = QQmlExpression(QQmlEngine.contextForObject(teil), teil, ausdruck)
        wert = lauf.evaluate()
        if lauf.hasError():
            raise AssertionError(lauf.error().toString())
        wert = wert[0] if isinstance(wert, tuple) else wert
        return wert.toVariant() if isinstance(wert, QJSValue) else wert

    def text(self, name):
        """Text eines sichtbaren Elements, sonst None."""
        teil = self.suche(name)
        return teil.property("text") if teil else None

    def mitte(self, name):
        teil = self.suche(name)
        if teil is None:
            raise AssertionError(f"„{name}“ ist nicht zu sehen")
        punkt = teil.mapToScene(QPointF(teil.width() / 2, teil.height() / 2))
        if not (0 <= punkt.x() < BREITE and 0 <= punkt.y() < HOEHE):
            raise AssertionError(f"„{name}“ liegt außerhalb des Bildschirms: {punkt}")
        return punkt

    def druecke(self, punkt):
        self._maus(QEvent.MouseButtonPress, punkt, Qt.LeftButton)

    def lasse(self, punkt):
        self._maus(QEvent.MouseButtonRelease, punkt, Qt.NoButton)

    def _maus(self, art, punkt, knopf):
        self.app.sendEvent(self.fenster, QMouseEvent(art, punkt, punkt, Qt.LeftButton, knopf, Qt.NoModifier))

    def ohne_sperre(self):
        """Überspringt die kurze Sperre nach einem Seitenwechsel, damit Tests nicht warten müssen."""
        ruhe = self.wurzel.findChild(QObject, "ruhe")
        if ruhe.property("running"):
            ruhe.setProperty("running", False)
            self.warte(0.03)    # neue Seite einmal zeichnen, sonst liegen die Knöpfe noch nicht richtig

    def tippe(self, ziel, y=None, doppelt=False, pause=0.05):
        """Tippt auf einen Punkt (x, y) oder die Mitte des Elements mit diesem objectName.

        doppelt=True tippt gleich danach noch einmal auf dieselbe Stelle, egal was dort inzwischen liegt."""
        self.ohne_sperre()
        punkt = self.mitte(ziel) if y is None else QPointF(ziel, y)
        for _ in range(2 if doppelt else 1):
            self.druecke(punkt)
            self.lasse(punkt)
            self.warte(pause)

    def taste(self, art=1, nummer=116, wert=1):
        """Ein Ereignis der Einschalttaste, wie es der Kernel meldet; art 5, nummer 0 ist die Klapphülle."""
        os.write(self._tasten, struct.pack("=qqHHi", 0, 0, art, nummer, wert))

    def bild(self):
        self.warte(0.05)
        return self.fenster.grabWindow()

    def foto(self, datei):
        self.bild().save(str(datei))

    def schliesse(self):
        if AppLoad.aktiv:
            AppLoad.aktiv.beende()
        self.fenster.close()
        self.fenster.deleteLater()
        self.warte(0.05)
        os.close(self._tasten)
        qInstallMessageHandler(None)
        shutil.rmtree(self.temp, ignore_errors=True)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--daten", default=str(WURZEL / ".werkzeuge/vorschau-daten"))
    p.add_argument("--rcc")
    p.add_argument("--sprache", default="de")
    a = p.parse_args()
    v = Vorschau(daten=a.daten, rcc=a.rcc, sichtbar=True, sprache=a.sprache)
    schirm = v.app.primaryScreen().availableGeometry()
    faktor = min(1, schirm.height() * 0.92 / HOEHE)
    v.fenster.setResizeMode(QQuickView.SizeViewToRootObject)
    v.wurzel.setTransformOrigin(v.wurzel.TransformOrigin.TopLeft)
    v.wurzel.setScale(faktor)
    v.fenster.setTitle("reMarcards – Vorschau")
    v.fenster.resize(int(BREITE * faktor), int(HOEHE * faktor))
    v.wurzel.close.connect(v.app.quit)
    v.app.exec()
    v.schliesse()


if __name__ == "__main__":
    main()
