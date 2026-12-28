"use strict";
const test = require("node:test");
const { deepStrictEqual, strictEqual, ok } = require("node:assert");
const { lade } = require("./lade.js");
const Karten = lade("karten"), Spiele = lade("spiele"), Runde = lade("runde"), Tisch = lade("tisch"), S = Spiele.SPIELE.sechs;

const gleich = (a, b, was) => deepStrictEqual(JSON.parse(JSON.stringify(a)), b, was);
const BLATT = Array.from(S.blatt({}));
const liste = text => text ? text.split(" ") : [];
function zufallAus(saat) {      // mulberry32: jeder Lauf dieselben Spiele
  return () => {
    saat = saat + 0x6D2B79F5 | 0;
    let t = Math.imul(saat ^ saat >>> 15, 1 | saat);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Lage am Ausspiel von Platz 0, Trumpf Herz
function lage(hand0, hand1, mehr = {}) {
  const z = Spiele.neu("sechs", BLATT, 1, {}, 2);
  return Object.assign(z, { hand: [liste(hand0), liste(hand1)], talon: liste("o9 oB hZ hA") }, mehr);
}
const erlaubt = z => Array.from(Spiele.sicht(z, z.amZug).erlaubt);
const tu = (z, ...handlungen) => handlungen.reduce((s, h) => {
  const n = Spiele.handle(s, s.amZug, h);
  ok(n, h + " ist erlaubt, erlaubt ist " + erlaubt(s).join(", "));
  return n;
}, z);
const karten = z => erlaubt(z).filter(h => h.startsWith("spiele ")).map(h => h.slice(7)).sort();
const stand = (z, p) => z.augen[p] + (z.stiche[p] ? z.angesagt[p] : 0);
const punkte = z => Array.from(Spiele.ergebnis(z).punkte);

test("Z1 Geben", () => {
  const z = Spiele.neu("sechs", BLATT, 1, {}, 2);
  gleich(Spiele.sicht(z, 0).hand, liste("kA kZ kK pA pZ pK"));
  gleich(Spiele.sicht(z, 1).hand, liste("kD kB k9 pD pB p9"));
  gleich([z.trumpf, z.talon.length, z.talon[0], z.talon[11], z.amZug, z.phase], ["h", 12, "hZ", "hA", 0, "ausspiel"]);
  strictEqual(Spiele.sicht(z, -1).trumpfkarte, "hA");
  ok(Spiele.passt("sechs", {}, BLATT));
});

test("Z2 Ansage vor dem ersten Stich zählt erst mit einem Stich", () => {
  let z = tu(lage("hK hD kA", "k9 pA pK"), "paar h");
  gleich([stand(z, 0), erlaubt(z).filter(h => h.startsWith("spiele")).sort()], [0, ["spiele hD", "spiele hK"]]);
  z = tu(z, "spiele hD", "spiele k9");
  strictEqual(stand(z, 0), 43);
});

test("Z3 Zugeben offen, leer, zugedeckt", () => {
  const hand = "hA hZ kB k9 pA pK";
  const nach = mehr => karten(tu(lage("hD", hand, mehr), "spiele hD"));
  gleich(nach({}), liste(hand).sort());
  gleich(nach({ talon: [] }), ["hA", "hZ"]);
  gleich(nach({ zu: 0 }), ["hA", "hZ"]);
});

test("Z4 Der Gewinner zieht zuerst", () => {
  const z = tu(lage("kA", "k9"), "spiele kA", "spiele k9");
  gleich([z.hand, z.neu, z.talon], [[["o9"], ["oB"]], ["o9", "oB"], ["hZ", "hA"]]);
  gleich([Spiele.sicht(z, 0).neu, Spiele.sicht(z, 1).neu, Spiele.sicht(z, -1).neu], ["o9", "oB", ""]);
});

test("Z5 Trumpfneun tauschen", () => {
  const darf = mehr => erlaubt(lage("h9 kA", "k9 pA", mehr)).includes("tausche");
  gleich([darf({}), darf({ stiche: [1, 0], talon: liste("o9 hA") }), darf({ stiche: [1, 0], zu: 1 }), darf({ stiche: [1, 0], talon: [] })], [false, true, false, false]);
  const z = tu(lage("h9 kA", "k9 pA", { stiche: [1, 0] }), "tausche");
  gleich([z.hand[0], z.talon, z.tausch], [["kA", "hA"], liste("o9 oB hZ h9"), ["hA", ""]]);
  gleich(z.verlauf, ["0 tausche", "0 nimmt hA"]);
});

test("Z6 Strenges Bedienen", () => {
  const nach = hand => karten(tu(lage("kZ", hand, { talon: [] }), "spiele kZ"));
  gleich(nach("kA kD k9 hA"), ["kA"]);
  gleich(nach("kD k9 hA"), ["k9", "kD"]);
  gleich(nach("pA h9 hA"), ["h9", "hA"]);
  gleich(nach("pA o9"), ["o9", "pA"]);
});

const melde = mehr => tu(lage("kA pA", "kB pB", Object.assign({ stiche: [3, 1], augen: [66, 33] }, mehr)), "melde");

test("Z7, Z8 Melden richtig und falsch", () => {
  gleich(punkte(melde({})), [1, 0]);
  gleich(punkte(melde({ augen: [66, 32] })), [2, 0]);
  gleich(punkte(melde({ augen: [66, 0], stiche: [3, 0], angesagt: [0, 40] })), [3, 0]);
  gleich(punkte(melde({ augen: [65, 20] })), [0, 2]);
  gleich(punkte(melde({ augen: [65, 0], stiche: [3, 0] })), [0, 3]);
  const e = Spiele.ergebnis(melde({ augen: [65, 20] }));
  gleich([e.sieger, e.augen, e.rechnung.at(-1)], [[1], [65, 20], ["falsch gemeldet", 2]]);
});

test("Z9 Paar ansagen und sofort melden", () => {
  const z = tu(lage("kK kD pA", "kB pB o9", { augen: [46, 14], stiche: [2, 1] }), "paar k", "melde");
  gleich([Spiele.ergebnis(z).augen, punkte(z)], [[66, 14], [2, 0]]);
  gleich(Spiele.ergebnis(z).rechnung.map(r => r[0]), ["Augen 46 : 14", "Ansagen 20 : 0", "Stand 66 : 14", "gemeldet"]);
});

// A = Platz 0 deckt zu, B ist stichlos und macht danach den ersten Stich (kA, 14 Augen nach ZB kA+D)
function nachDemZudecken(augenA) {
  const z = tu(lage("kD pA", "kA pB", { augen: [augenA, 0], stiche: [3, 0] }), "zudecke", "spiele kD", "spiele kA");
  gleich([z.amZug, z.augen[1], z.zuOhneStich], [1, 14, true]);
  return Spiele.handle(Object.assign(z, { amZug: 0 }), 0, "melde");
}

test("Z10 Zudecker meldet", () => {
  gleich(punkte(nachDemZudecken(66)), [2, 0]);
  gleich(punkte(nachDemZudecken(60)), [0, 3]);
});

test("Z11, Z25 Der Gegner des Zudeckers meldet", () => {
  const b = (augen, stiche, ohne) => punkte(tu(lage("kA pA", "kB pB", { augen, stiche, zu: 0, zuOhneStich: ohne, amZug: 1 }), "melde"));
  gleich(b([10, 68], [1, 3], false), [0, 2]);
  gleich(b([10, 68], [1, 3], true), [0, 3]);      // hatte beim Zudecken keinen Stich
  gleich(b([10, 60], [1, 3], false), [2, 0]);
  gleich(b([0, 60], [0, 3], false), [3, 0]);
});

// Letzter Stich: Platz 0 spielt aus, der Talon ist leer
function letzter(a, b, augen, mehr = {}) {
  return tu(lage(a, b, Object.assign({ augen, stiche: [4, 4], gewinner: Array(11).fill(0), talon: [] }, mehr)), "spiele " + a, "spiele " + b);
}

test("Z12 bis Z14, Z17 Karten zu Ende, Talon war offen", () => {
  let z = letzter("kZ", "kK", [51, 55]);
  gleich([Spiele.ergebnis(z).augen, punkte(z), z.phase, z.amZug], [[75, 55], [1, 0], "ende", -1]);
  z = letzter("kK", "k9", [51, 65]);
  gleich([Spiele.ergebnis(z).augen, punkte(z), Array.from(Spiele.ergebnis(z).sieger), z.grund], [[65, 65], [0, 0], [], "gleich viel"]);
  strictEqual(S.runde.geber(1, Spiele.ergebnis(z)), 1, "derselbe gibt noch einmal");
  z = letzter("kK", "k9", [40, 76]);
  gleich([Spiele.ergebnis(z).augen, punkte(z), z.grund], [[54, 76], [0, 1], "mehr Augen"]);
  strictEqual(S.runde.geber(1, Spiele.ergebnis(z)), 0);
  z = letzter("kZ", "kK", [51, 75]);
  gleich([Spiele.ergebnis(z).augen, punkte(z)], [[75, 75], [0, 0]]);
  z = letzter("kZ", "kK", [47, 79]);
  gleich([Spiele.ergebnis(z).augen, punkte(z)], [[71, 79], [0, 1]]);
  gleich(Spiele.ergebnis(z).rechnung.map(r => r[0]), ["Augen 61 : 79", "Letzter Stich 10 : 0", "Stand 71 : 79", "mehr Augen"]);
});

test("Z15, Z16, Z26 Karten zu Ende, zugedeckt", () => {
  const zu = (augen, ohne, a = "kZ", b = "kK") => letzter(a, b, augen, { zu: 0, zuOhneStich: ohne });
  let z = zu([52, 20], false);
  gleich([Spiele.ergebnis(z).augen, punkte(z), z.grund], [[66, 20], [2, 0], "gemeldet"]);
  z = zu([51, 20], false);
  gleich([Spiele.ergebnis(z).augen, punkte(z), z.grund], [[65, 20], [0, 2], "zugedeckt, nicht geschafft"]);
  gleich(punkte(zu([51, 20], true)), [0, 3]);
  gleich(punkte(zu([66, 20], false, "k9", "kZ")), [0, 2]);
});

test("Z18 Nach der Ansage", () => {
  const nach = stiche => erlaubt(tu(lage("hK hD h9 kA", "k9", { stiche: [stiche, 0] }), "paar h")).sort();
  gleich(nach(0), ["spiele hD", "spiele hK", "zudecke"]);
  gleich(nach(1), ["melde", "spiele hD", "spiele hK", "zudecke"]);
});

test("Z19 Ansage und Zudecken im selben Ausspiel", () => {
  let z = tu(lage("hK hD kA", "h9 hA pA", { stiche: [1, 0], augen: [11, 0] }), "paar h", "zudecke");
  gleich([stand(z, 0), erlaubt(z).sort()], [51, ["melde", "spiele hD", "spiele hK"]]);
  z = tu(z, "spiele hK");
  gleich(karten(z), ["hA"]);
});

test("Z20 Tauschen, Zudecken, die Neun ausspielen", () => {
  const z = tu(lage("h9 k9 kA", "kB pA", { stiche: [1, 0] }), "tausche", "zudecke", "spiele k9");
  const s = Spiele.sicht(z, -1);
  gleich([s.tausch[0], s.trumpfkarte, s.zu], ["hA", "h9", 0]);
});

test("Z21 Letzte Trumpfkarte beim Verlierer", () => {
  const z = tu(lage("kA pA", "k9 pB", { talon: ["o9", "hA"] }), "spiele kA", "spiele k9");
  const s = Spiele.sicht(z, 0);
  gleich([s.talon, s.trumpf, s.trumpfkarte, z.hand[1].includes("hA")], [0, "h", "", true]);
});

test("Z22 Stechen", () => {
  const sieger = (a, b, mehr) => tu(lage(a, b, mehr), "spiele " + a, "spiele " + b.split(" ")[0]).amZug;
  gleich([sieger("kA", "h9"), sieger("k9", "pA")], [1, 0]);
  gleich(karten(tu(lage("hK", "pA h9", { talon: [] }), "spiele hK")), ["h9"]);
});

test("Z23 Ohne eigenen Stich weder Melden noch Tauschen, im Nachspiel keine Ansagen", () => {
  let z = lage("h9 hK hD kA", "k9 h9 pK pD");
  ok(!erlaubt(z).some(h => h === "melde" || h === "tausche"));
  z = tu(z, "spiele kA");
  ok(erlaubt(z).every(h => h.startsWith("spiele ")));
});

test("Trumpfkarte bleibt nach dem Zudecken, Verlauf und Marken laufen mit dem Stich weiter", () => {
  let z = tu(lage("kK kD pA", "k9 pB o9"), "paar k", "spiele kK");
  gleich(Spiele.sicht(z, 1).marken, [20, 0]);
  z = tu(z, "spiele k9");
  gleich([z.marken, z.paare], [[0, 20], [["k"], []]]);
  z = tu(z, "zudecke");
  strictEqual(Spiele.sicht(z, -1).trumpfkarte, "hA");
});

test("Runde bis 7, Geber nach 0 Punkten derselbe", () => {
  ok(!S.runde.zuEnde([[3, 0], [3, 6]].slice(0, 1)) && S.runde.zuEnde([[3, 0], [3, 0], [1, 0]]) && S.runde.zuEnde([[0, 3], [0, 3], [0, 1]]));
  ok(!S.runde.beenden([[3, 0], [3, 0]]));
});

test("Am Tisch: Die letzte Antwort legt schluss(), Ansagen bleiben beim selben Spieler", () => {
  const zufall = zufallAus(5), plaetze = [{ name: "Spieler 1" }, { name: "Spieler 2" }];
  let gelegt = 0, mitten = 0;
  for (let lauf = 0; lauf < 100; lauf++) {
    const spiel = Runde.gib("sechs", {}, lauf % 2, zufall), tisch = Tisch.neu("sechs", spiel, plaetze, {});
    while (tisch.sicht().phase !== "ende" && !tisch.nurNochSchluss()) {
      const wer = tisch.sicht().amZug;
      if (tisch.wartetAuf() >= 0) ok(tisch.deckeAuf());
      const s = tisch.sicht();
      ok(s.phase !== "nachspiel" || s.hand.length > 1, "die letzte Antwort gibt niemand selbst");
      const h = waehle(Array.from(s.erlaubt), zufall);
      ok(tisch.handle(h), h);
      if (/^(tausche|paar|zudecke)/.test(h)) {
        mitten++;
        gleich([tisch.sicht().amZug, tisch.wartetAuf()], [wer, -1]);
      }
    }
    if (tisch.nurNochSchluss()) {
      gleich([tisch.sicht().stich.length, tisch.sicht().erlaubt, tisch.wartetAuf()], [1, [], -1]);
      tisch.schluss();
      gelegt++;
    }
    strictEqual(tisch.sicht().phase, "ende");
  }
  ok(gelegt > 5 && mitten > 20, gelegt + " " + mitten);
});

// ---------- Zwillingstest ----------

// Eigene Buchführung des Tests, unabhängig von sicht(): welche Handkarten alle kennen
function merke(bekannt, vor, nach, platz, handlung) {
  const [wort, was] = handlung.split(" ");
  if (wort === "paar") bekannt[platz].add(was + "K").add(was + "D");
  if (wort === "tausche") bekannt[platz].add(vor.talon[vor.talon.length - 1]);
  if (wort === "spiele") bekannt[platz].delete(was);
  if (vor.talon.length && !nach.talon.length && wort === "spiele") {
    const trumpfkarte = vor.talon[vor.talon.length - 1];
    bekannt[nach.hand[0].includes(trumpfkarte) ? 0 : 1].add(trumpfkarte);
  }
}

// Alle Karten, die Platz p kennen darf (p = -1: alle am Tisch)
function darf(z, bekannt, p) {
  if (z.phase === "ende") return new Set(BLATT);
  const d = new Set([].concat(z.gelegt[0], z.gelegt[1]));
  if (z.talon.length) d.add(z.talon[z.talon.length - 1]);
  for (const q of [0, 1]) for (const k of q === p ? z.hand[q] : bekannt[q]) d.add(k);
  return d;
}

// Alles, was p nicht wissen kann, wird neu verteilt.
function zwilling(z, bekannt, p, zufall) {
  const n = JSON.parse(JSON.stringify(z)), orte = [];
  for (const q of [0, 1]) if (q !== p) n.hand[q].forEach((k, i) => { if (!bekannt[q].has(k)) orte.push([n.hand[q], i]); });
  for (let i = 0; i < n.talon.length - 1; i++) orte.push([n.talon, i]);
  const neu = Karten.mische(orte.map(([r, i]) => r[i]), zufall);
  orte.forEach(([r, i], j) => { r[i] = neu[j]; });
  for (const q of [0, 1]) if (q !== p && n.neu[q]) n.neu[q] = n.hand[q][Math.floor(zufall() * n.hand[q].length)] || "";
  return n;
}

const KARTE = /\b[kpho][AZKDB9]\b/g;
const text = (z, p) => JSON.stringify(Spiele.sicht(z, p));

// Selten melden und zudecken, sonst sind die Spiele nach drei Zügen vorbei
function waehle(e, zufall) {
  const h = e[Math.floor(zufall() * e.length)];
  if ((h === "melde" && zufall() > 0.1) || (h === "zudecke" && zufall() > 0.4)) return waehle(e, zufall);
  return h;
}

test("Dauerprüfung: 10.000 Zufallsspiele, Zwillingstest nach jeder Handlung", () => {
  const zufall = zufallAus(1), gruende = new Set(), arten = new Set();
  let verschieden = 0, laengste = 0;
  for (let lauf = 0; lauf < 10000; lauf++) {
    const genau = lauf < 1500, gemischt = Array.from(Spiele.mische("sechs", {}, zufall)), bekannt = [new Set(), new Set()];
    let z = Spiele.neu("sechs", gemischt, lauf % 2, {}, 2), n = 0;
    while (z.phase !== "ende") {
      const s = Spiele.sicht(z, z.amZug);
      ok(s.erlaubt.length > 0);
      const platz = z.amZug, h = waehle(Array.from(s.erlaubt), zufall);
      const vorher = genau ? JSON.stringify(z) : "";
      const nach = Spiele.handle(z, platz, h);
      ok(nach, h);
      if (genau) strictEqual(JSON.stringify(z), vorher, "alter Zustand unverändert");
      merke(bekannt, z, nach, platz, h);
      arten.add(h.split(" ")[0]);
      z = nach;
      n++;
      strictEqual([].concat(...z.hand, z.talon, ...z.gelegt).sort().join(), BLATT.slice().sort().join(), "keine Karte fehlt oder ist doppelt");
      if (!genau) continue;
      for (const p of [0, 1, -1]) {
        const sicht = text(z, p), tausch = zwilling(z, bekannt, p, zufall);
        if (z.phase !== "ende") {
          if (JSON.stringify(tausch) !== JSON.stringify(z)) verschieden++;
          strictEqual(text(tausch, p), sicht, "Zwilling für Platz " + p);
        }
        const erlaubteKarten = darf(z, bekannt, p);
        for (const k of sicht.match(KARTE) || []) ok(erlaubteKarten.has(k), `Platz ${p} darf ${k} nicht kennen: ${sicht}`);
      }
    }
    const e = Spiele.ergebnis(z);
    gruende.add(z.grund);
    laengste = Math.max(laengste, z.verlauf.length);
    ok(e && e.punkte[0] + e.punkte[1] <= 3 && e.rechnung.length <= 5);
    ok(n < 40 && z.gewinner.length <= 12);
    if (z.grund === "mehr Augen" || z.grund === "gleich viel") strictEqual(z.gewinner.length, 12);
  }
  gleich([...gruende].sort(), ["falsch gemeldet", "gemeldet", "gleich viel", "mehr Augen", "zugedeckt, nicht geschafft"]);
  gleich([...arten].sort(), ["melde", "paar", "spiele", "tausche", "zudecke"]);
  ok(laengste <= 60, "der Verlauf passt ganz in die Sicht");
  ok(verschieden > 20000, "der Zwillingstest tauscht wirklich etwas: " + verschieden);
});

test("Nachspielen ergibt dasselbe", () => {
  const zufall = zufallAus(3);
  for (let lauf = 0; lauf < 200; lauf++) {
    const gemischt = Array.from(Spiele.mische("sechs", {}, zufall)), handlungen = [];
    let z = Spiele.neu("sechs", gemischt, 0, {}, 2);
    while (z.phase !== "ende") {
      const h = waehle(erlaubt(z), zufall);
      handlungen.push([z.amZug, h]);
      z = tu(z, h);
    }
    const wieder = handlungen.reduce((s, [p, h]) => Spiele.handle(s, p, h), Spiele.neu("sechs", gemischt, 0, {}, 2));
    strictEqual(JSON.stringify(wieder), JSON.stringify(z));
  }
});

test("Ganze Runden über runde.js", () => {
  const zufall = zufallAus(4);
  for (let lauf = 0; lauf < 20; lauf++) {
    let r = Runde.neu(1, "sechs", {}, [{ name: "Spieler 1" }, { stufe: "stark" }], zufall), spiele = 0;
    while (r.spiel) {
      ok(Runde.gueltig(JSON.parse(JSON.stringify(r))));
      let z = Spiele.neu("sechs", r.spiel.karten.match(/../g), r.spiel.geber, {}, 2);
      while (z.phase !== "ende") z = tu(z, waehle(erlaubt(z), zufall));
      r = Runde.weiter(r, Spiele.ergebnis(z), zufall);
      ok(++spiele < 100);
    }
    ok(Math.max(...Runde.summen(r, null)) >= 7);
  }
});

test("Eingebaute Lecks fallen auf", () => {
  const echt = S.sicht;
  const lecks = {
    "fremde Hand": (z, p) => Object.assign(echt(z, p), { mehr: p >= 0 ? z.hand[1 - p] : z.hand[0] }),
    "oberste Talonkarte": (z, p) => Object.assign(echt(z, p), { mehr: z.talon.length > 1 ? z.talon[0] : "" }),
    "fremde gezogene Karte": (z, p) => Object.assign(echt(z, p), { neu: z.neu[p === 0 ? 1 : 0] }),
    "fremde Hand als Zahl": (z, p) => Object.assign(echt(z, p), { mehr: z.hand[p === 0 ? 1 : 0].filter(k => k[0] === z.trumpf).length })
  };
  try {
    for (const was in lecks) {
      S.sicht = lecks[was];
      const zufall = zufallAus(6);
      let gefunden = 0;
      for (let i = 0; i < 40; i++) {
        let z = Spiele.neu("sechs", Array.from(Spiele.mische("sechs", {}, zufall)), i % 2, {}, 2);
        z = tu(tu(z, "spiele " + z.hand[z.amZug][0]), "spiele " + z.hand[1 - z.amZug][0]);
        if (text(zwilling(z, [new Set(), new Set()], 0, zufall), 0) !== text(z, 0)) gefunden++;
      }
      ok(gefunden > 10, was + " " + gefunden);
    }
  } finally {
    S.sicht = echt;
  }
});

test("Lektionen: Eine falsche Lösung fällt auf", () => {
  const { pruefe, pruefeSchritt } = require("../werkzeuge/pruefe_lektionen.js"), eigene = require("../werkzeuge/pruefe_sechs.js");
  const { ladeDaten } = require("./lade.js");
  deepStrictEqual(pruefe().fehler.filter(f => f.startsWith("lektionen_sechs")), []);
  let geprueft = 0;
  for (const s of JSON.parse(JSON.stringify(ladeDaten("lektionen_sechs").LEKTIONEN)).flatMap(l => l.schritte)) {
    if (s.art === "waehlen") s.richtig = (s.richtig + 1) % s.antworten.length;
    else if (s.art === "karte") s.gut = [(s.lage.hand).find(k => !s.gut.includes(k))];
    else continue;
    geprueft++;
    ok(pruefeSchritt(s, "sechs", eigene).length, "unbemerkt: " + s.text);
  }
  ok(geprueft >= 13, String(geprueft));
});

test("Lektionen: Talon, Zudecken und falsches Melden sind erklärt, bevor sie vorkommen; zugedeckt wird nur mit 6 Karten", () => {
  const alle = JSON.parse(JSON.stringify(require("./lade.js").ladeDaten("lektionen_sechs").LEKTIONEN)).flatMap(l => l.schritte);
  const erster = muster => alle.findIndex(s => muster.test(s.text));
  ok(/zieht jeder eine/.test(alle[erster(/Talon/)].text));
  ok(/^Zudecken: /.test(alle[erster(/ugedeckt|udecken/)].text));
  ok(erster(/falsch/) > 0 && erster(/falsch/) < erster(/66 melden/));
  for (const s of alle) if (/deckst zu/.test(s.text)) strictEqual(s.lage.hand.length, 6);
});
