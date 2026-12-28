"use strict";
const test = require("node:test");
const { deepStrictEqual, strictEqual, ok } = require("node:assert");
const { lade } = require("./lade.js");
const Karten = lade("karten"), Spiele = lade("spiele"), Tisch = lade("tisch"), Runde = lade("runde");

const gleich = (a, b, was) => deepStrictEqual(JSON.parse(JSON.stringify(a)), b, was);
const BLATT = () => Array.from(Spiele.SPIELE.offizier.blatt({}));
function zufallAus(saat) {      // mulberry32: jeder Lauf dieselben Spiele
  return () => {
    saat = saat + 0x6D2B79F5 | 0;
    let t = Math.imul(saat ^ saat >>> 15, 1 | saat);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const acht = (...k) => k.concat(Array(8 - k.length).fill(""));

// Lage mitten im Spiel: oben und unten je Platz
function lage(trumpf, oben0, oben1, mehr = {}) {
  const z = Spiele.neu("offizier", BLATT(), 1, {}, 2);
  return Object.assign(z, { phase: "spiel", trumpf, oben: [acht(...oben0), acht(...oben1)], unten: [acht(), acht()], amZug: 0 }, mehr);
}
const karten = z => Array.from(Spiele.sicht(z, z.amZug).erlaubt, h => h.split(" ")[1]);
const spiele = (z, k) => { const n = Spiele.handle(z, z.amZug, "spiele " + k); ok(n, k + " ist erlaubt"); return n; };

test("O1 Geben", () => {
  const z = Spiele.neu("offizier", BLATT(), 1, {}, 2), w = (f, r) => r.split("").map(x => f + x);
  gleich(z.unten, [w("k", "AZKD").concat(w("h", "AZKD")), w("k", "B987").concat(w("h", "B987"))]);
  gleich(z.oben, [w("p", "AZKD").concat(w("o", "AZKD")), w("p", "B987").concat(w("o", "B987"))]);
  strictEqual(z.amZug, 0);
});

test("O2, O3 Bube bedient seine Farbe nicht, Verdecktes zählt nicht, danach wird umgedreht", () => {
  let z = lage("h", ["o7"], ["p8", "oB", "hK"], { unten: [acht("k7"), acht("oA")] });
  z = spiele(z, "o7");
  gleich(karten(z), ["p8", "oB", "hK"]);
  z = spiele(z, "p8");
  gleich([z.augen, z.amZug, z.oben[0][0], z.oben[1][0]], [[0, 0], 0, "k7", "oA"]);
  gleich(z.verlauf.slice(-2), ["0 deckt k7", "1 deckt oA"]);
});

test("O4, O5 Trumpf bedienen", () => {
  let z = spiele(lage("h", ["h7", "k7"], ["oA", "oB", "hK"]), "h7");
  gleich(karten(z), ["oB", "hK"]);
  z = spiele(z, "hK");
  gleich([z.augen, z.amZug, z.oben[1][2]], [[0, 4], 1, ""]);
});

test("O6 bis O12 Wertung", () => {
  const e = (a, b, sa, sb) => Spiele.ergebnis(lage("h", [], [], { phase: "ende", amZug: -1, augen: [a, b], stiche: [sa, sb] }));
  for (const [a, b, sa, sb, punkte, sieger] of [[61, 59, 8, 8, [2, 0], [0]], [59, 61, 8, 8, [0, 2], [1]], [60, 60, 8, 8, [1, 1], []],
    [90, 30, 9, 7, [3, 0], [0]], [89, 31, 9, 7, [2, 0], [0]], [120, 0, 16, 0, [4, 0], [0]], [120, 0, 15, 1, [3, 0], [0]], [28, 92, 4, 12, [0, 3], [1]]]) {
    const r = e(a, b, sa, sb);
    gleich([r.punkte, r.sieger], [punkte, sieger], `${a}:${b}`);
    strictEqual(r.rechnung.reduce((s, x) => s + x[1], 0), Math.max(...punkte));
  }
  strictEqual(Spiele.ergebnis(lage("h", ["h7"], ["h8"])), null);
});

test("O13 bis O16 Grand und Stechen", () => {
  gleich(karten(spiele(lage("g", ["kK"], ["kA", "p7"]), "kK")), ["kA"]);
  gleich(karten(spiele(lage("g", ["oB"], ["kA", "hB"]), "oB")), ["hB"]);
  let z = spiele(lage("h", ["hA", "k7"], ["oB", "kA"]), "hA");
  gleich(karten(z), ["oB"]);
  gleich(spiele(z, "oB").augen, [0, 13]);
  gleich(spiele(spiele(lage("k", ["oB", "k7"], ["pB"]), "oB"), "pB").augen, [0, 4]);
  gleich(spiele(spiele(lage("k", ["pZ", "k7"], ["hA"]), "pZ"), "hA").augen, [21, 0]);    // fremde Farbe sticht nicht
});

test("O17 Bei der Ansage verrät die Sicht nichts", () => {
  const z = Spiele.neu("offizier", BLATT(), 1, {}, 2), x = acht("x", "x", "x", "x");
  for (const p of [0, 1, -1]) {
    const s = Spiele.sicht(z, p);
    gleich([s.oben, s.unten], [[acht("pA", "pZ", "pK", "pD"), acht()], [x, x]]);
  }
});

test("O18 Nicht erlaubt", () => {
  const z = Spiele.neu("offizier", BLATT(), 1, {}, 2);
  for (const [p, h] of [[1, "trumpf k"], [0, "spiele pA"], [0, "trumpf n"], [-1, "trumpf k"], [0, ""]]) strictEqual(Spiele.handle(z, p, h), null, h);
});

// Alles, was niemand wissen kann, wird neu verteilt; die Sicht muss Zeichen für Zeichen gleich bleiben.
function zwilling(z, zufall) {
  const n = JSON.parse(JSON.stringify(z)), orte = [];
  for (const q of [0, 1]) for (let i = 0; i < 8; i++) {
    if (n.unten[q][i]) orte.push([n.unten[q], i]);
    if (n.phase === "trumpf" && n.oben[q][i] && (i > 3 || q === n.geber)) orte.push([n.oben[q], i]);
  }
  const neu = Karten.mische(orte.map(([r, i]) => r[i]), zufall);
  orte.forEach(([r, i], j) => { r[i] = neu[j]; });
  return n;
}

test("Dauerprüfung: 10.000 Zufallsspiele, Zwillingstest nach jeder Handlung", () => {
  const zufall = zufallAus(1);
  let verschieden = 0;
  for (let lauf = 0; lauf < 10000; lauf++) {
    const genau = lauf < 1000, gemischt = Array.from(Spiele.mische("offizier", {}, zufall)), geber = lauf % 2;
    let z = Spiele.neu("offizier", gemischt, geber, {}, 2), n = 0;
    while (z.phase !== "ende") {
      const s = Spiele.sicht(z, z.amZug);
      ok(s.erlaubt.length > 0);
      if (genau) {
        const tausch = zwilling(z, zufall);
        if (JSON.stringify(tausch) !== JSON.stringify(z)) verschieden++;
        for (const p of [0, 1, -1]) strictEqual(JSON.stringify(Spiele.sicht(tausch, p)), JSON.stringify(Spiele.sicht(z, p)));
        strictEqual(JSON.stringify([s.oben, s.unten]), JSON.stringify([Spiele.sicht(z, -1).oben, Spiele.sicht(z, 1 - z.amZug).unten]));
        const da = [].concat(...z.oben, ...z.unten, ...z.gelegt).filter(k => k).sort().join();
        strictEqual(da, BLATT().sort().join(), "keine Karte fehlt oder ist doppelt");
      }
      const vorher = genau ? JSON.stringify(z) : "";
      const nach = Spiele.handle(z, z.amZug, s.erlaubt[Math.floor(zufall() * s.erlaubt.length)]);
      if (genau) strictEqual(JSON.stringify(z), vorher, "alter Zustand unverändert");
      z = nach;
      n++;
    }
    strictEqual(n, 33);
    strictEqual(z.gewinner.length, 16);
    strictEqual(z.augen[0] + z.augen[1], 120);
    ok(z.verlauf.length <= 60 && Spiele.ergebnis(z));
  }
  ok(verschieden > 20000, "der Zwillingstest tauscht wirklich etwas");
});

test("Eingebaute Lecks fallen im Zwillingstest auf", () => {
  const S = Spiele.SPIELE.offizier, echt = S.sicht;
  const lecks = {
    "Karte statt Rückseite": z => Object.assign(echt(z), { unten: z.unten }),
    "offene Karten schon bei der Ansage": z => Object.assign(echt(z), { oben: z.oben }),
    "eine verdeckte Karte": z => Object.assign(echt(z), { mehr: z.unten[1][7] })
  };
  try {
    for (const was in lecks) {
      S.sicht = lecks[was];
      const zufall = zufallAus(6);
      let gefunden = 0;
      for (let i = 0; i < 20; i++) {
        const z = Spiele.neu("offizier", Array.from(Spiele.mische("offizier", {}, zufall)), i % 2, {}, 2);
        if (JSON.stringify(Spiele.sicht(zwilling(z, zufall), 0)) !== JSON.stringify(Spiele.sicht(z, 0))) gefunden++;
      }
      ok(gefunden > 10, was);
    }
  } finally {
    S.sicht = echt;
  }
});

const PLAETZE = [{ name: "Spieler 1" }, { name: "Spieler 2" }];
function spieleBis(tisch, stiche, zufall) {
  while (tisch.sicht().gewinner.length < stiche) {
    const e = tisch.sicht().erlaubt;
    ok(tisch.handle(e[Math.floor(zufall() * e.length)]));
  }
}

test("O19 Den letzten Stich legt der Tisch; Nachspielen ergibt überall dasselbe", () => {
  const zufall = zufallAus(2);
  for (let lauf = 0; lauf < 50; lauf++) {
    const spiel = Runde.gib("offizier", {}, lauf % 2, zufall), tisch = Tisch.neu("offizier", spiel, PLAETZE, {});
    ok(tisch.heil);
    strictEqual(tisch.handle("spiele kA"), false, "erst Trumpf");
    spieleBis(tisch, 15, zufall);
    ok(tisch.nurNochSchluss());
    gleich(tisch.sicht().erlaubt, []);
    const rest = tisch.sicht().oben.map(r => r.filter(k => k)[0]), dran = tisch.sicht().amZug;
    strictEqual(tisch.handle("spiele " + rest[dran]), false);
    strictEqual(tisch.ergebnis(), null);
    tisch.schluss();
    strictEqual(tisch.speicher().handlungen.length, 33);
    strictEqual(tisch.sicht().phase, "ende");
    gleich(tisch.sicht().letzter, [rest[dran], rest[1 - dran]]);
    tisch.schluss();
    strictEqual(tisch.speicher().handlungen.length, 33, "zweimal schadet nicht");
    const alles = tisch.speicher();
    for (let n = 0; n <= 33; n += lauf ? 11 : 1) {
      const bis = Object.assign({}, alles, { handlungen: Array.from(alles.handlungen).slice(0, n) });
      const wieder = Tisch.neu("offizier", bis, PLAETZE, {});
      ok(wieder.heil);
      if (n === 32) wieder.schluss();   // mitten im letzten Stich abgebrochen
      if (n >= 32) strictEqual(JSON.stringify(wieder.ergebnis()), JSON.stringify(tisch.ergebnis()));
    }
    const kaputt = Tisch.neu("offizier", Object.assign({}, alles, { handlungen: Array.from(alles.handlungen).slice(0, 5).concat("0 spiele xx", "Unfug") }), PLAETZE, {});
    strictEqual(kaputt.heil, false);
    strictEqual(kaputt.speicher().handlungen.length, 5);
  }
});

test("Der Tisch gibt den Zustand nicht heraus", () => {
  const spiel = Runde.gib("offizier", {}, 0, zufallAus(3)), tisch = Tisch.neu("offizier", spiel, PLAETZE, {});
  const s = tisch.sicht();
  strictEqual(JSON.stringify(s.unten).replace(/["\[\],]/g, ""), "xxxxxxxx");
  s.oben[1][0] = "hB";
  s.erlaubt.push("spiele hB");
  ok(JSON.stringify(tisch.sicht()) !== JSON.stringify(s));
});

test("O22 Runde: sechs Spiele, der Geber wechselt", () => {
  const zufall = zufallAus(4), erste = new Set();
  for (let lauf = 0; lauf < 20; lauf++) {
    let r = Runde.neu(7, "offizier", {}, PLAETZE, zufall), geber = [];
    erste.add(r.spiel.geber);
    while (r.spiel) {
      strictEqual(JSON.stringify(Runde.gueltig(JSON.parse(JSON.stringify(r)))), JSON.stringify(r));
      geber.push(r.spiel.geber);
      const t = Tisch.neu(r.art, r.spiel, r.plaetze, r.regeln);
      spieleBis(t, 15, zufall);
      t.schluss();
      strictEqual(Runde.zuEnde(r, t.ergebnis()), geber.length === 6);
      const vorher = Runde.summen(r, t.ergebnis());
      r = Runde.weiter(r, t.ergebnis(), zufall);
      gleich(Runde.summen(r, null), Array.from(vorher), "Punktestand vor und nach Weiter gleich");
    }
    strictEqual(geber.length, 6);
    geber.forEach((g, i) => strictEqual(g, i % 2 ? 1 - geber[0] : geber[0]));
    ok(Runde.gueltig(r));
  }
  strictEqual(erste.size, 2, "der erste Geber wird gelost");
});

test("Runde beenden und beschädigte Dateien", () => {
  const r = Runde.neu(1, "offizier", {}, PLAETZE, zufallAus(5));
  gleich(Runde.beendet(r, null), Object.assign(JSON.parse(JSON.stringify(r)), { spiel: null }));
  gleich(Runde.beendet(r, { punkte: [0, 3] }).punkte, [[0, 3]]);
  const anders = mehr => Runde.gueltig(Object.assign(JSON.parse(JSON.stringify(r)), mehr));
  const spiel = mehr => anders({ spiel: Object.assign(JSON.parse(JSON.stringify(r.spiel)), mehr) });
  ok(anders({}));
  ok(anders({ plaetze: [{ name: "A" }, { stufe: "stark" }] }));
  for (const o of [null, 3, [], {}, "x"]) strictEqual(Runde.gueltig(o), null);
  for (const m of [{ fassung: 2 }, { art: "toString" }, { art: "poker" }, { plaetze: [{ name: "A" }] }, { plaetze: [{}, {}] }, { plaetze: [{ stufe: "stark" }, { stufe: "stark" }] }, { plaetze: [{ name: "A" }, { stufe: "genial" }] }, { punkte: [[1]] }, { punkte: [[1, "2"]] }, { regeln: null }])
    strictEqual(anders(m), null, JSON.stringify(m));
  for (const m of [{ karten: "" }, { karten: r.spiel.karten.slice(2) }, { karten: "kA" + r.spiel.karten.slice(2, 62) + "kA" }, { geber: 2 }, { geber: "0" }, { handlungen: [1] }, { handlungen: null }])
    strictEqual(spiel(m), null, JSON.stringify(m));
});
