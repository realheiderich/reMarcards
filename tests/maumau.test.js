"use strict";
// Mau-Mau: Prüffälle U1 bis U28 (Seite: maumau_ui_test.py), Zufallsspiele, Zwillingstest, Computerspieler.
const test = require("node:test");
const { deepStrictEqual, strictEqual, ok } = require("node:assert");
const { lade } = require("./lade.js");
const Karten = lade("karten"), Spiele = lade("spiele"), Tisch = lade("tisch"), Spieler = lade("maumau_spieler"), Runde = lade("runde");

const gleich = (a, b, was) => deepStrictEqual(JSON.parse(JSON.stringify(a)), b, was);
const w = t => t ? t.split(" ") : [];
const AN = { siebenWeiter: true, bubeAufBube: false }, BB = { siebenWeiter: true, bubeAufBube: true };
const AUS = { siebenWeiter: false, bubeAufBube: false }, REGELN = [AN, BB, AUS, { siebenWeiter: false, bubeAufBube: true }];
const BLATT = () => Array.from(Spiele.SPIELE.maumau.blatt());

function zufallAus(stand) {
  return () => Karten.zahl(stand = Karten.weiter(stand));
}

// Platz 0 ist dran; letzte Karte der Ablage liegt oben, erste des Stapels wird zuerst gezogen
function lage(haende, ablage, stapel, mehr, regeln = AN) {
  const n = haende.length;
  return Object.assign(Spiele.neu("maumau", BLATT(), n - 1, regeln, n), { hand: haende.map(w), ablage: w(ablage), stapel: w(stapel) }, mehr);
}
const darf = z => Array.from(Spiele.sicht(z, z.amZug).erlaubt, t => t.replace("spiele ", "")).sort().join();
const tue = (z, ...l) => l.reduce((y, t) => { const x = Spiele.handle(y, y.amZug, t); ok(x, t + " ist erlaubt"); return x; }, z);
const wuensche = k => ["h", "k", "o", "p"].map(f => k + " " + f).join();

test("U1 Geben zu dritt", () => {
  const z = Spiele.neu("maumau", BLATT(), 0, AN, 3);
  gleich(z.hand, [w("kK k9 pA pD p8"), w("kA kD k8 pZ pB"), w("kZ kB k7 pK p9")]);
  gleich([z.ablage, z.amZug, z.stapel.length, z.strafe], [["p7"], 1, 16, 0]);
  strictEqual(darf(z), wuensche("pB") + ",pZ,ziehe");
});

test("U2, U3 Startkarte Acht und Bube", () => {
  const d = BLATT(), i = d.indexOf("p8");
  [d[10], d[i]] = [d[i], d[10]];
  const z = Spiele.neu("maumau", d, 0, AN, 2);
  gleich([z.ablage[0], z.amZug, z.phase], ["p8", 1, "zug"]);
  const h = ["hA kB p9", "kA"];
  strictEqual(darf(lage(h, "hB", "o9")), "hA,ziehe");
  strictEqual(darf(lage(h, "hB", "o9", {}, BB)), "hA," + wuensche("kB") + ",ziehe");
});

test("U4, U5 Farbe, Wert, Bube, Wunsch", () => {
  strictEqual(darf(lage(["h9 pK kB oA", "kA"], "hK", "o9")), "h9," + wuensche("kB") + ",pK,ziehe");
  strictEqual(darf(tue(lage(["hB kA", "hA p9 kB"], "h7", "o9"), "spiele hB p")), "p9,ziehe");
  strictEqual(darf(tue(lage(["hB kA", "hA p9 kB"], "h7", "o9", {}, BB), "spiele hB p")), wuensche("kB") + ",p9,ziehe");
});

