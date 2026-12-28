// Jede Stufe schlägt die darunter. Volles Turnier von Hand: TURNIER=400 node --test tests/sechs_turnier.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const hilfe = require("./gegner_hilfe.js");
const { lade } = require("./lade.js");

const Spiele = lade("spiele");
const echt = o => JSON.parse(JSON.stringify(o));     // aus dem Kontext der Bibliothek in den des Tests

function zufallAus(saat) {      // mulberry32
    return () => {
        saat = saat + 0x6D2B79F5 | 0;
        let t = Math.imul(saat ^ saat >>> 15, 1 | saat);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}
const gib = (zufall, geber) => Spiele.neu("sechs", Spiele.mische("sechs", {}, zufall), geber, {}, 2);

let programm;
test.before(() => { programm = hilfe.baue(["sechs"]); });

// Eine Partie bis 7; stufen[p] spielt Platz p. Gleiche Saat = gleiche Gaben.
async function partie(g, stufen, saat) {
    const zufall = zufallAus(saat);
    let geber = saat % 2, spiele = 0;
    const punkte = [];
    while (!Spiele.SPIELE.sechs.runde.zuEnde(punkte)) {
        let z = gib(zufall, geber);
        for (let n = 0; z.phase !== "ende"; n++) {
            const s = Object.assign(Spiele.sicht(z, z.amZug), { stufe: stufen[z.amZug] });
            const h = await g.zug(s, { ms: 3000, saat: saat * 1000 + spiele * 40 + n });
            z = Spiele.handle(z, z.amZug, h);
            assert.ok(z, stufen.join() + " " + h);
        }
        const e = Spiele.ergebnis(z);
        punkte.push(Array.from(e.punkte));
        geber = Spiele.SPIELE.sechs.runde.geber(geber, e, 2);
        spiele++;
    }
    return punkte.reduce((s, p) => s + p[0], 0) >= 7 ? 0 : 1;
}

// Anteil der Partien, die "stark" gegen "schwach" gewinnt; jede Gabenfolge zweimal mit getauschten Plätzen
async function turnier(stark, schwach, partien) {
    const g = hilfe.starte(programm);
    let siege = 0;
    for (let i = 0; i < partien; i++) {
        const platz = i % 2;
        siege += await partie(g, platz ? [schwach, stark] : [stark, schwach], (i >> 1) + 1) === platz;
    }
    g.ende();
    console.log(`${stark} gegen ${schwach}: ${siege} von ${partien} Partien (${Math.round(100 * siege / partien)} %)`);
    return siege / partien;
}

const voll = Number(process.env.TURNIER) || 0;
test("Turnier: Mittel schlägt Leicht", async () => {
    assert.ok(await turnier("mittel", "leicht", voll || 60) >= 0.65);
});
test("Turnier: Stark schlägt Mittel", async () => {
    assert.ok(await turnier("stark", "mittel", voll || 20) >= (voll ? 0.65 : 0.55));
});
