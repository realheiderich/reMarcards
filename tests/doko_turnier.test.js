"use strict";
// Turnier der Stufen im Doppelkopf (Normalspiel, alle sagen gesund). Im Test eine kurze Fassung.
// Voll von Hand (einige Minuten, mit Messwerten zum Spielverhalten): TURNIER=1000 node --test tests/doko_turnier.test.js
const test = require("node:test");
const { ok } = require("node:assert");
const { hilfe, Spiele, Doko, echt, zufallAus, gib, erlaubt, tue } = require("./doko_hilfe.js");

const VOLL = Number(process.env.TURNIER) || 0;
let programm;

// ---------- Turnier ----------

// Wie der Faustregel-Spieler: Wen darf p für seinen Partner halten, q? 1 = sicher, 0 = sicher nicht
function sicherer(z, p, q) {
  const gezeigt = [0, 1, 2, 3].map(x => Spiele.sicht(z, -1).partei[x]);
  const meine = Doko.partei(z, p);
  if (gezeigt[q]) return gezeigt[q] === meine ? 1 : 0;
  if ([0, 1, 2, 3].some(x => x !== p && x !== q && gezeigt[x] === meine)) return 0;
  return -1;
}

// Zählt beim vierten Spieler im Stich, was man als Partner richtig oder falsch machen kann
function beobachte(m, z, p, h) {
  if (!h.startsWith("spiele ")) return;
  const k = h.slice(7);
  if (k === "kD" && !z.gelegt[p].includes("kD")) m.damen.push(z.gewinner.length + 1);
  if (z.stich.length !== 3 || erlaubt(z, p).length < 2) return;
  const karten = erlaubt(z, p).filter(x => x.startsWith("spiele ")).map(x => x.slice(7));
  const augen = x => ({ A: 11, Z: 10, K: 4, D: 3, B: 2, 9: 0 })[x[1]];
  const vorne = Doko.gewinnt(z.stich, z.trumpf, false);
  const uebernimmt = x => Doko.gewinnt(z.stich.concat(x), z.trumpf, false) === 3;
  const drunter = karten.filter(x => !uebernimmt(x));
  const wahl = drunter.some(x => augen(x) >= 10) && drunter.some(x => augen(x) < 10);
  const partner = sicherer(z, p, (z.ausspiel + vorne) % 4);
  if (partner === 1 && wahl) {
    m.partner[1]++;
    m.partner[0] += augen(k) >= 10;
  }
  if (partner === 1 && drunter.length && drunter.length < karten.length) {
    m.uebernommen[1]++;
    m.uebernommen[0] += uebernimmt(k) && augen(k) < 10;
  }
  if (partner === 0 && drunter.length === karten.length && wahl) {
    m.gegner[1]++;
    m.gegner[0] += augen(k) >= 10;
  }
}

// Ein Normalspiel: stufen[p] je Platz, alle sagen gesund
async function partie(g, start, stufen, welten, saat, m) {
  let z = start;
  for (let i = 0; i < 4; i++) z = tue(z, z.amZug, "gesund");
  while (z.phase !== "ende") {
    const p = z.amZug, sicht = Object.assign(echt(Spiele.sicht(z, p)), { stufe: stufen[p] });
    if (welten) sicht.welten = welten;
    const h = await g.zug(sicht, { ms: 5000, saat: saat + z.verlauf.length });
    if (m) beobachte(m, z, p, h);
    z = tue(z, p, h);
  }
  if (m) {
    const e = echt(Spiele.ergebnis(z));
    z.gewinner.forEach((wer, i) => z.gelegt.forEach((l, q) => {
      if (l[i] !== "oA") return;
      m.fuchs[1]++;
      m.fuchs[0] += e.partei[q] !== e.partei[wer];
    }));
  }
  return Spiele.ergebnis(z).punkte;
}

// Punkte je Spieler und Spiel der Stufe a gegen b: jede Gabe zweimal mit getauschten Parteien
async function turnier(a, b, gaben, welten) {
  const zufall = zufallAus(12), liste = [];
  while (liste.length < gaben) {
    const z = gib(zufall, liste.length % 4, {});
    if (!Array.from(z.damen).includes(2)) liste.push(z);
  }
  const werte = [], spieler = [hilfe.starte(programm), hilfe.starte(programm)];
  let naechste = 0;
  await Promise.all(spieler.map(async g => {
    while (naechste < gaben) {
      const nr = naechste++, z = liste[nr], re = Array.from(z.damen, d => d > 0);
      const eins = await partie(g, z, re.map(r => r ? a : b), welten, nr * 100);
      const zwei = await partie(g, z, re.map(r => r ? b : a), welten, nr * 100);
      werte.push((eins[re.indexOf(true)] + zwei[re.indexOf(false)]) / 2);
    }
    g.ende();
  }));
  const mittel = werte.reduce((s, x) => s + x, 0) / gaben;
  const fehler = Math.sqrt(werte.reduce((s, x) => s + (x - mittel) ** 2, 0) / gaben / gaben);
  console.log(`${a} gegen ${b}: ${mittel.toFixed(2)} ± ${fehler.toFixed(2)} Punkte aus ${gaben} Gaben`);
  return { mittel, fehler };
}

test.before(() => { programm = hilfe.baue(["doko"]); });

test("Turnier: die höhere Stufe gewinnt", async () => {
  // Stark mit fester Weltenzahl: ohne Uhr, so wie für das Tablet geplant
  for (const [a, b, welten, kurz] of [["mittel", "leicht", 0, 150], ["stark", "leicht", 150, 60], ["stark", "mittel", 300, 0]]) {
    if (!kurz && !VOLL) continue;
    const { mittel, fehler } = await turnier(a, b, VOLL || kurz, welten);
    if (VOLL) ok(mittel >= 0.2 && mittel > 4 * fehler, `${a} gegen ${b}`);
    else ok(mittel > 2 * fehler, `${a} gegen ${b}`);
  }
});

test("Verhalten als Partner", { skip: !VOLL && "nur von Hand (TURNIER=…)" }, async () => {
  for (const [stufe, welten] of [["leicht", 0], ["mittel", 0], ["stark", 300]]) {
    const zufall = zufallAus(77), g = hilfe.starte(programm);
    const m = { partner: [0, 0], gegner: [0, 0], uebernommen: [0, 0], fuchs: [0, 0], damen: [] };
    for (let i = 0; i < VOLL; i++) {
      const z = gib(zufall, i % 4, {});
      if (!Array.from(z.damen).includes(2)) await partie(g, z, Array(4).fill(stufe), welten, i * 100, m);
    }
    g.ende();
    const p = x => Math.round(100 * x[0] / x[1]) + " % von " + x[1];
    const bis = n => Math.round(100 * m.damen.filter(s => s <= n).length / m.damen.length);
    console.log(`${stufe}: Partner Zehn/Ass gegeben ${p(m.partner)} · an Gegner verschenkt ${p(m.gegner)} · unnötig übernommen ${p(m.uebernommen)} · Fuchs verloren ${p(m.fuchs)} · erste Kreuz-Dame bis Stich 3/6: ${bis(3)}/${bis(6)} %`);
  }
});