test("U6 bis U8 Siebenen", () => {
  let z = tue(lage(["k7 kA", "p7 oA", "kB pZ hZ"], "k9", "o9 oZ oK oD h9"), "spiele k7");
  strictEqual(darf(z), "p7,ziehe");
  z = tue(z, "spiele p7");
  gleich([z.strafe, z.amZug, darf(z)], [4, 2, "ziehe"]);
  z = tue(z, "ziehe");
  gleich([z.hand[2].length, z.strafe, z.phase, darf(z)], [7, 0, "bezahlt", "weiter"]);
  z = tue(z, "weiter");
  gleich([z.amZug, darf(z)], [0, "ziehe"]);

  z = tue(lage(["k7 h7 kA", "p7 o7 pA"], "k9", "k8 p8 h8 o8 kZ pZ hZ oZ oK"), "spiele k7", "spiele p7", "spiele h7", "spiele o7");
  gleich([z.strafe, darf(z)], [8, "ziehe"]);
  z = tue(z, "ziehe", "weiter");
  gleich([z.hand[0].length, z.stapel.length, z.amZug, z.strafe], [9, 1, 1, 0]);

  z = tue(lage(["k7 kA", "hZ", "p7 k9 oB hD"], "k9", "o9 oZ oK"), "spiele k7", "ziehe", "weiter");
  strictEqual(darf(z), "k9," + wuensche("oB") + ",p7,ziehe");
  strictEqual(tue(z, "spiele p7").strafe, 2);
});

test("U9 bis U11 Stapel leer", () => {
  let z = tue(lage(["hA", "oA"], "kZ hD oK k7", "k9", { strafe: 4 }), "ziehe");
  gleich([z.hand[0].slice(0, 2), z.hand[0].slice(2).sort(), z.stapel, z.ablage], [["hA", "k9"], ["hD", "kZ", "oK"], [], ["k7"]]);
  gleich(z.verlauf, ["-1 mische", "0 ziehe 4"]);
  z = tue(lage(["hA", "oA"], "p7 k7", "k9", { strafe: 4 }), "ziehe");
  gleich([z.hand[0], z.strafe, z.phase], [["hA", "k9", "p7"], 0, "bezahlt"]);

  z = tue(lage(["hA", "oA", "hD"], "k9", ""), "ziehe");
  gleich([z.amZug, z.phase], [1, "zug"]);
  z = tue(z, "ziehe");
  strictEqual(Spiele.ergebnis(z), null);
  gleich(Spiele.ergebnis(tue(z, "ziehe")), { sieger: [], punkte: [0, 0, 0], rechnung: [] });
  z = tue(lage(["hA", "k7 oA", "hD"], "k9", ""), "ziehe", "spiele k7", "ziehe");
  gleich([z.hand[2], z.phase, z.ohne], [["hD", "k9"], "bezahlt", 0]);
});

test("U12, U13 Acht", () => {
  for (const n of [3, 4]) {
    const z = tue(lage(["k8 kA", "hA", "oA", "pA"].slice(0, n), "k9", "o9"), "spiele k8");
    gleich([z.amZug, z.verlauf], [2, ["0 spiele k8", "1 aus"]]);
  }
  const z = tue(lage(["k8 p8 pA hD", "hA"], "k9", "o9"), "spiele k8", "spiele p8");
  gleich([z.amZug, z.phase, darf(z)], [0, "zug", "pA,ziehe"]);
});

test("U14 letzte Karte Sieben, Acht, Bube", () => {
  for (const k of ["k7", "k8", "kB"]) for (const regeln of [AN, AUS]) {
    const vor = lage([k, "hA"], "k9", "o9 oZ", {}, regeln);
    strictEqual(darf(vor), k + ",ziehe");
    const z = tue(vor, "spiele " + k);
    gleich([z.sieger, z.amZug, z.hand[1].length, z.strafe, Spiele.ergebnis(z).punkte], [0, -1, 1, 0, [1, 0]]);
  }
  strictEqual(Spiele.handle(lage(["kB", "hA"], "k9", "o9"), 0, "spiele kB h"), null);
});

