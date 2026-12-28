"""Gemeinsames der Skat-Oberflächentests; sie sind geteilt, damit jeder kurz läuft."""
import hashlib
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hilfe  # noqa: E402

BLATT = [f + w for f in "kpho" for w in "AZKDB987"]
ARTEN = {"k": "Kreuz", "p": "Pik", "h": "Herz", "o": "Karo", "g": "Grand", "n": "Null"}


def gib(folge, geber):
    """Eigenständig gegeben: je 3, 2 in den Skat, je 4, je 3, ab Vorhand."""
    haende, i, skat = [[], [], []], 0, []
    for runde, n in enumerate([3, 4, 3]):
        for j in (1, 2, 3):
            haende[(geber + j) % 3] += folge[i:i + n]
            i += n
        if runde == 0:
            skat, i = folge[i:i + 2], i + 2
    return haende, skat


def mit_blatt(vorhand, skat="", geber=2):
    """Kartenfolge, bei der Vorhand diese zehn Karten bekommt."""
    eigen, skat = vorhand.split(), skat.split()
    rest = [k for k in BLATT if k not in eigen + skat]
    skat += [rest.pop() for _ in range(2 - len(skat))]
    haende = [eigen, rest[:10], rest[10:]]
    folge = []
    for runde, (von, bis) in enumerate([(0, 3), (3, 7), (7, 10)]):
        for h in haende:
            folge += h[von:bis]
        if runde == 0:
            folge += skat
    return {"karten": "".join(folge), "geber": geber, "handlungen": []}


