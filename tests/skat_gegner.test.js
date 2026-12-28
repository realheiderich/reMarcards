// Skat-Computer: dieselben Handlungen wie in JavaScript, Antwort auch bei kurzer Frist.
"use strict";
const test = require("node:test");
const { deepStrictEqual, strictEqual, ok } = require("node:assert");
const hilfe = require("./gegner_hilfe.js");
const { programm, BLATT, roh, zufallAus, waehle, neu, dran, zug } = require("./skat_hilfe.js");
const { lade } = require("./lade.js");
const Spiele = lade("spiele");

test("C und JavaScript nennen dieselben Handlungen (20.000 Stellungen)", () => {
  const zufall = zufallAus(5), sichten = [], phasen = {};
  for (let lauf = 0; sichten.length < 20000; lauf++) {
    let z = neu(zufall, lauf % 3);
    while (z.phase !== "ende") {
      const platz = z.phase === "einsicht" ? waehle([0, 1, 2].filter(p => !z.gesehen[p]), zufall) : z.amZug;
      const s = roh(Spiele.sicht(z, platz));
      sichten.push(s);
      if (zufall() < 0.1) sichten.push(roh(Spiele.sicht(z, (platz + 1) % 3)));
      phasen[s.phase] = (phasen[s.phase] || 0) + 1;
      let e = s.erlaubt;
      if (e.includes("passe") && zufall() < 0.4) e = ["passe"];
      else if (e.includes("passe")) e = e.filter(h => h !== "passe").slice(0, zufall() < 0.05 ? 63 : 4);
      else if (e.includes("gibauf") && zufall() < 0.97) e = e.filter(h => h !== "gibauf");
      z = Spiele.handle(z, platz, waehle(e.length ? e : s.erlaubt, zufall));
    }
    sichten.push(roh(Spiele.sicht(z, lauf % 3)));
  }
  for (const p of ["einsicht", "reizen", "skat", "druecken", "ansage", "spiel"]) ok(phasen[p] > 200, p + " " + phasen[p]);
  const antworten = hilfe.alleRegeln(programm, sichten);
  strictEqual(antworten.length, sichten.length);
  sichten.forEach((s, i) => deepStrictEqual(antworten[i].slice().sort(), s.erlaubt.slice().sort(), s.phase + " " + JSON.stringify(s)));
});

test("Kurze Frist: der Computer antwortet trotzdem rechtzeitig und erlaubt", async () => {
  const g = hilfe.starte(programm), zufall = zufallAus(17);
  try {
    for (let lauf = 0; lauf < 6; lauf++) {
      let z = neu(zufall, lauf % 3);
      while (z.phase !== "ende") {
        const r = await zug(g, z, dran(z), { stufe: "stark" }, lauf % 2 ? 1 : 30);
        ok(r.zeit < 500, r.phase + " " + r.zeit);
        z = r.z;
      }
    }
  } finally {
    g.ende();
  }
});

test("Neustart mitten im Reizen ohne Rechenzeit: ein starkes Blatt hält, ein schwaches passt", async () => {
  const stark = "kB pB hB kA kZ kK kD k9 pA hA".split(" "), schwach = "k7 k8 p9 pD h7 hK h8 o7 o9 oD".split(" ");
  for (const [blatt, soll] of [[stark, "halte"], [schwach, "passe"]]) {
    const rest = Array.from(BLATT).filter(k => !blatt.includes(k)), z = Spiele.neu("skat", BLATT, 2, {}, 3);
    Object.assign(z, { hand: [blatt, rest.slice(0, 10), rest.slice(10, 20)], skat: rest.slice(20), phase: "reizen", gesehen: [true, true, true], reiz: 22, amZug: 0 });
    const g = hilfe.starte(programm);
    try {
      strictEqual((await zug(g, z, 0, { stufe: "stark" }, 0)).h, soll);
    } finally {
      g.ende();
    }
  }
});

test("Bei gleichen Aussichten sagt der Computer den teureren Grand an", async () => {
  const zwoelf = "kB pB hB kA kZ kK k9 pA pZ hA o7 o8".split(" "), rest = Array.from(BLATT).filter(k => !zwoelf.includes(k));
  const g = hilfe.starte(programm);
  let z = Spiele.neu("skat", BLATT, 2, {}, 3);
  Object.assign(z, { hand: [zwoelf, rest.slice(0, 10), rest.slice(10)], skat: [], phase: "druecken", gesehen: [true, true, true], reiz: 18, allein: 0, amZug: 0 });
  try {
    z = (await zug(g, z, 0, { stufe: "stark" }, 8000)).z;
    strictEqual((await zug(g, z, 0, { stufe: "stark" }, 8000)).h, "sage g");
  } finally {
    g.ende();
  }
});