test("U15, U16, U19, U20 Ziehen", () => {
  strictEqual(darf(tue(lage(["h9 kA", "hA"], "kK", "k9 oZ"), "ziehe")), "k9,weiter");
  strictEqual(darf(tue(lage(["h9", "hA"], "kK", "oB oZ"), "ziehe")), wuensche("oB") + ",weiter");
  let z = tue(lage(["h9", "hA"], "kK", "oZ o9"), "ziehe");
  gleich([darf(z), z.amZug, Spiele.sicht(z, 1).neu, Spiele.sicht(z, -1).hand], ["weiter", 0, [], []]);
  z = tue(lage(["k9 pB", "hA"], "kK", "oZ o9"), "ziehe", "weiter");
  gleich([z.amZug, z.hand[0].length], [1, 3]);
  strictEqual(Spiele.handle(lage(["kB kA", "hA"], "k7", "oZ o9", { strafe: 2 }), 0, "spiele kB h"), null);
});

test("U17, U28 Sieben nicht weitergeben", () => {
  let z = tue(lage(["k7 kA", "h7", "oA"], "k9", "o9 oZ oK", {}, AUS), "spiele k7");
  gleich([z.amZug, z.hand[1], z.neu[1], z.strafe, z.verlauf], [2, ["h7", "o9", "oZ"], ["o9", "oZ"], 0, ["0 spiele k7", "1 ziehe 2"]]);
  strictEqual(tue(lage(["k7 kA", "h7"], "k9", "o9 oZ oK", {}, AUS), "spiele k7").amZug, 0);
  z = tue(lage(["k7 kD kA", "h7", "oA k9"], "k9", "p9 k8 oZ oK", {}, AUS), "spiele k7", "spiele k9", "spiele kD", "ziehe");
  gleich([z.amZug, darf(z), z.neu[1], Spiele.sicht(z, 1).neu], [1, "weiter", ["p9", "k8", "oZ"], ["p9", "k8", "oZ"]]);
  gleich(tue(z, "weiter").neu[1], []);
});

test("U18 letzte Stapelkarte gezogen", () => {
  const z = tue(lage(["h9", "hA"], "kK oD hB", "oZ", { wunsch: "p" }), "ziehe");
  gleich([z.stapel.slice().sort(), z.ablage, z.wunsch, darf(z)], [["kK", "oD"], ["hB"], "p", "weiter"]);
});

test("U21 alle ziehen nur", () => {
  for (const [n, zahl] of [[2, 44], [3, 35], [4, 26]]) {
    let z = Spiele.neu("maumau", BLATT(), 0, AN, n), i = 0;
    for (; z.phase !== "ende"; i++) z = tue(z, z.phase === "gezogen" ? "weiter" : "ziehe");
    gleich([i, Spiele.ergebnis(z).sieger], [zahl, []]);
  }
});

test("U22, U23 Decken", () => {
  const mensch = { name: "A" }, computer = { stufe: "computer" };
  const spiele = (n, regeln, text, plaetze, blatt) => {      // Platz 0 beginnt mit den Karten aus "blatt"
    const rest = BLATT().filter(k => blatt.indexOf(k) < 0 && k !== "kA"), folge = [];
    for (let i = 0; i < 5 * n; i++) folge.push(i % n === 0 ? blatt[i / n] : rest.pop());
    const t = Tisch.neu("maumau", { karten: folge.concat("kA", rest).join(""), geber: n - 1, handlungen: [] }, plaetze, regeln);
    ok(t.deckeAuf());
    ok(t.handle(text));
    return t;
  };
  const blatt = w("k8 k7 k9 kK h9"), zwei = [mensch, mensch];
  strictEqual(spiele(2, AN, "spiele k8", zwei, blatt).sicht().platz, 0, "nach der Acht zu zweit offen");
  strictEqual(spiele(2, AUS, "spiele k7", zwei, blatt).sicht().platz, 0);
  strictEqual(spiele(2, AN, "spiele k7", zwei, blatt).sicht().platz, -1);
  strictEqual(spiele(2, AN, "spiele k9", zwei, blatt).sicht().platz, -1);
  strictEqual(spiele(3, AN, "spiele k8", [mensch, mensch, mensch], blatt).sicht().platz, -1);
  const vier = [mensch, computer, mensch, computer];
  for (const texte of [["spiele k9"], ["ziehe", "weiter"]]) {
    const t = spiele(4, AN, texte[0], vier, blatt);
    if (texte[1]) ok(t.handle(texte[1]));
    gleich([t.sicht().platz, t.auftrag().platz], [-1, 1]);
  }
});

