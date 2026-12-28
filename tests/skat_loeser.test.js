// Löser des Skat-Computers gegen eine vollständige Suche.
"use strict";
const test = require("node:test");
const { deepStrictEqual } = require("node:assert");
const hilfe = require("./gegner_hilfe.js");
const { programm, BLATT, AUGEN, Karten, zufallAus, waehle } = require("./skat_hilfe.js");

// ---------- Löser gegen vollständige Suche ----------

// Eigenständig: keine Kürzungen, keine Tabelle
function suche(haende, tisch, ausspiel, allein, trumpf) {
  const gruppe = k => trumpf !== "n" && (k[1] === "B" || k[0] === trumpf) ? "t" : k[0];
  const staerke = k => trumpf === "n" ? "789ZBDKA".indexOf(k[1]) : k[1] === "B" ? 30 - "kpho".indexOf(k[0]) : "789DKZA".indexOf(k[1]);
  function naechste(haende, tisch, ausspiel) {
    if (tisch.length === 3) {
      let b = 0;
      for (const i of [1, 2]) {
        const g = gruppe(tisch[i]), gb = gruppe(tisch[b]);
        if (g === gb ? staerke(tisch[i]) > staerke(tisch[b]) : g === "t") b = i;
      }
      const sieger = (ausspiel + b) % 3, p = tisch.reduce((s, k) => s + AUGEN[k[1]], 0);
      if (trumpf === "n" && sieger === allein) return 1;
      return (trumpf !== "n" && sieger === allein ? p : 0) + naechste(haende, [], sieger);
    }
    const wer = (ausspiel + tisch.length) % 3, hand = haende[wer];
    if (!hand.length) return 0;
    const passend = tisch.length ? hand.filter(k => gruppe(k) === gruppe(tisch[0])) : [];
    let best = wer === allein ? -1 : 999;
    for (const k of passend.length ? passend : hand) {
      const h = haende.slice();
      h[wer] = hand.filter(x => x !== k);
      const v = naechste(h, tisch.concat(k), ausspiel);
      best = wer === allein ? Math.max(best, v) : Math.min(best, v);
    }
    return best;
  }
  return naechste(haende, tisch, ausspiel);
}

function lagen(saat, anzahl) {
  const zufall = zufallAus(saat), alle = [];
  for (let i = 0; i < anzahl; i++) {
    const n = i % 40 === 0 ? 5 : 1 + Math.floor(zufall() * 4), trumpf = "kphogn"[i % 6], allein = Math.floor(zufall() * 3);
    const ausspiel = Math.floor(zufall() * 3), blatt = Array.from(Karten.mische(BLATT, zufall));
    const haende = [0, 1, 2].map(p => blatt.slice(p * n, p * n + n)), tisch = [];
    const liegt = Math.floor(zufall() * 3);
    for (let j = 0; j < liegt; j++) {
      const wer = (ausspiel + j) % 3;
      const gr = k => trumpf !== "n" && (k[1] === "B" || k[0] === trumpf) ? "t" : k[0];
      const passend = tisch.length ? haende[wer].filter(k => gr(k) === gr(tisch[0])) : [];
      const k = waehle(passend.length ? passend : haende[wer], zufall);
      haende[wer] = haende[wer].filter(x => x !== k);
      tisch.push(k);
    }
    const wert = suche(haende, tisch, ausspiel, allein, trumpf);
    const schwelle = 1 + Math.floor(zufall() * 30);
    alle.push({ sicht: { art: "skat", pruefe: 1, trumpf, haende, stich: tisch, ausspiel, allein, schwelle },
      soll: [String(wert), String(trumpf === "n" ? wert : wert >= schwelle ? 1 : 0)] });
  }
  return alle;
}

for (const [log2, anzahl] of [[18, 6000], [6, 3000]]) {
  test(`Löser gegen vollständige Suche, Tabelle 2^${log2}`, () => {
    const l = lagen(log2, anzahl), antworten = hilfe.alleRegeln(programm, l.map(x => Object.assign({ tabelle: log2 }, x.sicht)));
    l.forEach((x, i) => deepStrictEqual(antworten[i], x.soll, JSON.stringify(x.sicht)));
  });
}
