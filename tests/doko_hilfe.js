"use strict";
// Gemeinsames der Tests zum Computergegner Doppelkopf
const { deepStrictEqual, strictEqual, ok } = require("node:assert");
const hilfe = require("./gegner_hilfe.js");
const { lade } = require("./lade.js");

const Spiele = lade("spiele"), Doko = lade("doko"), Protokoll = lade("gegner");
const echt = o => JSON.parse(JSON.stringify(o));     // aus dem Kontext der Bibliothek in den des Tests
const VOLL = Number(process.env.TURNIER) || 0;

function zufallAus(saat) {      // mulberry32
  return () => {
    saat = saat + 0x6D2B79F5 | 0;
    let t = Math.imul(saat ^ saat >>> 15, 1 | saat);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const eins = (liste, zufall) => liste[Math.floor(zufall() * liste.length)];
const gib = (zufall, geber, regeln) => Spiele.neu("doko", Spiele.mische("doko", regeln, zufall), geber, regeln, 4);
const REGELN = lauf => ({ neunen: lauf % 3 !== 2, dulle2: lauf % 2 === 1 });
const erlaubt = (z, p) => Array.from(Spiele.sicht(z, p).erlaubt);
function tue(z, p, h) {
  const n = Spiele.handle(z, p, h);
  ok(n, `"${p} ${h}" ist erlaubt`);
  return n;
}

// Zufallszug: meist gesund, ab und zu eine Ansage, auch außer der Reihe. Ändert z selbst (ohne die Kopien aus spiele.js).
const frei = (z, p) => Array.from(Doko.erlaubt(Object.assign(Doko.sicht(z, p), { platz: p, phase: z.phase, amZug: z.amZug })));
function zieh(z, zufall) {
  const tu = (p, h) => { Spiele.SPIELE.doko.handle(z, p, h); return z; };
  if (z.phase === "spiel" && zufall() < 0.08) {
    const p = Math.floor(zufall() * 4), s = frei(z, p).filter(h => h.startsWith("sage "));
    if (s.length) return tu(p, eins(s, zufall));
  }
  const e = frei(z, z.amZug);
  if (z.phase === "vorbehalt") return tu(z.amZug, e.includes("hochzeit") && zufall() < 0.6 ? "hochzeit" : zufall() < 0.85 ? "gesund" : eins(e, zufall));
  return tu(z.amZug, eins(e.filter(h => h.startsWith("spiele ")), zufall));
}

Object.assign(exports, { hilfe, Spiele, Doko, Protokoll, echt, zufallAus, eins, gib, REGELN, erlaubt, tue, zieh });