// Meist nicht freiwillig ziehen: Rein zufällige Spiele dauern sehr lange.
function waehle(erlaubt, zufall) {
  const legen = Array.from(erlaubt).filter(t => t.startsWith("spiele")), l = legen.length && zufall() < 0.8 ? legen : erlaubt;
  return l[Math.floor(zufall() * l.length)];
}

function spiel(n, regeln, zufall, jede, waehler = waehle) {
  const karten = Array.from(Spiele.mische("maumau", regeln, zufall)), geber = Math.floor(zufall() * n), handlungen = [];
  let z = Spiele.neu("maumau", karten, geber, regeln, n);
  while (z.phase !== "ende") {
    const s = Spiele.sicht(z, z.amZug), t = waehler(s.erlaubt, zufall, s);
    ok(t);
    if (jede) jede(z, t);
    handlungen.push(z.amZug + " " + t);
    z = Spiele.handle(z, z.amZug, t);
  }
  return { z, spiel: { karten: karten.join(""), geber, handlungen } };
}

test("Dauerprüfung: 3.000 Zufallsspiele", () => {
  const zufall = zufallAus(5);
  for (let i = 0; i < 3000; i++) {
    const n = 2 + i % 3, regeln = REGELN[i % 4], genau = i < 600;
    const e = spiel(n, regeln, zufall, genau && ((z, t) => {
      const da = [].concat(z.ablage, z.stapel, ...z.hand);
      strictEqual(da.slice().sort().join(), BLATT().sort().join(), "Karten vollzählig");
      ok(z.stapel.length || z.ablage.length === 1);
      for (let q = -1; q < n; q++) if (q !== z.amZug) strictEqual(Spiele.handle(z, q, t), null);
      const vorher = JSON.stringify(z);
      ok(Spiele.handle(z, z.amZug, t));
      strictEqual(JSON.stringify(z), vorher, "alter Zustand unverändert");
    }));
    if (!genau) continue;
    const t = Tisch.neu("maumau", e.spiel, Array(n).fill({ name: "A" }), regeln);
    ok(t.heil);
    strictEqual(JSON.stringify(t.ergebnis()), JSON.stringify(Spiele.ergebnis(e.z)), "Nachspielen ergibt dasselbe");
  }
});

// ---------- Geheimhaltung ----------

// Was Platz v (oder der Tisch, -1) je offen gesehen haben kann, unabhängig von sicht()
function kennt(z, v) {
  const alle = v < 0 ? [] : z.hand[v].slice();
  z.verlauf.forEach(t => { if (t.includes("spiele")) alle.push(t.split(" ")[2]); });
  return new Set(alle.concat(z.ablage));
}

// Fremde Hände, Stapel und Mischfolge neu; alles andere bleibt.
function zwilling(z, v, zufall) {
  const y = JSON.parse(JSON.stringify(z)), topf = Array.from(Karten.mische([].concat(z.stapel, ...z.hand.filter((h, p) => p !== v)), zufall));
  y.hand = z.hand.map((h, p) => p === v ? h : topf.splice(0, h.length));
  y.neu = z.neu.map((h, p) => p === v ? h : y.hand[p].slice(0, h.length));
  y.stapel = topf;
  y.misch = Math.floor(zufall() * 1e9);
  return y;
}

function pruefe(z, zufall, zeige) {
  for (let v = -1; v < z.hand.length; v++) {
    const text = JSON.stringify(zeige(z, v)), darfSehen = kennt(z, v);
    for (const k of text.match(/"[kpho][AZKDB987]"/g) || []) ok(darfSehen.has(k.slice(1, 3)), `Platz ${v} sieht ${k}`);
    strictEqual(JSON.stringify(zeige(zwilling(z, v, zufall), v)), text);
  }
}

test("Zwillingstest nach jeder Handlung, auch in ende (U27)", () => {
  const zufall = zufallAus(8);
  for (let i = 0; i < 400; i++) pruefe(spiel(2 + i % 3, REGELN[i % 4], zufall, z => pruefe(z, zufall, Spiele.sicht)).z, zufall, Spiele.sicht);
});