class Basis(hilfe.Basis):
    def spiel_beginnen(self, plaetze, spiel=None):
        self.beginne("skat", plaetze, {}, spiel)

    def neustart(self):
        self.oeffne()
        if self.v.js("zustand.menschen.length") > 1:
            self.assertEqual(self.sicht()["platz"], -1, "Neustart gedeckt")
        self.v.tippe("start-weiterspielen")

    def warte_auf(self, name, sekunden=10):
        """Wartet auf das Element; hält dabei den Streifen, wenn das Tablet weitergehen muss."""
        for _ in range(int(sekunden / 0.02)):
            if self.v.suche(name):
                return
            if self.v.suche("streifen"):
                self.pruefe_geheim()
                self.decke_auf()
            else:
                self.v.warte(0.02)
        self.fail(f"{name} erscheint nicht; {self.sicht()}")

    def tippe(self, name, **mehr):
        self.warte_auf(name)
        self.v.tippe(name, pause=0.01, **mehr)

    def handlungen(self):
        return [h.split() for h in self.datei()["spiel"]["handlungen"]]

    def geben(self):
        s = self.datei()["spiel"]
        return gib([s["karten"][i:i + 2] for i in range(0, 64, 2)], s["geber"])

    def bekannt(self):
        """Was der mit dem offenen Blatt sehen darf, allein aus Kartenfolge und Handlungen: (in Karten, in der Sicht)."""
        haende, skat = self.geben()
        s, gespielt, gedrueckt, allein, ouvert, nahm = self.sicht(), [], [], -1, False, False
        for h in self.handlungen():
            platz, was = int(h[0]), h[1]
            if was in ("nimm", "hand"):
                allein, nahm = platz, was == "nimm"
                if nahm:
                    haende[platz] += skat
            elif was == "druecke":
                gedrueckt = h[2:]
                haende[platz] = [k for k in haende[platz] if k not in gedrueckt]
            elif was == "sage":
                ouvert = "ouvert" in h
            elif was == "spiele":
                haende[platz].remove(h[2])
                gespielt.append(h[2])
        eigen = set(haende[s["platz"]]) if s["platz"] >= 0 else set()
        offen = set(haende[allein]) if ouvert else set()
        sichtbar = eigen | offen | set(s["stich"]) | set(s["letzter"])
        wissen = eigen | offen | set(gespielt) | (set(gedrueckt) if nahm and s["platz"] == allein else set())
        return sichtbar, wissen

    def pruefe_geheim(self):
        if self.v.js("zustand.ergebnis !== null"):
            return
        sichtbar, wissen = self.bekannt()
        self.assertLessEqual(self.bilder() - {"x"}, sichtbar, "fremde Karte im Bild")
        text = self.v.js("JSON.stringify(zustand.sicht)")
        self.assertEqual([k for k in set(BLATT) - wissen if f'"{k}"' in text or f" {k}" in text], [], "fremde Karte in der Sicht")

    # ---------- Züge ----------

    def reize(self, wert):
        self.warte_auf("bieten")
        while self.v.text("bieten") != str(wert):
            self.tippe("gebot-mehr")
        self.tippe("bieten")

    def passe(self):
        self.tippe("passe")
        self.tippe("passe-ja")

    def vorhand_spielt(self):
        """Mittelhand und Hinterhand passen, Vorhand spielt für 18."""
        for _ in range(3):
            self.warte_auf("passe")
            if self.v.suche("spielen18"):
                break
            self.passe()
        self.tippe("spielen18")

    def druecke(self, karten=None):
        self.warte_auf("gedrueckt")
        hand = self.sicht()["hand"]
        for k in karten or self.zufall.sample(hand, 2):
            self.v.tippe(f"hand-{hand.index(k)}", pause=0.01)
        self.tippe("gedrueckt")

    def sage(self, art, zusatz=None):
        self.tippe(f"art-{art}")
        if zusatz:
            self.tippe(f"zusatz-{zusatz}")
        self.tippe("ansagen")
        self.tippe("ansagen-ja")

    def spiele_karte(self, karte=None):
        s = self.sicht()
        karte = karte or self.zufall.choice([h.split()[1] for h in s["erlaubt"] if h.startswith("spiele")])
        self.v.tippe(f"hand-{s['hand'].index(karte)}", pause=0.01)
        self.v.tippe(f"stich-{len(s['stich'])}", pause=0.01)

    def zug(self):
        """Ein Tipp eines Menschen, was gerade angeboten wird; False, wenn nichts zu tun ist."""
        s, zufall = self.sicht(), self.zufall
        if self.v.suche("streifen"):
            self.assertEqual(s["hand"], [])
            self.pruefe_geheim()
            self.decke_auf()
        elif self.v.suche("fertig"):
            self.pruefe_geheim()
            self.v.tippe("fertig", pause=0.01)
        elif self.v.suche("passe"):
            self.pruefe_geheim()
            anders = [n for n in ("bieten", "ja", "spielen18") if self.v.suche(n)]
            if anders and zufall.random() < 0.6:
                self.v.tippe(anders[0], pause=0.01)
            else:
                self.passe()
        elif self.v.suche("nimm"):
            self.pruefe_geheim()
            if zufall.random() < 0.6:
                self.tippe("nimm")
                self.tippe("nimm-ja")
            else:
                self.tippe("hand")
        elif self.v.suche("gedrueckt"):
            self.pruefe_geheim()
            self.druecke()
        elif self.v.suche("ansagen"):
            arten = [a for a in ARTEN if self.v.suche(f"art-{a}")]
            self.tippe(f"art-{zufall.choice(arten)}")
            zusaetze = [z for z in ("schneider", "schwarz", "ouvert") if self.v.suche(f"zusatz-{z}")]
            if zusaetze and zufall.random() < 0.3:
                self.tippe(f"zusatz-{zufall.choice(zusaetze)}")
            self.pruefe_geheim()
            self.tippe("ansagen")
            self.tippe("ansagen-ja")
        elif s["phase"] == "spiel" and s["platz"] >= 0 and s["platz"] == s["amZug"] and len([e for e in s["erlaubt"] if e.startswith("spiele")]):
            self.pruefe_geheim()
            if "gibauf" in s["erlaubt"] and zufall.random() < 0.02:
                self.tippe("aufgeben")
                self.tippe("aufgeben-ja")
            else:
                self.spiele_karte()
        else:
            return False
        return True

    def spiele_zu_ende(self, neustarts=()):
        phasen, zahl, offen = set(), 0, list(neustarts)
        for _ in range(3000):
            if self.v.suche("weiter"):
                break
            s = self.sicht()
            if offen and s["phase"] in offen and s["phase"] not in phasen:
                phasen.add(s["phase"])
                self.neustart()
            if self.zug():
                zahl += 1
                self.assertLess(zahl, 120)
            else:
                self.v.warte(0.02)
        self.assertIsNotNone(self.v.suche("weiter"), self.sicht())
        self.v.ohne_sperre()
        self.pruefe_ende()

    def pruefe_ende(self):
        e = json.loads(self.v.js("JSON.stringify(zustand.ergebnis)"))
        namen = json.loads(self.v.js("JSON.stringify(zustand.namen)"))
        a, titel = e["allein"], self.v.text("titel")
        if a < 0:
            self.assertEqual(titel, "Eingepasst")
            self.assertEqual(self.bilder(), set())
        else:
            p = e["punkte"][a]
            self.assertEqual(titel, f"{namen[a]} {'gewinnt' if p > 0 else 'verliert'} · {'+' if p > 0 else '−'}{abs(p)}")
        self.assertEqual(self.v.js("zustand.meldung"), "")


class Partien(Basis):
    def partie(self, plaetze, neustarts=(), spiele=2):
        self.spiel_beginnen(plaetze)
        for i in range(spiele):
            self.spiele_zu_ende(neustarts if i == 0 else ())
            self.foto(f"skat-ende-{plaetze.count('mensch')}-{i}")
            self.tippflaechen("Ende")
            if i + 1 < spiele:
                self.tippe("weiter")
