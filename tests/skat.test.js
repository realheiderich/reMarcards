// Skat: Prüffälle aus spiele/skat.md (S1 …), Zufallsspiele und Zwillingstest.
"use strict";
const test = require("node:test");
const { deepStrictEqual, strictEqual, ok } = require("node:assert");
const { lade } = require("./lade.js");
const Karten = lade("karten"), Spiele = lade("spiele"), Tisch = lade("tisch"), Skat = lade("skat");

const roh = x => JSON.parse(JSON.stringify(x));
const gleich = (a, b, was) => deepStrictEqual(roh(a), roh(b), was);
const BLATT = Array.from(Skat.SPIEL.blatt());
const W = t => t.trim() ? t.trim().split(/\s+/) : [];
const summe = l => Karten.summe(l);

function zufallAus(saat) {      // mulberry32: jeder Lauf dieselben Spiele
  return () => {
    saat = saat + 0x6D2B79F5 | 0;
    let t = Math.imul(saat ^ saat >>> 15, 1 | saat);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const waehle = (liste, zufall) => liste[Math.floor(zufall() * liste.length)];

// Lage mit vorgegebenen Blättern, Geber 2: Vorhand 0, Mittelhand 1, Hinterhand 2
function lage(haende, skat) {
  const z = Spiele.neu("skat", BLATT, 2, {}, 3);
  if (haende) z.hand = haende.map(W);
  if (skat !== undefined) z.skat = W(skat);
  return z;
}
function mach(z, ...handlungen) {
  for (const h of handlungen) {
    const platz = Number(h[0]), nach = Spiele.handle(z, platz, h.slice(2));
    ok(nach, h + " ist erlaubt");
    z = nach;
  }
  return z;
}
const GESEHEN = ["0 gesehen", "1 gesehen", "2 gesehen"];
// Vorhand (0) wird Alleinspieler zum Reizwert "reiz"
const vorhandSpielt = (z, reiz = 18) => reiz === 18
  ? mach(z, ...GESEHEN, "1 passe", "2 passe", "0 reize 18")
  : mach(z, ...GESEHEN, "1 reize " + reiz, "0 halte", "1 passe", "2 passe");

// Drei Blätter: das des Alleinspielers (0), die 20 übrigen Karten auf die anderen
function drei(eigen, skat) {
  const rest = BLATT.filter(k => !W(eigen + " " + skat).includes(k));
  strictEqual(rest.length, 20, eigen);
  return [eigen, rest.slice(0, 10).join(" "), rest.slice(10).join(" ")];
}

// Fertig gespieltes Spiel des Platzes 0; "augen" samt Skat
function fertig(zwoelf, o) {
  const [eigen, skat] = zwoelf.split("|");
  const z = lage(drei(eigen, skat), skat);
  const stiche = o.stiche === undefined ? 5 : o.stiche;
  Object.assign(z, {
    phase: "ende", amZug: -1, allein: 0, trumpf: o.trumpf, zusatz: o.zusatz || "", ausDerHand: !!o.hand, reiz: o.reiz || 18,
    aufgegeben: !!o.auf, gewinner: Array(10).fill(0), stiche: [stiche, 10 - stiche, 0]
  });
  z.augen = [o.augen - summe(W(skat)), 120 - o.augen, 0];
  return Spiele.ergebnis(z);
}
const punkte = (zwoelf, o) => fertig(zwoelf, o).punkte[0];

const KARO = "kB hB oA oZ oK o9 kA kZ pA p7 | h7 h8";
const HERZ = "pB hB hA hZ h9 h8 kA kZ pA p7 | kB o7";
const KREUZ = "oB kA kZ kK kD k9 hA hZ oA oZ | pB p7";
const PIKOHNE = "hB oB pA pZ p9 p8 hA hZ h9 oA | kB k7";
const PIKHAND = "kB pB pA pZ pK p9 kA kZ hA h7 | o7 o8";
const GRAND = "kB pB kA kZ kK pA pZ hA oA h7 | h8 o7";

test("S1 Karo mit 1", () => {
  strictEqual(punkte(KARO, { trumpf: "o", augen: 61 }), 18);
  strictEqual(punkte(KARO, { trumpf: "o", augen: 60 }), -36);
});

test("S2 Herz Hand: die Spitzen zählen samt Skat", () => {
  const e = fertig(HERZ, { trumpf: "h", hand: true, reiz: 40, augen: 70 });
  strictEqual(e.punkte[0], 50);
  gleich(e.rechnung, [["mit 3, Spiel 4, Hand 5", ""], ["5 × 10", 50]]);
});

test("S3, S4 Kreuz Hand ohne 1", () => {
  const e = fertig(KREUZ, { trumpf: "k", hand: true, reiz: 48, augen: 70 });
  strictEqual(e.punkte[0], -96);
  gleich(e.rechnung.slice(2), [["Reiz 48: überreizt", ""], ["verloren, doppelt: 2 × 48", -96]]);
  strictEqual(punkte(KREUZ, { trumpf: "k", hand: true, reiz: 48, augen: 92 }), 48);
});

const spielt = (zwoelf, reiz, ansage, ...davor) => {
  const [eigen, skat] = zwoelf.split("|");
  let z = vorhandSpielt(lage(drei(eigen, skat), skat), reiz);
  const zwei = Skat.sortiere(W(skat), "").join(" ");
  z = ansage.hand ? mach(z, "0 hand") : mach(z, "0 nimm", "0 druecke " + zwei);
  return mach(z, "0 sage " + ansage.sage, ...davor);
};

test("S5 überreizt und aufgegeben", () => {
  const z = spielt(PIKOHNE, 30, { sage: "h" }, "0 gibauf");
  const e = Spiele.ergebnis(z);
  strictEqual(e.punkte[0], -60);
  gleich(e.sieger, [1, 2]);
  gleich(e.rechnung.map(r => r[0]).slice(1), ["2 × 10", "Reiz 30: überreizt", "aufgegeben", "verloren, doppelt: 2 × 30"]);
});

test("S6 dasselbe gespielt", () => {
  strictEqual(punkte(PIKOHNE, { trumpf: "h", reiz: 30, augen: 75 }), -60);
  strictEqual(punkte(PIKOHNE, { trumpf: "h", reiz: 30, augen: 90 }), 30);
});

test("S7, S8 sicher überreizt: sofort zu Ende", () => {
  for (const [karten, reiz] of [[KARO, 40], ["hB oB oA oZ oK o9 kA kZ pA hA | p7 h7", 45]]) {
    const z = spielt(karten, reiz, { sage: "o" });
    strictEqual(z.phase, "ende");
    strictEqual(z.amZug, -1);
    strictEqual(Spiele.ergebnis(z).punkte[0], -90);
  }
});

test("S9, S10 Pik Hand, Schneider angesagt", () => {
  const e = (augen, stiche) => punkte(PIKHAND, { trumpf: "p", hand: true, zusatz: "schneider", augen, stiche });
  gleich([e(80), e(90), e(120, 10), e(25)], [-132, 66, 77, -132]);
});

test("S11 Schwarz angesagt: der erste Stich der Gegner beendet", () => {
  let z = spielt(PIKHAND, 18, { hand: true, sage: "p schwarz" }, "0 spiele h7");
  z = mach(z, "1 " + Spiele.sicht(z, 1).erlaubt[0]);
  z = mach(z, "2 " + Spiele.sicht(z, 2).erlaubt[0]);
  strictEqual(z.phase, "ende");
  strictEqual(z.gewinner.length, 1);
  strictEqual(Spiele.ergebnis(z).punkte[0], -176);
});

test("S12 Grand mit 2: Schneider gilt für beide Parteien", () => {
  gleich([30, 31, 89, 90].map(augen => punkte(GRAND, { trumpf: "g", augen })), [-192, -144, 72, 96]);
});

test("S13 kein Stich ist schwarz, auch gegen den Alleinspieler", () => {
  const e = fertig("o9 o8 o7 k8 k7 p8 p7 h9 h8 h7 | pB hA", { trumpf: "o", augen: 13, stiche: 0 });
  strictEqual(e.punkte[0], -72);
  gleich(e.augen, [13, 107, 0]);
});

test("S14 Null: ein Stich ohne Augen beendet", () => {
  const h = drei("k9 p7 p8 p9 h7 h8 h9 o7 o8 o9", "kA pA");
  h[1] = h[1].replace("k7", "").replace("k8", "");
  const rest = [W(h[1]).concat(W(h[2])).filter(k => k !== "k7" && k !== "k8")];
  let z = lage([["k7"].concat(rest[0].slice(0, 9)).join(" "), ["k8"].concat(rest[0].slice(9)).join(" "), h[0]], "kA pA");
  z = mach(z, ...GESEHEN, "1 passe", "2 reize 18", "0 passe", "2 nimm", "2 druecke kA pA", "2 sage n",
    "0 spiele k7", "1 spiele k8", "2 spiele k9");
  strictEqual(z.phase, "ende");
  strictEqual(z.augen[2], 0);
  strictEqual(Spiele.ergebnis(z).punkte[2], -46);
});

test("S15 Null in allen vier Werten", () => {
  const n = (hand, ouvert, stiche) => punkte("k9 p7 p8 p9 h7 h8 h9 o7 o8 o9 | kA pA",
    { trumpf: "n", hand, zusatz: ouvert ? "ouvert" : "", augen: 15, stiche });
  gleich([n(true, false, 1), n(false, true, 1), n(true, true, 1), n(false, true, 0)], [-70, -92, -118, 46]);
});

test("S16 bei Null steht die Zehn unter dem Buben", () => {
  for (const [a, b, c, sieger] of [["hB", "hZ", "h9", 0], ["h9", "hZ", "h8", 1]]) {
    let z = lage([a + " k7", b + " k8", c + " k9"], "");
    Object.assign(z, { phase: "spiel", trumpf: "n", allein: 0, amZug: 0 });
    z = mach(z, "0 spiele " + a, "1 spiele " + b, "2 spiele " + c);
    strictEqual(z.gewinner[0], sieger);
  }
});

test("S17 Grand ouvert", () => {
  const GO = "kB pB hB oB kA kZ kK hA oA p7 | h7 o7";
  const o = { trumpf: "g", hand: true, zusatz: "ouvert" };
  strictEqual(punkte(GO, Object.assign({ augen: 120, stiche: 10 }, o)), 264);
  const h = drei("kB pB hB oB kA kZ kK hA oA p7", "h7 o7");
  const rest = W(h[1]).concat(W(h[2])).filter(k => k !== "p8" && k !== "p9");
  let z = vorhandSpielt(lage([h[0], ["p8"].concat(rest.slice(0, 9)).join(" "), ["p9"].concat(rest.slice(9)).join(" ")], "h7 o7"));
  z = mach(z, "0 hand", "0 sage g ouvert", "0 spiele p7", "1 spiele p8", "2 spiele p9");
  strictEqual(z.phase, "ende");
  strictEqual(Spiele.ergebnis(z).punkte[0], -528);
});

test("S18 Kreuz ouvert mit 2", () => {
  strictEqual(punkte("kB pB kA kZ kK kD k9 k8 pA hA | oA h7", { trumpf: "k", hand: true, zusatz: "ouvert", augen: 120, stiche: 10 }), 108);
});

test("S19 Spitzen: mit 11, ohne 11, bei Grand ohne 4", () => {
  const zeile = (zwoelf, trumpf) => fertig(zwoelf, { trumpf, hand: true, augen: 61 }).rechnung[0][0].split(",")[0];
  const viele = "kB pB hB oB kA kZ kK kD k9 k8 | k7 h7", keine = "p7 p8 p9 h7 h8 h9 o7 o8 o9 hA | oA pA";
  gleich([zeile(viele, "k"), zeile(keine, "k"), zeile(keine, "g")], ["mit 11", "ohne 11", "ohne 4"]);
});

test("S20, S21 Reizen", () => {
  const z = mach(lage(), ...GESEHEN, "1 reize 18", "0 halte", "1 reize 20", "0 halte", "1 passe", "2 reize 22", "0 passe");
  gleich([z.phase, z.allein, z.reiz, z.gebote, z.weg], ["skat", 2, 22, [20, 20, 22], [true, true, false]]);
  const a = mach(lage(), ...GESEHEN, "1 reize 18", "0 passe", "2 passe");
  gleich([a.allein, a.reiz], [1, 18]);
  const b = mach(lage(), ...GESEHEN, "1 passe", "2 passe", "0 passe");
  gleich([b.phase, b.amZug, b.allein], ["ende", -1, -1]);
  gleich(Spiele.ergebnis(b).punkte, [0, 0, 0]);
  const c = mach(lage(), ...GESEHEN, "1 passe", "2 passe", "0 reize 18");
  gleich([c.allein, c.reiz, c.phase], [0, 18, "skat"]);
});

test("S22 keine Reizwerte, nicht höher", () => {
  let z = mach(lage(), ...GESEHEN, "1 reize 18", "0 halte");
  strictEqual(Spiele.handle(z, 1, "reize 19"), null);
  z = mach(lage(), ...GESEHEN, "1 reize 20", "0 halte", "1 passe");
  strictEqual(Spiele.handle(z, 2, "reize 20"), null);
  strictEqual(Skat.REIZ.length, 63);
});

test("S23 Bedienen", () => {
  const erlaubt = (trumpf, gespielt) => {
    const z = lage([gespielt + " k7", "oB h7 p8 oB".split(" ").slice(0, 3).join(" "), ""], "");
    if (trumpf === "h") z.hand[1] = W("oB o7 p8");
    Object.assign(z, { phase: "spiel", trumpf, allein: 0, amZug: 0 });
    return Array.from(Spiele.sicht(mach(z, "0 spiele " + gespielt), 1).erlaubt).sort();
  };
  gleich(erlaubt("g", "o7"), ["spiele h7", "spiele oB", "spiele p8"]);
  gleich(erlaubt("h", "h7"), ["spiele oB"]);
});

test("S24 Seeger-Fabian", () => {
  const liste = [[18, 0, 0], [0, -48, 0], [0, 0, 0], [0, 0, 72]];
  gleich(Skat.gesamt(liste), [108, -98, 162]);
  gleich(Skat.raenge(liste), [2, 3, 1]);
  gleich(Skat.raenge([[0, 0, 0]]), [1, 1, 1]);
  gleich(Skat.raenge([[40, 0, 0], [0, 20, 0], [0, 20, 0]]), [2, 1, 3]);     // 90 = 90 + 0: mehr gewonnene Spiele
});

test("S25 überreizt beim Handspiel: kein Hinweis, Abrechnung erst am Ende", () => {
  const [eigen, skat] = KARO.split("|");
  const z = mach(vorhandSpielt(lage(drei(eigen, skat), skat), 264), "0 hand");
  strictEqual(Skat.braucht(Spiele.sicht(z, 0), "o"), "");
  strictEqual(mach(z, "0 sage o").phase, "spiel");
  strictEqual(punkte(KARO, { trumpf: "o", hand: true, reiz: 264, augen: 70 }), -540);
});

test("Hinweis vor der Ansage nach dem Aufnehmen", () => {
  const nach = (zwoelf, reiz) => {
    const [eigen, skat] = zwoelf.split("|");
    return mach(vorhandSpielt(lage(drei(eigen, skat), skat), reiz), "0 nimm");
  };
  const s = (zwoelf, reiz, t) => Skat.braucht(Spiele.sicht(nach(zwoelf, reiz), 0), t);
  strictEqual(s(KARO, 18, "o"), "");
  strictEqual(s(KARO, 27, "o"), "braucht Schneider");
  strictEqual(s(KARO, 36, "o"), "braucht Schwarz");
  strictEqual(s(KARO, 40, "o"), "höchstens 36, Reiz 40");
  strictEqual(s(KARO, 40, "n"), "");
  const gedrueckt = mach(nach(KARO, 27), "0 druecke h8 h7");
  strictEqual(Skat.braucht(Spiele.sicht(gedrueckt, 0), "o"), "braucht Schneider", "auch nach dem Drücken");
});

test("S26 Einsicht in beliebiger Reihenfolge", () => {
  for (const [a, b, c] of [[0, 1, 2], [2, 0, 1], [1, 2, 0]]) {
    let z = lage();
    for (const p of [a, b]) {
      z = mach(z, p + " gesehen");
      strictEqual(z.phase, "einsicht");
      strictEqual(Spiele.handle(z, p, "gesehen"), null);
    }
    gleich(Spiele.sicht(z, c).erlaubt, ["gesehen"]);
    strictEqual(z.amZug, c);
    z = mach(z, c + " gesehen");
    gleich([z.phase, z.amZug], ["reizen", 1]);
  }
});

test("S28 Null nur, wenn sein Wert den Reizwert erreicht", () => {
  const null_ = (reiz, hand) => Array.from(Skat.ansagen({ reiz }, hand)).filter(h => h.startsWith("sage n"));
  gleich(null_(23, false), ["sage n", "sage n ouvert"]);
  gleich(null_(24, false), ["sage n ouvert"]);
  gleich(null_(48, false), []);
  gleich(null_(36, true), ["sage n ouvert"]);
  gleich(null_(60, true), []);
  strictEqual(Skat.ansagen({ reiz: 18 }, false).length, 7);
  strictEqual(Skat.ansagen({ reiz: 18 }, true).length, 22);
});

test("S29 Aufgeben mit mindestens 9 Karten, nur der Alleinspieler", () => {
  for (const [n, darf] of [[10, true], [9, true], [8, false]]) {
    const z = lage();
    Object.assign(z, { phase: "spiel", trumpf: "g", allein: 0, amZug: 0, hand: z.hand.map(h => h.slice(0, n)) });
    strictEqual(Spiele.sicht(z, 0).erlaubt.includes("gibauf"), darf);
    z.amZug = 1;
    ok(!Spiele.sicht(z, 1).erlaubt.includes("gibauf"));
  }
});

test("S30 ouvert liegt für alle offen", () => {
  let z = spielt(GRAND, 18, { hand: true, sage: "g ouvert" });
  while (z.phase === "spiel") {
    const offen = JSON.stringify(Skat.sortiere(z.hand[0], "g"));
    for (const p of [-1, 0, 1, 2]) strictEqual(JSON.stringify(Spiele.sicht(z, p).offen), offen);
    const s = Spiele.sicht(z, z.amZug);
    z = mach(z, z.amZug + " " + s.erlaubt[0]);
  }
});

test("S31 die gedrückten Karten kennt nur der Alleinspieler", () => {
  const z = mach(vorhandSpielt(lage(drei("kB pB hB oB kK kD k9 k8 pA hA", "kA oZ"), "kA oZ")), "0 nimm");
  strictEqual(Spiele.handle(z, 0, "druecke oZ kA"), null);
  const n = mach(z, "0 druecke kA oZ");
  gleich(Spiele.sicht(n, 0).skat, ["kA", "oZ"]);
  for (const p of [-1, 1, 2]) gleich(Spiele.sicht(n, p).skat, []);
  strictEqual(n.verlauf[n.verlauf.length - 1], "0 druecke");
});

test("S32 eingepasst: niemand sieht Fremdes", () => {
  const z = mach(lage(), ...GESEHEN, "1 passe", "2 passe", "0 passe");
  for (const p of [-1, 0, 1, 2]) {
    const s = Spiele.sicht(z, p);
    gleich([s.skat, s.haende, s.offen], [[], [], []]);
    if (p >= 0) gleich(s.hand, Array.from(Skat.sortiere(z.hand[p], "")));
    else gleich(s.hand, []);
  }
});

test("S33 ganzes Spiel durch tisch.js, Nachspielen an jeder Stelle", () => {
  const spiel = { karten: Array.from(Spiele.mische("skat", {}, zufallAus(33))).join(""), geber: 2, handlungen: [] };
  const plaetze = [{ name: "A" }, { name: "B" }, { name: "C" }];
  const tisch = Tisch.neu("skat", spiel, plaetze, {});
  const mach1 = h => {
    tisch.deckeAuf();
    ok(tisch.handle(h), h);
  };
  for (const h of ["gesehen", "gesehen", "gesehen", "reize 18", "halte", "passe", "passe", "hand", "sage g"]) mach1(h);
  while (!tisch.nurNochSchluss()) {
    tisch.deckeAuf();
    mach1(tisch.sicht().erlaubt[0]);
  }
  tisch.schluss();
  const alles = tisch.speicher();
  strictEqual(tisch.sicht().gewinner.length, 10);
  for (let n = 0; n <= alles.handlungen.length; n++) {
    const wieder = Tisch.neu("skat", Object.assign({}, alles, { handlungen: Array.from(alles.handlungen).slice(0, n) }), plaetze, {});
    ok(wieder.heil);
    strictEqual(wieder.speicher().handlungen.length, n);
    if (wieder.sicht().phase !== "ende") gleich(wieder.sicht().hand, [], "Neustart gedeckt");
  }
});

test("S27 Reizen ohne aufgedecktes Blatt; Blatt zeigt nur das eigene", () => {
  const spiel = { karten: BLATT.join(""), geber: 2, handlungen: ["0 gesehen", "1 gesehen", "2 gesehen"] };
  const tisch = Tisch.neu("skat", spiel, [{ name: "A" }, { name: "B" }, { name: "C" }], {});
  ok(tisch.sicht().erlaubt.includes("reize 18"));
  gleich(tisch.sicht().hand, []);
  for (const p of [0, 1, 2]) {
    ok(tisch.zeige(p));
    strictEqual(tisch.sicht().hand.length, 10);
    tisch.verdecke();
  }
  ok(tisch.handle("reize 18"));
  gleich(tisch.sicht().hand, []);
});

test("S35 Geben", () => {
  const z = lage();
  gleich(z.hand, [W("kA kZ kK pD pB p9 p8 h7 oA oZ"), W("kD kB k9 p7 hA hZ hK oK oD oB"), W("k8 k7 pA hD hB h9 h8 o9 o8 o7")]);
  gleich(z.skat, ["pZ", "pK"]);
});

test("Sortierung und Runde", () => {
  const h = W("oA kB h7 pZ oB hA k9 pB");
  gleich(Skat.sortiere(h, ""), W("kB pB oB k9 pZ hA h7 oA"));
  gleich(Skat.sortiere(h, "h"), W("kB pB oB hA h7 k9 pZ oA"));
  gleich(Skat.sortiere(h, "n"), W("kB k9 pB pZ hA h7 oA oB"));
  const R = Skat.SPIEL.runde;
  gleich([R.geber(2), R.zuEnde([]), R.beenden([[0, 0, 0]]), R.beenden([1, 2, 3])], [0, false, false, true]);
});

// ---------- Zufallsspiele ----------

// Ohne Gewichtung passt kaum jemand früh und fast alle Spiele enden bei überreizten Werten.
function zug(erlaubt, zufall) {
  if (erlaubt.includes("passe")) {
    const r = zufall();
    if (r < 0.4) return "passe";
    if (erlaubt.includes("halte")) return r < 0.99 ? "halte" : "passe";
    const reize = erlaubt.filter(h => h !== "passe");
    return reize.length ? reize[Math.floor(zufall() ** 3 * Math.min(reize.length, zufall() < 0.05 ? 63 : 5))] : "passe";
  }
  if (erlaubt.includes("gibauf")) {
    if (zufall() < 0.03) return "gibauf";
    return waehle(erlaubt.filter(h => h !== "gibauf"), zufall);
  }
  return waehle(erlaubt, zufall);
}

// Was jeder Platz wissen darf, allein aus Geben und Handlungen mitgeschrieben, ohne skat.js zu fragen.
function merker(z) {
  const hand = z.hand.map(h => Array.from(h)), skatAm = Array.from(z.skat);
  const m = { hand, skat: skatAm, gesehen: [new Set(), new Set(), new Set()], allein: -1, nahm: false, gedrueckt: [], ouvert: false, sagte: false, gespielt: [] };
  hand.forEach((h, p) => h.forEach(k => m.gesehen[p].add(k)));
  return m;
}
function merke(m, platz, text) {
  const w = text.split(" ");
  if (w[0] === "nimm") {
    m.allein = platz;
    m.nahm = true;
    m.skat.forEach(k => m.gesehen[platz].add(k));
    m.hand[platz] = m.hand[platz].concat(m.skat);
    m.skat = [];
  } else if (w[0] === "hand") {
    m.allein = platz;
  } else if (w[0] === "druecke") {
    m.gedrueckt = [w[1], w[2]];
    m.hand[platz] = m.hand[platz].filter(k => !m.gedrueckt.includes(k));
  } else if (w[0] === "sage") {
    m.sagte = true;
    m.ouvert = w[2] === "ouvert";
    if (m.ouvert) m.hand[platz].forEach(k => m.gesehen.forEach(g => g.add(k)));
  } else if (w[0] === "spiele") {
    m.hand[platz] = m.hand[platz].filter(k => k !== w[1]);
    m.gespielt.push(w[1]);
    m.gesehen.forEach(g => g.add(w[1]));
  }
}
const sortiert = l => Array.from(l).sort();
function pruefeSicht(z, m, p) {
  const s = Spiele.sicht(z, p), vorbei = s.phase === "ende" && s.allein >= 0, skat = m.nahm ? m.gedrueckt : m.skat;
  if (s.phase === "skat") m.allein = s.allein;
  gleich(sortiert(s.hand), p < 0 ? [] : sortiert(m.hand[p]), "eigene Karten");
  gleich(sortiert(s.offen), m.ouvert ? sortiert(m.hand[m.allein]) : [], "offenes Blatt");
  const sieht = vorbei || (p >= 0 && p === m.allein && m.nahm && (s.phase === "spiel" || s.phase === "ansage"));
  gleich(sortiert(s.skat), sieht ? sortiert(skat) : [], "Skat " + s.phase + " " + p);
  gleich(Array.from(s.haende, sortiert), vorbei ? m.hand.map(sortiert) : [], "Restkarten");
  gleich(s.zahl, m.hand.map(h => h.length));
  if (vorbei || p < 0 && s.phase !== "spiel") return;
  const kennt = p >= 0 ? m.gesehen[p] : new Set(m.gespielt.concat(m.ouvert ? m.hand[m.allein] : []));
  for (const k of JSON.stringify(s).match(/[kpho][AZKDB987]/g) || []) ok(kennt.has(k), "Platz " + p + " darf " + k + " nicht kennen");
}

// Alles, was der Platz nicht wissen kann, wird neu verteilt.
function zwilling(z, p, zufall) {
  const n = roh(z), orte = [];
  n.hand.forEach((h, q) => {
    if (q !== p && !(q === n.allein && n.zusatz === "ouvert")) h.forEach((k, i) => orte.push([h, i]));
  });
  if (!(p >= 0 && p === n.allein && !n.ausDerHand && n.phase !== "skat")) n.skat.forEach((k, i) => orte.push([n.skat, i]));
  const neu = Karten.mische(orte.map(([l, i]) => l[i]), zufall);
  orte.forEach(([l, i], j) => { l[i] = neu[j]; });
  return n;
}

function pruefeBestand(z) {
  const da = [].concat(...z.hand, z.skat, ...z.gelegt);
  strictEqual(da.sort().join(), BLATT.slice().sort().join(), "keine Karte fehlt oder ist doppelt");
  strictEqual(z.augen.reduce((a, b) => a + b) + summe(z.stich) + summe(z.skat) + summe([].concat(...z.hand)), 120);
}

test("Dauerprüfung: 10.000 Zufallsspiele, Zwillingstest nach jeder Handlung", () => {
  const zufall = zufallAus(11), arten = {}, ausgaenge = {};
  let verschieden = 0;
  for (let lauf = 0; lauf < 10000; lauf++) {
    const genau = lauf < 700;
    let z = Spiele.neu("skat", Array.from(Spiele.mische("skat", {}, zufall)), lauf % 3, {}, 3), n = 0;
    const m = genau ? merker(z) : null, handlungen = [], start = genau ? roh(z) : null;
    while (z.phase !== "ende") {
      const platz = z.phase === "einsicht" ? waehle([0, 1, 2].filter(p => !z.gesehen[p]), zufall) : z.amZug;
      const erlaubt = Spiele.sicht(z, platz).erlaubt;
      ok(erlaubt.length > 0, z.phase);
      const text = zug(erlaubt, zufall), vorher = genau ? JSON.stringify(z) : "";
      // Ohne Prüfung reicht es, die schon erlaubte Handlung direkt auszuführen: spart die Hälfte der Zeit.
      const nach = genau ? Spiele.handle(z, platz, text) : (Skat.SPIEL.handle(z, platz, text), z);
      ok(nach, text);
      if (genau) {
        strictEqual(JSON.stringify(z), vorher, "alter Zustand unverändert");
        merke(m, platz, text);
        if (nach.allein >= 0) m.allein = nach.allein;
        for (const p of [-1, 0, 1, 2]) {
          pruefeSicht(nach, m, p);
          if (nach.phase === "ende" && nach.allein >= 0) continue;
          const tausch = zwilling(nach, p, zufall);
          if (JSON.stringify(tausch) !== JSON.stringify(nach)) verschieden++;
          strictEqual(JSON.stringify(Spiele.sicht(tausch, p)), JSON.stringify(Spiele.sicht(nach, p)), "Zwilling " + text + " " + p);
        }
        handlungen.push([platz, text]);
      }
      z = nach;
      pruefeBestand(z);
      ok(++n < 200);
    }
    const e = Spiele.ergebnis(z);
    ok(e && z.amZug === -1);
    strictEqual(e.punkte.filter(x => x).length, z.allein >= 0 ? 1 : 0);
    if (z.allein >= 0) {
      strictEqual(e.punkte[z.allein], e.rechnung[e.rechnung.length - 1][1]);
      ok(e.rechnung.length <= 5);
      const art = z.trumpf + " " + (z.ausDerHand ? "hand " : "") + z.zusatz;
      arten[art] = (arten[art] || 0) + 1;
      const wie = e.punkte[z.allein] > 0 ? "gewonnen" : z.aufgegeben ? "aufgegeben" : z.gewinner.length === 0 ? "gleich" : z.gewinner.length < 10 ? "früh" : "verloren";
      ausgaenge[wie] = (ausgaenge[wie] || 0) + 1;
    } else {
      ausgaenge.eingepasst = (ausgaenge.eingepasst || 0) + 1;
    }
    if (genau) {
      let w = start;
      for (const [p, t] of handlungen) w = Spiele.handle(w, p, t);
      strictEqual(JSON.stringify(w), JSON.stringify(z), "Nachspielen");
    }
  }
  ok(verschieden > 15000, "der Zwillingstest tauscht wirklich etwas: " + verschieden);
  ok(Object.keys(arten).length >= 24, JSON.stringify(arten));
  for (const w of ["gewonnen", "verloren", "aufgegeben", "gleich", "früh", "eingepasst"]) ok(ausgaenge[w] > 50, JSON.stringify(ausgaenge));
});

test("Eingebaute Lecks fallen auf", () => {
  const S = Skat.SPIEL, echt = S.sicht;
  const lecks = {
    "fremdes Blatt": (z, p) => Object.assign(echt(z, p), { mehr: z.hand[(p + 1) % 3][0] }),
    "Skat für alle": (z, p) => Object.assign(echt(z, p), { skat: z.skat }),
    "Skat beim Handspiel": (z, p) => Object.assign(echt(z, p), { skat: p === z.allein ? z.skat : echt(z, p).skat }),
    "Blatt des Alleinspielers ohne ouvert": (z, p) => Object.assign(echt(z, p), { offen: z.allein >= 0 ? z.hand[z.allein] : [] }),
    "Trümpfe der anderen": (z, p) => Object.assign(echt(z, p), { buben: z.hand.map(h => h.filter(k => k[1] === "B").length) })
  };
  try {
    for (const was in lecks) {
      S.sicht = lecks[was];
      const zufall = zufallAus(7);
      let gefunden = 0;
      for (let lauf = 0; lauf < 100 && gefunden < 10; lauf++) {
        let z = Spiele.neu("skat", Array.from(Spiele.mische("skat", {}, zufall)), lauf % 3, {}, 3);
        while (z.phase !== "ende") {
          const platz = z.phase === "einsicht" ? [0, 1, 2].find(p => !z.gesehen[p]) : z.amZug;
          z = Spiele.handle(z, platz, zug(echt(z, platz) && S.erlaubt(Object.assign(echt(z, platz), { platz, phase: z.phase, amZug: z.amZug })), zufall));
          if (z.phase === "ende") break;
          for (let p = 0; p < 3; p++)
            if (JSON.stringify(Spiele.sicht(zwilling(z, p, zufall), p)) !== JSON.stringify(Spiele.sicht(z, p))) gefunden++;
        }
      }
      ok(gefunden >= 10, was + ": " + gefunden);
    }
  } finally {
    S.sicht = echt;
  }
});