test("Eingebaute Lecks fallen auf", () => {
  const lecks = {
    "gezogene Karte passt": z => z.phase === "gezogen" && Spiele.sicht(z, z.amZug).erlaubt.length > 1,
    "Zahl der passenden Karten": z => z.amZug >= 0 && Spiele.sicht(z, z.amZug).erlaubt.length,
    "hat eine Sieben": z => z.strafe > 0 && z.hand[z.amZug].some(k => k[1] === "7"),
    "nächste Karte im Stapel": z => z.stapel[0],
    "Stand der Mischfolge": z => z.misch,
    "wessen neue Karten": z => z.neu,
    "Resthände am Ende": z => z.phase === "ende" && z.hand
  };
  for (const was in lecks) {
    const zufall = zufallAus(9), zeige = (z, v) => Object.assign(Spiele.sicht(z, v), { leck: lecks[was](z) });
    let gefunden = false;
    for (let i = 0; i < 100 && !gefunden; i++) {
      try {
        pruefe(spiel(2 + i % 3, AN, zufall, z => pruefe(z, zufall, zeige)).z, zufall, zeige);
      } catch (e) {
        if (e.code !== "ERR_ASSERTION") throw e;
        gefunden = true;
      }
    }
    ok(gefunden, was);
  }
});

// ---------- Computer und Runde ----------

test("Der Computer spielt nur Erlaubtes, gewinnt gegen Zufall und legt den Buben zuletzt", () => {
  const zufall = zufallAus(10);
  let siege = 0;
  for (let i = 0; i < 1000; i++) {
    const n = 2 + i % 3, e = spiel(n, REGELN[i % 4], zufall, null, (erlaubt, r, s) => {
      if (s.platz !== 0) return waehle(erlaubt, r);
      const t = Spieler.zug(s, r);
      ok(erlaubt.indexOf(t) >= 0, t);
      return t;
    });
    if (n === 2 && e.z.sieger === 0) siege++;
  }
  ok(siege > 220, `zu zweit ${siege} von 334`);
  const zug = z => Spieler.zug(Spiele.sicht(z, 0), () => 0);
  strictEqual(zug(lage(["kB kA hD", "hA hK hZ"], "k9", "o9")), "spiele kA");
  strictEqual(zug(lage(["kB hD h9", "hA hK hZ"], "k9", "o9")), "spiele h9");
  strictEqual(zug(lage(["kB hD hZ", "hA hK h9"], "k9", "o9")), "spiele kB h", "lieber den Buben als ziehen, eigene Farbe wünschen");
  strictEqual(zug(lage(["k7 kA hD", "hA hK", "oA oK oZ"], "k9", "o9")), "spiele k7", "der Nächste ist fast fertig");
  strictEqual(zug(lage(["k7 kA hD", "hA hK hZ", "oA oK oZ"], "k9", "o9")), "spiele kA");
  strictEqual(zug(lage(["hD", "hA"], "k9", "o9")), "ziehe");
  strictEqual(zug(lage(["kB", "hA"], "k9", "o9")), "spiele kB");
});

test("Runde: Geber reihum, Punkte je Sieg, Ende nur auf Wunsch", () => {
  const zufall = zufallAus(11), plaetze = [{ name: "A" }, { stufe: "computer" }, { name: "B" }];
  let r = Runde.neu(1, "maumau", AN, plaetze, zufall);
  for (let i = 0; i < 5; i++) {
    const e = { sieger: [i % 3], punkte: [0, 1, 2].map(p => p === i % 3 ? 1 : 0) }, geber = r.spiel.geber;
    ok(!Runde.zuEnde(r, e) && Runde.beenden(r, e));
    r = Runde.weiter(r, e, zufall);
    strictEqual(r.spiel.geber, (geber + 1) % 3);
    ok(Runde.gueltig(JSON.parse(JSON.stringify(r))));
  }
  gleich(Runde.summen(r, null), [2, 2, 1]);
  strictEqual(Runde.gueltig(Object.assign({}, r, { regeln: {} })), null, "Schalter fehlen");
});
