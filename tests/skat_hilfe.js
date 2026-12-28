// Gemeinsames der Tests zum Skat-Computer. Die Tests sind auf mehrere Dateien verteilt, damit jede kurz läuft.
"use strict";
const test = require("node:test");
const { deepStrictEqual, strictEqual, ok } = require("node:assert");
const { lade } = require("./lade.js");
const hilfe = require("./gegner_hilfe.js");
const Karten = lade("karten"), Spiele = lade("spiele"), Skat = lade("skat");

const programm = hilfe.baue(["skat"]);
const BLATT = Array.from(Skat.SPIEL.blatt());
const roh = x => JSON.parse(JSON.stringify(x));

function zufallAus(saat) {
  return () => {
    saat = saat + 0x6D2B79F5 | 0;
    let t = Math.imul(saat ^ saat >>> 15, 1 | saat);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const waehle = (l, zufall) => l[Math.floor(zufall() * l.length)];
const AUGEN = { A: 11, Z: 10, K: 4, D: 3, B: 2, 9: 0, 8: 0, 7: 0 };
const neu = (zufall, geber) => Spiele.neu("skat", Array.from(Spiele.mische("skat", {}, zufall)), geber, {}, 3);
const dran = z => z.phase === "einsicht" ? [0, 1, 2].find(p => !z.gesehen[p]) : z.amZug;

// ---------- Spiele ----------

// Fragt den Computer und prüft, dass seine Antwort erlaubt ist; liefert den neuen Zustand und die Rechenzeit.
let saat = 1;
async function zug(g, z, platz, extra, ms) {
  const s = Object.assign(roh(Spiele.sicht(z, platz)), extra);
  const start = Date.now(), h = await g.zug(s, { ms, saat: saat++ });
  const zeit = Date.now() - start;
  ok(s.erlaubt.includes(h), `${s.phase}: ${h} nicht erlaubt (${s.hand})`);
  return { z: Spiele.handle(z, platz, h), h, zeit, phase: s.phase };
}

// Teil 0 bis 3 mit je 15 Spielen; die ersten drei rechnen mit voller Stärke.
function ganzeSpiele(teil) {
  test(`Ganze Spiele aus lauter Computern enden mit gültiger Abrechnung, Zeiten werden eingehalten (Teil ${teil + 1})`, async () => {
  const g = hilfe.starte(programm), zufall = zufallAus(9 + teil), laengste = {}, ausgang = {};
  try {
    for (let lauf = 0; lauf < 15; lauf++) {
      let z = neu(zufall, lauf % 3);
      const stufe = ["leicht", "mittel", "stark"][lauf % 3];
      while (z.phase !== "ende") {
        const r = await zug(g, z, dran(z), { stufe, welten: teil === 0 && lauf < 3 ? 0 : 5 }, 8000);
        z = r.z;
        ausgang[r.h.split(" ")[0]] = 1;
        laengste[r.phase] = Math.max(laengste[r.phase] || 0, r.zeit);
      }
      const e = Spiele.ergebnis(z);
      ok(e && e.punkte.filter(x => x).length === (z.allein >= 0 ? 1 : 0));
    }
  } finally {
    g.ende();
  }
  // Luft für einen ausgelasteten Rechner; die Grenzen im Programm sind 3 s, 4 s und 1,5 s.
  ok(laengste.einsicht <= 3500 && laengste.druecken <= 4600 && laengste.spiel <= 2200, JSON.stringify(laengste));
  ok(ausgang.reize && ausgang.spiele && ausgang.nimm, JSON.stringify(ausgang));
  console.log("längste Rechenzeiten (ms)", JSON.stringify(laengste));
});
}

// ---------- Stufen ----------

// Knappe Blätter: der Alleinspieler gewinnt offen gerechnet nur bei manchen Verteilungen.
function knappeGaben(anzahl) {
  const zufall = zufallAus(23), gaben = [];
  while (gaben.length < anzahl) {
    const karten = Array.from(Karten.mische(BLATT, zufall)), allein = gaben.length % 3;
    const haende = [0, 1, 2].map(p => karten.slice(p * 10, p * 10 + 10)), skat = karten.slice(30);
    const zwoelf = haende[allein].concat(skat), zahl = f => zwoelf.filter(k => k[0] === f && k[1] !== "B").length;
    const buben = zwoelf.filter(k => k[1] === "B").length, trumpf = ["k", "p", "h", "o"].reduce((a, f) => zahl(f) > zahl(a) ? f : a);
    if (buben + zahl(trumpf) < 6) continue;
    const weg = Array.from(zwoelf).filter(k => k[1] !== "B" && k[0] !== trumpf && k[1] !== "A")
      .sort((a, b) => zahl(a[0]) - zahl(b[0]) || AUGEN[b[1]] - AUGEN[a[1]]).slice(0, 2);
    if (weg.length < 2) continue;
    haende[allein] = zwoelf.filter(k => !weg.includes(k));
    const rest = haende[(allein + 1) % 3].concat(haende[(allein + 2) % 3]);
    const versuche = Array.from({ length: 10 }, () => {
      const m = Array.from(Karten.mische(rest, zufall)), h = haende.slice();
      h[(allein + 1) % 3] = m.slice(0, 10);
      h[(allein + 2) % 3] = m.slice(10);
      return { art: "skat", pruefe: 1, nur: 1, trumpf, haende: h, stich: [], ausspiel: 0, allein, schwelle: 61 - Karten.summe(weg) };
    });
    const offen = hilfe.alleRegeln(programm, versuche).filter(a => a[1] === "1").length;
    if (offen >= 2 && offen <= 6) gaben.push({ haende, weg, trumpf, allein });
  }
  return gaben;
}

async function gespielt(g, gabe, solo, gegen) {
  let z = Spiele.neu("skat", BLATT, 2, {}, 3);
  Object.assign(z, { phase: "spiel", amZug: 0, ausspiel: 0, allein: gabe.allein, trumpf: gabe.trumpf, reiz: 18, gesehen: [true, true, true],
    hand: roh(gabe.haende), skat: roh(gabe.weg) });
  while (z.phase === "spiel") {
    const p = z.amZug, e = Spiele.sicht(z, p).erlaubt.filter(h => h !== "gibauf");
    if (e.length === 1) z = Spiele.handle(z, p, e[0]);
    else z = (await zug(g, z, p, p === gabe.allein ? solo : gegen, 8000)).z;
  }
  return Spiele.ergebnis(z).punkte[gabe.allein] > 0;
}

// Die volle Prüfung (1.000 Gaben, Stark mit 160) läuft von Hand, siehe .werkzeuge/bau/skat; hier 60 Gaben in sechs Teilen. Eine Gabe Unterschied je Teil ist Zufall.
function stufen(teil) {
  test(`Stufen: Stark gewinnt knappe Blätter nicht seltener als Leicht (Teil ${teil + 1})`, async () => {
    const gaben = knappeGaben(60).slice(10 * teil, 10 * teil + 10), g = hilfe.starte(programm);
    const stark = { stufe: "stark", welten: 8 }, leicht = { stufe: "leicht" };
    let s = 0, l = 0;
    try {
      for (const gabe of gaben) {
        if (await gespielt(g, gabe, stark, stark)) s++;
        if (await gespielt(g, gabe, leicht, stark)) l++;
      }
    } finally {
      g.ende();
    }
    console.log(`allein gewonnen von ${gaben.length}: Stark ${s}, Leicht ${l}`);
    ok(s >= l - 1, `Stark ${s}, Leicht ${l}`);
  });
}

module.exports = { programm, BLATT, AUGEN, Karten, roh, zufallAus, waehle, neu, dran, zug, ganzeSpiele, stufen };
