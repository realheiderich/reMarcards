"use strict";
// Regeln Doppelkopf: die Prüffälle aus spiele/doko.md, Abschnitt 10 (T2, T3, T5, T6 und T8 kommen mit der Seite), Dauerprüfung, Zwillingstest.
const test = require("node:test");
const { deepStrictEqual, strictEqual, ok } = require("node:assert");
const { lade } = require("./lade.js");
const Karten = lade("karten"), Spiele = lade("spiele"), Tisch = lade("tisch"), Doko = lade("doko");

const gleich = (a, b, was) => deepStrictEqual(JSON.parse(JSON.stringify(a)), b, was);
const kopie = o => JSON.parse(JSON.stringify(o));
const w = text => text ? text.split(" ") : [];
function zufallAus(saat) {      // mulberry32: jeder Lauf dieselben Spiele
  return () => {
    saat = saat + 0x6D2B79F5 | 0;
    let t = Math.imul(saat ^ saat >>> 15, 1 | saat);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const eins = (liste, zufall) => liste[Math.floor(zufall() * liste.length)];
const BLATT = regeln => Array.from(Spiele.SPIELE.doko.blatt(regeln || {}));
const neu = (karten, geber, regeln) => Spiele.neu("doko", karten, geber, Object.assign({ neunen: true, dulle2: false }, regeln), 4);
const erlaubt = (z, p) => Array.from(Spiele.sicht(z, p).erlaubt);
const sagen = (z, p) => erlaubt(z, p).filter(h => h.startsWith("sage ")).map(h => h.slice(5));
const karten = (z, p) => erlaubt(z, p).filter(h => h.startsWith("spiele ")).map(h => h.slice(7));
function tue(z, p, h) {
  const n = Spiele.handle(z, p, h);
  ok(n, `"${p} ${h}" ist erlaubt`);
  return n;
}

// Spiel mitten in der Kartenphase
function lage(mehr = {}, regeln) {
  const z = neu(BLATT(regeln), 3, regeln);
  return Object.assign(z, { phase: "spiel", trumpf: "normal", amZug: 0, ausspiel: 0, damen: [1, 1, 0, 0], ruf: Array(4).fill("gesund") }, mehr);
}

// ---------- K: Karten ----------

// Die vier Karten in Spielfolge; Ergebnis = Platz im Stich, ab 1
function stich(text, mehr, regeln) {
  let z = lage(Object.assign({ hand: w(text).map(k => [k]) }, mehr), regeln);
  w(text).forEach((k, p) => { z = tue(z, p, "spiele " + k); });
  return z.gewinner[0] + 1;
}
const dulle2 = { dulle2: true };

test("K1, K2 Herz-Zehn und gleiche Karten", () => {
  strictEqual(stich("hZ kD oA hZ"), 1);
  strictEqual(stich("hZ kD oA hZ", {}, dulle2), 4);
  strictEqual(stich("kZ kA k9 kA"), 2);
  strictEqual(stich("pD o9 pD kB"), 1);
});

test("K3, K4, K5 Bedienen", () => {
  const darf = (gelegt, hand, trumpf = "normal") =>
    karten(lage({ trumpf, stich: [gelegt], amZug: 1, hand: [[], w(hand), [], []] }), 1).sort();
  gleich(darf("hA", "hZ hK pA"), ["hK"]);
  gleich(darf("k9", "kD kB pA"), ["kB", "kD", "pA"]);
  gleich(darf("o9", "hZ kB kA"), ["hZ", "kB"]);
  gleich(darf("o9", "hZ kB kA", "k"), ["hZ", "kA", "kB"]);
  gleich(darf("hA", "hZ hB kD", "d"), ["hB", "hZ"]);
});

test("K5, K6, K7 Soli", () => {
  strictEqual(stich("hK hZ h9 hZ", { trumpf: "d", allein: 0 }, dulle2), 2);
  strictEqual(stich("kK kD kB kA", { trumpf: "b", allein: 0 }), 3);
  strictEqual(stich("kB kD pA kK", { trumpf: "a", allein: 0 }), 4);
  strictEqual(stich("oA hA hZ kD", { trumpf: "h", allein: 0 }), 3);
  strictEqual(stich("o9 hZ oK hZ", { damen: [2, 0, 0, 0] }, dulle2), 4, "stilles Solo");
  strictEqual(stich("o9 hZ oK hZ", { trumpf: "o", allein: 0 }, dulle2), 2, "angesagtes Solo");
});

test("K8 Blatt, Trümpfe, zwei Kreuz-Damen", () => {
  for (const [neunen, anzahl, normal, herz] of [[true, 48, 26, 24], [false, 40, 24, 22]]) {
    const blatt = BLATT({ neunen });
    strictEqual(blatt.length, anzahl);
    for (const k of blatt) strictEqual(blatt.filter(x => x === k).length, 2, k);
    strictEqual(Karten.summe(blatt), 240);
    const truempfe = t => blatt.filter(k => Doko.gruppe(k, t) === "t").length;
    gleich(["normal", "k", "p", "o", "h", "d", "b", "a"].map(truempfe), [normal, normal, normal, normal, herz, 8, 8, 0]);
  }
  let z = lage({ damen: [2, 0, 0, 0], hand: [["kD", "kD", "kA"], ["kB"], ["kB"], ["kB"]] });
  strictEqual(karten(z, 0).filter(k => k === "kD").length, 1);
  z = tue(z, 0, "spiele kD");
  gleich(z.hand[0], ["kD", "kA"]);
});

test("K9, K10 Geben", () => {
  const folge = werte => "kpho".split("").flatMap(f => werte.split("").flatMap(x => [f + x, f + x]));
  const haende = neunen => neu(folge(neunen ? "AZKDB9" : "AZKDB"), 3, { neunen }).hand.map(h => h.join(" "));
  const zwoelf = haende(true);
  strictEqual(zwoelf[0], "kA kA kZ pA pA pZ hA hA hZ oA oA oZ");
  strictEqual(zwoelf[3], "kB k9 k9 pB p9 p9 hB h9 h9 oB o9 o9");
  strictEqual(haende(false)[0], "kA kA kZ pZ pZ pK pK hB hB oA");
});

// ---------- F: Fristen ----------

// Kontra sind die Plätze 2 und 3; zahl = Karten in der Hand je Platz
function frist(zahl, mehr, regeln) {
  return lage(Object.assign({ hand: zahl.map(n => Array(n).fill("oK")) }, mehr), regeln);
}
const alle = seite => [seite, "90", "60", "30", "schwarz"];

test("F1, F2, F3 Ansage, Absage, Erwiderung", () => {
  gleich(sagen(frist([11, 11, 11, 11]), 0), alle("re"));
  gleich(sagen(frist([11, 11, 11, 11]), 2), alle("kontra"));
  gleich(sagen(frist([10, 10, 10, 10]), 0), []);
  const re = { ansage: [1, 0], ansagen: [[0, "re", 1]] };
  gleich(sagen(frist([10, 10, 10, 10], re), 1), ["90", "60", "30", "schwarz"]);
  gleich(sagen(frist([9, 9, 9, 9], re), 1), []);
  gleich(sagen(frist([11, 11, 11, 11], re), 2), alle("kontra"));
  gleich(sagen(frist([10, 10, 10, 10], re), 2), ["kontra"]);
  gleich(sagen(frist([9, 9, 9, 9], re), 2), []);
  const z = tue(frist([10, 10, 10, 10], re), 2, "sage kontra");
  gleich(z.spaet, [false, true]);
});

test("F4, F5 letzte Erwiderung, spät erwidert", () => {
  [[2, 9], [3, 8], [4, 7], [5, 6]].forEach(([stand, n]) => {
    const re = { ansage: [stand, 0] };
    gleich(sagen(frist([n, n, n, n], re), 2), ["kontra"], "Stand " + stand);
    gleich(sagen(frist([n - 1, n - 1, n - 1, n - 1], re), 2), []);
  });
  let z = tue(frist([11, 11, 10, 11], { ansage: [1, 0] }), 2, "sage kontra");
  gleich(sagen(z, 3), [], "Partner nach später Erwiderung");
  z.hand[3].pop();
  gleich(sagen(z, 3), []);
  gleich(sagen(z, 0), ["90", "60", "30", "schwarz"].filter(x => x !== "90" || z.hand[0].length >= 10));
});

test("F6, F7, F8 Hochzeit", () => {
  const offen = frist([11, 11, 11, 11], { hochzeit: 0, damen: [2, 0, 0, 0] });
  for (let p = 0; p < 4; p++) gleich(sagen(offen, p), []);
  strictEqual(Doko.zwischenruf(Spiele.sicht(offen, -1)), false);
  [1, 2, 3].forEach(klaer => {
    const n = 12 - klaer;
    const bei = (k, mehr) => frist([k, k, k, k], Object.assign({ hochzeit: 0, damen: [2, 0, 0, 0], klaer, partner: 1 }, mehr));
    gleich(sagen(bei(n), 0), alle("re"), "Klärung " + klaer);
    gleich(sagen(bei(n - 1), 0), []);
    const nach = { ansage: [4, 0] };
    gleich(sagen(bei(n - 4, nach), 0), ["schwarz"]);
    gleich(sagen(bei(n - 5, nach), 0), []);
  });
});

test("F9 ohne Neunen", () => {
  const ohne = { neunen: false };
  const bei = (n, mehr) => frist([n, n, n, n], mehr, ohne);
  gleich(sagen(bei(9), 0), alle("re"));
  gleich(sagen(bei(8), 0), []);
  gleich(sagen(bei(5, { ansage: [4, 0] }), 0), ["schwarz"]);
  gleich(sagen(bei(4, { ansage: [4, 0] }), 0), []);
  gleich(sagen(bei(4, { ansage: [5, 0] }), 2), ["kontra"]);
  gleich(sagen(bei(3, { ansage: [5, 0] }), 2), []);
});

// ---------- P: Parteien und Vorbehalte ----------

const BLAETTER = [
  "hZ kD kD oZ o9 kA kZ k9 pA p9 hA hK",
  "pD hD oD kB oA o9 kA kK pA pZ hK h9",
  "hZ pD pB hB oB oK oZ kZ k9 pK p9 hA",
  "hD oD kB pB hB oB oA oK kK pZ pK h9"
].map(w);

// Geber 3: Platz 0 bekommt zuerst
function gegeben(regeln) {
  const deck = [];
  for (let block = 0; block < 4; block++) BLAETTER.forEach(h => deck.push(...h.slice(3 * block, 3 * block + 3)));
  gleich(deck.slice().sort(), BLATT().sort(), "die vier Blätter sind ein Spiel");
  return neu(deck, 3, regeln);
}
function vorbehalte(...wuensche) {
  let z = gegeben();
  wuensche.forEach((x, p) => { z = tue(z, p, x); });
  return z;
}
function stiche(z, ...liste) {
  for (const text of liste) {
    const folge = w(text), erster = z.ausspiel;
    folge.forEach((k, i) => { z = tue(z, (erster + i) % 4, "spiele " + k); });
  }
  return z;
}
const zeichen = z => Array.from(Spiele.sicht(z, -1).partei);

test("P1, P2 Vorrang", () => {
  let z = vorbehalte("hochzeit", "gesund", "solo d", "gesund");
  gleich([z.allein, z.hochzeit, z.trumpf, z.amZug, z.ruf[0]], [2, -1, "d", 0, "vorbehalt"]);
  for (const p of [1, 2, 3, -1]) {
    const s = Spiele.sicht(z, p);
    ok(s.wunsch !== "hochzeit" && !Array.from(s.verlauf).some(e => e.includes("hochzeit")), "Platz " + p);
  }
  gleich(zeichen(z), ["kontra", "kontra", "re", "kontra"]);
  z = vorbehalte("gesund", "solo a", "solo d", "gesund");
  gleich([z.allein, z.trumpf], [1, "a"]);
});

test("P3 stilles Solo", () => {
  let z = vorbehalte("gesund", "gesund", "gesund", "gesund");
  gleich(zeichen(z), ["", "", "", ""]);
  gleich([Spiele.sicht(z, 0).partei[0], Spiele.sicht(z, 1).partei[1]], ["re", "kontra"]);
  z = stiche(z, "kD oA oK oD", "kD o9 oZ oK");
  gleich(zeichen(z), ["re", "", "", ""]);
});

test("P4, P5 Hochzeit mit Partner", () => {
  const hochzeit = () => vorbehalte("hochzeit", "gesund", "gesund", "gesund");
  let z = stiche(hochzeit(), "hZ oA oB oK");
  gleich([z.klaer, z.partner], [0, -1]);
  z = stiche(z, "o9 pD hB hB");
  gleich([z.klaer, z.partner], [2, 1]);
  gleich(zeichen(z), ["re", "re", "kontra", "kontra"]);
  const zaehle = z => Doko.ergebnis(Object.assign(kopie(z), { phase: "ende" })).rechnung.map(r => r[0]);
  ok(!zaehle(z).some(t => t.startsWith("Fuchs")), "Fuchs vom späteren Partner zählt nicht");
  z = stiche(hochzeit(), "hZ oA oB oK", "o9 o9 hZ oB");
  gleich([z.klaer, z.partner], [2, 2]);
  ok(zaehle(z).some(t => t.startsWith("Fuchs")), "Fuchs zählt");
  const posten = Doko.ergebnis(Object.assign(kopie(z), { phase: "ende" }));
  ok(posten.rechnung.some(r => r[0] === "Fuchs" && Math.abs(r[1]) === 1));
});

test("P6, P7 Klärungsstich", () => {
  const hochzeit = () => vorbehalte("hochzeit", "gesund", "gesund", "gesund");
  let z = stiche(hochzeit(), "hZ oA oB oK", "kD o9 oK oB", "kD kB hB hB");
  gleich([z.klaer, z.partner], [3, -1]);
  gleich(zeichen(z), ["re", "kontra", "kontra", "kontra"]);
  gleich(sagen(z, 0), alle("re"));
  const fertig = Doko.ergebnis(Object.assign(kopie(z), { phase: "ende" }));
  strictEqual(Math.abs(fertig.punkte[0]), 3 * Math.abs(fertig.punkte[1]));
  ok(!fertig.rechnung.some(r => /Fuchs|Damen|Doppelkopf/.test(r[0])), "keine Sonderpunkte");
  z = stiche(hochzeit(), "kZ kA k9 kK");
  gleich([z.klaer, z.partner], [1, 1]);
  gleich(sagen(z, 2), alle("kontra"));
});

test("P8 nicht erlaubt", () => {
  let z = gegeben();
  for (const [p, h] of [[1, "gesund"], [1, "hochzeit"], [0, "sage re"]]) strictEqual(Spiele.handle(z, p, h), null, p + " " + h);
  z = vorbehalte("gesund", "gesund", "gesund", "gesund");
  strictEqual(Spiele.handle(z, 1, "spiele pD"), null);
  ok(Spiele.handle(z, 0, "sage re"));
});

test("P9 jede Sicht trägt, woraus erlaubt und zwischenruf rechnen", () => {
  for (const z of [gegeben(), vorbehalte("gesund", "gesund", "gesund", "gesund")])
    for (const p of [0, 1, 2, 3, -1]) {
      const s = Spiele.sicht(z, p);
      for (const feld of ["spaet", "neunen", "dulle2"]) ok(feld in s, feld);
    }
});

// ---------- W: Wertung ----------

// Re sind die Plätze 0 und 1. stiche: [Re, Kontra]
function werte(re, kontra, ansage = [0, 0], mehr = {}, stichzahl) {
  const n = stichzahl || [re ? 6 : 0, kontra ? 6 : 0];
  return Doko.ergebnis(lage(Object.assign({ phase: "ende", amZug: -1, augen: [re, 0, kontra, 0], stiche: [n[0], 0, n[1], 0], ansage }, mehr)));
}
function punkte(e, re, kontra, was) {
  gleich([e.punkte[0], e.punkte[2]], [re, kontra], was);
  const wert = e.punkte[0] / (e.punkte.filter(p => p === e.punkte[0]).length === 1 ? 3 : 1);
  const vonKontra = e.sieger.length && e.partei[e.sieger[0]] === "kontra";
  strictEqual(e.rechnung.reduce((s, r) => s + r[1], 0), vonKontra ? 0 - wert : wert, was + " Summe");
}

test("W1 bis W14 Ziele und Ansagen", () => {
  [["W1", 121, 119, [0, 0], 1, -1], ["W2", 120, 120, [0, 0], -2, 2], ["W3a", 120, 120, [0, 1], 3, -3], ["W3b", 119, 121, [0, 1], -4, 4],
   ["W4", 120, 120, [1, 1], -6, 6], ["W5a", 151, 89, [1, 0], 4, -4], ["W5b", 150, 90, [1, 0], 3, -3], ["W6a", 151, 89, [2, 0], 5, -5],
   ["W6b", 150, 90, [2, 0], -5, 5], ["W7", 120, 120, [2, 0], -6, 6], ["W8", 170, 70, [3, 0], -6, 6], ["W9", 150, 90, [3, 1], -9, 9],
   ["W10", 57, 183, [0, 3], -8, 8], ["W12a", 130, 110, [2, 2], 1, -1], ["W12b", 120, 120, [2, 2], 0, 0], ["W13", 160, 80, [3, 2], 2, -2],
   ["W14", 151, 89, [2, 3], 11, -11], ["W21a", 90, 150, [1, 2], 6, -6], ["W21b", 89, 151, [1, 2], -8, 8]]
    .forEach(([was, re, kontra, ansage, a, b]) => {
      punkte(werte(re, kontra, ansage), a, b, was);
    });
});

test("W11, W20 schwarz", () => {
  punkte(werte(240, 0, [5, 0]), 11, -11, "W11a");
  punkte(werte(240, 0, [5, 0], {}, [11, 1]), -8, 8, "W11b");
  punkte(werte(240, 0), 5, -5, "W20a");
  punkte(werte(240, 0, [0, 0], {}, [11, 1]), 4, -4, "W20b");
});

test("W12 ohne Sieger", () => {
  const e = werte(120, 120, [2, 2]);
  gleich(e.sieger, []);
  gleich(e.rechnung, [["Dagegen gehalten: Re 1, Kontra 1", 0]]);
});

// gelegt = je Stich die vier Karten nach Platz
function sonder(re, kontra, gewinner, gelegt, mehr) {
  return Object.assign({ phase: "ende", amZug: -1, augen: [re, 0, kontra, 0], stiche: [6, 0, 6, 0], gewinner,
    gelegt: [0, 1, 2, 3].map(p => gelegt.map(s => w(s)[p])) }, mehr);
}

test("W15 Sonderpunkte gegen den Sieger", () => {
  const e = Doko.ergebnis(lage(sonder(130, 110, [2, 2, 2], ["oA o9 hZ o9", "o9 oA hZ o9", "o9 o9 kB o9"])));
  punkte(e, -2, 2, "W15");
  gleich(e.rechnung, [["Gewonnen", 1], ["Fuchs × 2: Kontra", -2], ["Karlchen: Kontra", -1]]);
  gleich(e.sieger, [0, 1]);
});

test("W16, W17 Solo, W18 stilles Solo", () => {
  const solo = { allein: 0, trumpf: "d" };
  const augen = (a, b) => ({ augen: [a, 0, b, 0] });
  const einzel = e => gleich([e.punkte[1], e.punkte[3]], [e.punkte[2], e.punkte[2]]);
  let e = werte(153, 87, [0, 0], Object.assign(augen(153, 87), solo));
  punkte(e, 6, -2, "W16");
  einzel(e);
  punkte(werte(87, 153, [2, 0], Object.assign(augen(87, 153), solo)), -18, 6, "W17");
  e = Doko.ergebnis(lage(sonder(120, 120, [2], ["oA o9 hZ o9"], { damen: [2, 0, 0, 0] })));
  gleich(e.punkte, [-3, 1, 1, 1]);
  gleich([e.still, e.rechnung], [true, [["Gewonnen", 1]]]);
});

test("W19 Doppelkopf ab 40", () => {
  for (const [stich, augen] of [["pA pA pZ pK", 36], ["pZ pZ kZ hZ", 40], ["oZ oA oA hZ", 42]]) {
    strictEqual(Karten.summe(w(stich)) >= 40, augen >= 40);
    // alle vier in Kontra-Händen oder beim Sieger, damit kein Fuchs mitzählt
    const e = Doko.ergebnis(lage(sonder(121, 119, [0], [stich], { damen: [1, 1, 0, 0] })));
    strictEqual(e.rechnung.some(r => r[0].startsWith("Doppelkopf")), augen >= 40, stich);
  }
});

test("W22 Posten zusammengefasst", () => {
  const e = Doko.ergebnis(lage(sonder(129, 111, [0, 1, 2, 0, 2],
    ["pA pA pZ pZ", "kA kA kZ kZ", "hA hA hZ hZ", "o9 o9 oA o9", "oA o9 o9 o9"])));
  gleich(e.rechnung, [["Gewonnen", 1], ["Doppelkopf: Re 2, Kontra 1", 1], ["Fuchs: Re 1, Kontra 1", 0]]);
  punkte(e, 2, -2, "W22");
});

// ---------- T: Tisch ----------

const MENSCH = { name: "Spieler" }, STARK = { stufe: "stark" };
function tisch(plaetze, handlungen, regeln, karten) {
  const t = Tisch.neu("doko", { karten: (karten || Array.from(Spiele.mische("doko", regeln || {}, zufallAus(4)))).join(""), geber: 3, handlungen },
    plaetze, Object.assign({ neunen: true, dulle2: false }, regeln));
  ok(t.heil);
  return t;
}
const GESUND = [0, 1, 2, 3].map(p => p + " gesund");

test("T1 Ansage, während der Computer rechnet", () => {
  const erste = karten(vorbehalte("gesund", "gesund", "gesund", "gesund"), 0)[0];
  const deck = [];
  for (let block = 0; block < 4; block++) BLAETTER.forEach(h => deck.push(...h.slice(3 * block, 3 * block + 3)));
  const t = tisch([MENSCH, STARK, MENSCH, STARK], GESUND.concat("0 spiele " + erste), {}, deck);
  const h = t.auftrag().erlaubt[0];
  t.ruhe(true);
  strictEqual(t.auftrag(), null);
  strictEqual(t.antworte(h), false, "späte Antwort verfällt");
  strictEqual(t.sicht().hand.length, 0, "kein Blatt offen");
  t.ruhe(false);
  strictEqual(t.auftrag().platz, 1);
});

test("T4 Außer der Reihe: keine Karte, öffentlich bleibt alles gleich", () => {
  const t = tisch([MENSCH, MENSCH, MENSCH, MENSCH], GESUND);
  const vorher = JSON.stringify(t.sicht());
  for (let p = 0; p < 4; p++) {
    ok(t.rufe(p));
    const s = t.sicht();
    strictEqual(s.platz, p);
    if (p !== 0) strictEqual(t.handle("spiele " + s.hand[0]), false);
    t.verdecke();
    strictEqual(JSON.stringify(t.sicht()), vorher);
  }
});

test("T7 Den letzten Stich legt der Tisch", () => {
  for (const neunen of [true, false]) {
    const zufall = zufallAus(9), regeln = { neunen };
    for (let lauf = 0; lauf < 20; lauf++) {
      const deck = Array.from(Spiele.mische("doko", regeln, zufall)), folge = [];
      let z = neu(deck, 3, regeln), bis = -1;
      while (z.phase !== "ende") {
        if (bis < 0 && z.gewinner.length === (neunen ? 11 : 9) && !z.stich.length) bis = folge.length;
        const [p, h] = zug(z, zufall);
        z = tue(z, p, h);
        folge.push(p + " " + h);
      }
      const t = tisch([MENSCH, STARK, MENSCH, STARK], folge.slice(0, bis), regeln, deck);
      strictEqual(t.wartetAuf(), -1);
      strictEqual(t.auftrag(), null);
      t.schluss();
      strictEqual(t.speicher().handlungen.length, bis + 4);
      strictEqual(JSON.stringify(t.ergebnis()), JSON.stringify(Spiele.ergebnis(z)));
    }
  }
});

// ---------- Dauerprüfung und Zwillingstest ----------

const REGELN = lauf => ({ neunen: lauf % 3 !== 2, dulle2: lauf % 2 === 1 });

// Wie erlaubt() über spiele.js, aber ohne Kopien: Der Weg über den Zwischenstand kostet ein Vielfaches
function frei(z, p) {
  return Array.from(Doko.erlaubt(Object.assign(Doko.sicht(z, p), { platz: p, phase: z.phase, amZug: z.amZug })));
}

// Zufallsspiel: meist gesund, ab und zu eine Ansage, auch außer der Reihe
function zug(z, zufall) {
  if (z.phase === "vorbehalt") {
    const e = frei(z, z.amZug);
    return [z.amZug, e.includes("hochzeit") && zufall() < 0.6 ? "hochzeit" : zufall() < 0.85 ? "gesund" : eins(e, zufall)];
  }
  if (zufall() < 0.06) {
    const p = Math.floor(zufall() * 4), s = frei(z, p).filter(h => h.startsWith("sage "));
    if (s.length) return [p, zufall() < 0.7 ? s[0] : eins(s, zufall)];
  }
  return [z.amZug, eins(frei(z, z.amZug).filter(h => h.startsWith("spiele ")), zufall)];
}

const AUGEN_DA = z => z.augen.reduce((a, b) => a + b, 0) + Karten.summe([].concat(z.stich, ...z.hand));
const VOLL = z => [].concat(...z.hand, ...z.gelegt).sort().join();

function pruefeEnde(z) {
  const e = Spiele.ergebnis(z), p = Array.from(e.punkte), rechnung = Array.from(e.rechnung);
  strictEqual(p.reduce((a, b) => a + b, 0), 0, "Punktsumme");
  ok(p.every(x => Math.abs(x % 2) === Math.abs(p[0] % 2)), "alle gerade oder alle ungerade: " + p);
  const partei = Array.from(e.partei), sieger = Array.from(e.sieger).map(q => partei[q]);
  ok(sieger.every(x => x === sieger[0]), "nur eine Partei gewinnt");
  ok(rechnung.length <= 9, "Rechnung höchstens neun Zeilen und die Summe");
  const res = partei.filter(x => x === "re").length;
  const wert = p[partei.indexOf("re")] / (res === 1 ? 3 : 1);
  strictEqual(rechnung.reduce((a, r) => a + r[1], 0), sieger[0] === "kontra" ? 0 - wert : wert, "Summe ist der Wert " + JSON.stringify(rechnung));
  strictEqual(e.seiten[0] + e.seiten[1], 240);
  return e;
}

test("Dauerprüfung: 10.000 Zufallsspiele", () => {
  const zufall = zufallAus(1), gesehen = { solo: 0, hochzeit: 0, allein: 0, still: 0, ansage: 0, spaet: 0, ohneSieger: 0 };
  const S = Spiele.SPIELE.doko, BEI = ["", "", "90", "60", "30", "schwarz"];
  for (let lauf = 0; lauf < 10000; lauf++) {
    // Die ersten Spiele gehen Schritt für Schritt über spiele.js, die übrigen ändern den Zustand direkt
    const regeln = REGELN(lauf), genau = lauf < 300, alles = BLATT(regeln).sort().join();
    let z = neu(Array.from(Spiele.mische("doko", regeln, zufall)), lauf % 4, regeln);
    const start = genau ? kopie(z) : null, folge = [], frueher = [null, null, null, null];
    while (z.phase !== "ende") {
      if (genau && z.phase === "spiel") {
        const s = Spiele.sicht(z, -1), kann = [0, 1, 2, 3].map(p => sagen(z, p));
        if (kann.some(x => x.length)) ok(Doko.zwischenruf(s), "zwischenruf ist an, wenn jemand darf");
        // Was außer der Reihe ging, geht am eigenen Zug noch, ist schon gesagt oder durch "spaet" erloschen
        const dran = z.amZug;
        if (frueher[dran]) {
          const nr = Doko.partei(z, dran) === "re" ? 0 : 1;
          for (const x of frueher[dran]) ok(kann[dran].includes(x) || z.ansage[nr] >= Math.max(1, BEI.indexOf(x)) || z.spaet[nr], "Frist versäumt: " + x);
          frueher[dran] = null;
        }
        kann.forEach((x, p) => { if (p !== dran && x.length) frueher[p] = x; });
      }
      const [p, h] = zug(z, zufall);
      if (genau) {
        const vorher = JSON.stringify(z), nach = tue(z, p, h);
        strictEqual(JSON.stringify(z), vorher, "alter Zustand unverändert");
        strictEqual(VOLL(nach), alles, "Karten vollzählig");
        folge.push([p, h]);
        z = nach;
      } else {
        S.handle(z, p, h);
      }
      if (genau || !z.stich.length) strictEqual(AUGEN_DA(z), 240);
    }
    strictEqual(VOLL(z), alles);
    strictEqual(z.gewinner.length, regeln.neunen ? 12 : 10);
    ok(z.verlauf.length <= 66);
    const e = pruefeEnde(z);
    gesehen.solo += z.allein >= 0;
    gesehen.hochzeit += z.klaer > 0;
    gesehen.allein += z.klaer > 0 && z.partner < 0;
    gesehen.still += e.still;
    gesehen.ansage += z.ansagen.length > 0;
    gesehen.spaet += z.spaet[0] || z.spaet[1];
    gesehen.ohneSieger += e.sieger.length === 0;
    if (genau && lauf % 10 === 0) {
      const wieder = folge.reduce((a, [p, h]) => tue(a, p, h), start);
      strictEqual(JSON.stringify(wieder), JSON.stringify(z), "Nachspielen ergibt dasselbe");
    }
  }
  for (const was in gesehen) ok(gesehen[was] > 20, was + " kam vor: " + gesehen[was]);
});

// Ein Zwilling: alles, was "platz" nicht weiß, neu verteilt, ohne Öffentlichem zu widersprechen.
// Die Handlung "p h" muss auch in ihm erlaubt sein. null = kein passender gefunden.
function zwilling(z, platz, p, h, zufall) {
  const fremde = [0, 1, 2, 3].filter(q => q !== platz);
  const gelegteDamen = z.gelegt.map(l => l.filter(k => k === "kD").length);
  const karte = h.startsWith("spiele ") && p !== platz ? h.slice(7) : "";
  for (let versuch = 0; versuch < 40; versuch++) {
    const n = kopie(z);
    let topf = [].concat(...fremde.map(q => z.hand[q]));
    if (karte) topf = Array.from(Karten.ohne(topf, karte));
    topf = Array.from(Karten.mische(topf, zufall));
    for (const q of fremde) {
      const zahl = z.hand[q].length - (karte && q === p ? 1 : 0);
      n.hand[q] = topf.splice(0, zahl).concat(karte && q === p ? [karte] : []);
      n.damen[q] = n.hand[q].filter(k => k === "kD").length + gelegteDamen[q];
    }
    if (!passtZumOeffentlichen(n, fremde, zufall)) continue;
    // Eine Ansage verrät die Partei des Sprechers: Die muss im Zwilling dieselbe sein
    if (h.startsWith("sage ") && Doko.partei(n, p) !== Doko.partei(z, p)) continue;
    if (Spiele.handle(n, p, h)) return n;
  }
  return null;
}

function passtZumOeffentlichen(n, fremde, zufall) {
  if (n.hochzeit >= 0 && n.damen[n.hochzeit] !== 2) return false;
  if (n.allein < 0 && n.hochzeit < 0 && n.ansagen.some(([q, seite]) => (n.damen[q] > 0) !== (seite === "re"))) return false;
  // Die Art eines unterlegenen Vorbehalts kennt niemand: neu ziehen
  const reihe = [1, 2, 3, 4].map(j => (n.geber + j) % 4);
  for (const q of fremde) {
    if (n.ruf[q] !== "vorbehalt" || q === n.allein || q === n.hochzeit) continue;
    const moeglich = [];
    if (n.damen[q] === 2) moeglich.push("hochzeit");
    const darfSolo = n.phase === "vorbehalt" || (n.allein >= 0 && reihe.indexOf(q) > reihe.indexOf(n.allein));
    if (darfSolo) moeglich.push(..."ohpkdba".split("").map(t => "solo " + t));
    if (!moeglich.length) return false;
    n.wunsch[q] = eins(moeglich, zufall);
  }
  return true;
}

// Gibt die Zahl der Stellen, an denen sich eine Sicht unterscheidet, und wie viele wirklich getauscht waren
function vergleiche(lauf, zufall, regeln, karten) {
  let z = neu(karten || Array.from(Spiele.mische("doko", regeln, zufall)), lauf % 4, regeln);
  let abweichungen = 0, getauscht = 0, ohne = 0;
  const bild = (x, p) => JSON.stringify(Spiele.sicht(x, p));
  while (z.phase !== "ende") {
    const [p, h] = zug(z, zufall);
    const letzterVorbehalt = z.phase === "vorbehalt" && p === z.geber;
    const nach = Spiele.handle(z, p, h);
    for (const q of [0, 1, 2, 3, -1]) {
      const anders = zwilling(z, q, p, h, zufall);
      if (!anders) { ohne++; continue; }
      if (JSON.stringify(anders.hand) !== JSON.stringify(z.hand)) getauscht++;
      if (bild(anders, q) !== bild(z, q)) abweichungen++;
      // Dieselbe Handlung in beiden: erst so fällt auf, wenn das Ergebnis eines Stichs an Verdecktem hängt
      else if (!letzterVorbehalt && nach.phase !== "ende" && bild(Spiele.handle(anders, p, h), q) !== bild(nach, q)) abweichungen++;
    }
    z = nach;
  }
  return { abweichungen, getauscht, ohne };
}

test("Zwillingstest nach jeder Handlung", () => {
  const zufall = zufallAus(2);
  let getauscht = 0, ohne = 0, stellen = 0;
  for (let lauf = 0; lauf < 100; lauf++) {
    const r = vergleiche(lauf, zufall, REGELN(lauf));
    strictEqual(r.abweichungen, 0, "Lauf " + lauf);
    getauscht += r.getauscht;
    ohne += r.ohne;
  }
  stellen = getauscht + ohne;
  ok(getauscht > 12000, "der Zwillingstest tauscht wirklich: " + getauscht);
  ok(ohne < stellen / 50, "fast immer findet sich ein Zwilling: ohne " + ohne + " von " + stellen);
});

// Stilles Solo mit zwei Herz-Zehnen in fremden Händen: nur so kann man das Leck bei dulle2 sehen
function stillesBlatt(zufall) {
  const k = Array.from(Karten.mische(BLATT(), zufall));
  const tausche = (i, j) => { [k[i], k[j]] = [k[j], k[i]]; };
  // Die ersten drei Karten gehen an Geber + 1, die nächsten an Geber + 2
  tausche(0, k.indexOf("kD"));
  tausche(1, k.indexOf("kD", 1));
  tausche(3, k.indexOf("hZ"));
  tausche(6, k.indexOf("hZ", 4));
  return k;
}

test("Eingebaute Lecks fallen im Zwillingstest auf", () => {
  const S = Spiele.SPIELE.doko, echtSicht = S.sicht, echtHandle = S.handle;
  const je = (z, seite) => z.augen.reduce((a, x, p) => a + (Doko.partei(z, p) === seite ? x : 0), 0);
  const mehr = was => (z, p) => Object.assign(echtSicht(z, p), was(z, p));
  const lecks = {
    "Augen je Partei": { sicht: mehr(z => ({ seiten: z.phase === "vorbehalt" ? [] : [je(z, "re"), je(z, "kontra")] })) },
    "Partei der anderen": { sicht: mehr(z => ({ parteien: z.phase === "vorbehalt" ? [] : [0, 1, 2, 3].map(q => Doko.partei(z, q)) })) },
    "unterlegener Vorbehalt": { sicht: mehr(z => ({ unterlegen: z.phase === "spiel" ? z.wunsch.map(x => x === "hochzeit" ? x : "") : [] })) },
    "erlaubte Karten des Nächsten": { sicht: mehr(z => ({ naechste: z.phase === "spiel" ? z.hand[z.amZug].filter(k => !z.stich.length || Doko.gruppe(k, z.trumpf) === Doko.gruppe(z.stich[0], z.trumpf)).sort() : [] })) },
    "zweite Herz-Zehn nicht im stillen Solo": { handle: (z, p, h) => {
      const still = z.allein < 0 && z.hochzeit < 0 && z.damen.includes(2), dulle2 = z.regeln.dulle2;
      if (still) z.regeln.dulle2 = false;
      echtHandle(z, p, h);
      z.regeln.dulle2 = dulle2;
    } }
  };
  try {
    for (const was in lecks) {
      Object.assign(S, { sicht: echtSicht, handle: echtHandle }, lecks[was]);
      const zufall = zufallAus(7);
      let gefunden = 0, lauf = 0;
      while (gefunden < 3 && lauf < 400) {
        const still = was.startsWith("zweite");
        gefunden += vergleiche(still ? 3 : lauf, zufall, still ? { neunen: true, dulle2: true } : REGELN(lauf), still ? stillesBlatt(zufall) : null).abweichungen;
        lauf++;
      }
      ok(gefunden >= 3, was + ": nur " + gefunden + " Funde in " + lauf + " Spielen");
    }
  } finally {
    Object.assign(S, { sicht: echtSicht, handle: echtHandle });
  }
});

// Dass der Knopf nicht verraten darf, wer wirklich könnte, zeigt sich nur in seltenen Lagen: darum eine gestellte.
// Kontra hat spät erwidert, nur Re kann noch absagen; die Re-Plätze haben in diesem Stich schon gelegt.
test("Leck: Ansage nur, wenn wirklich jemand kann", () => {
  const hand = [["kD"], ["kD"], ["pA", "pK"], ["hA", "hK"]].map(h => h.concat(Array(8).fill("kA")));
  const z = lage({ hand, stich: ["o9", "o9"], amZug: 2, ansage: [1, 1], spaet: [false, true], ansagen: [[0, "re", 1], [2, "kontra", 1]] });
  const knopf = z => [0, 1, 2, 3].some(q => Doko.staende(Spiele.sicht(z, -1), Doko.partei(z, q), z.hand[q].length).length > 0);
  const zufall = zufallAus(8);
  let gefunden = 0;
  for (let i = 0; i < 50; i++) {
    const anders = zwilling(z, -1, 2, "spiele " + karten(z, 2)[0], zufall);
    if (anders && knopf(anders) !== knopf(z)) gefunden++;
    if (anders) strictEqual(Doko.zwischenruf(Spiele.sicht(anders, -1)), Doko.zwischenruf(Spiele.sicht(z, -1)));
  }
  ok(gefunden > 5, "nur " + gefunden);
});
