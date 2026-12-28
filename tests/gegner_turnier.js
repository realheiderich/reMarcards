// Turnier der Stufen im Offiziersskat: jede Gabe zweimal mit getauschten Plätzen.
// node tests/gegner_turnier.js [Gaben je Paarung, sonst 500]
// Stark rechnet hier mit der Mindestzahl an Verteilungen, also so wie für das Tablet geplant.
"use strict";
const os = require("os");
const hilfe = require("./gegner_hilfe.js");
const { lade } = require("./lade.js");

const Spiele = lade("spiele");
const GABEN = Number(process.argv[2]) || 500;

function gabe(nr) {
    let f = nr * 7919 + 1;
    const wuerfel = () => (f = (f * 48271) % 2147483647) / 2147483647;
    for (let i = 0; i < 5; i++) wuerfel();
    return Spiele.neu("offizier", Spiele.mische("offizier", {}, wuerfel), nr % 2, {}, 2);
}

// Punkte (1, ½, 0) des Spielers mit der Stufe "stufen[0]" auf Platz "platz"
async function spiel(g, nr, stufen, platz) {
    let z = gabe(nr);
    while (z.phase !== "ende") {
        const stufe = stufen[z.amZug === platz ? 0 : 1];
        const sicht = Object.assign(Spiele.sicht(z, z.amZug), { stufe });
        const h = await g.zug(sicht, { ms: z.phase === "trumpf" ? 100 : 1, saat: nr * 64 + z.verlauf.length });
        z = Spiele.handle(z, z.amZug, h);
        if (!z) throw new Error("unerlaubt: " + h);
    }
    return z.augen[platz] > 60 ? 1 : z.augen[platz] === 60 ? .5 : 0;
}

(async () => {
    const programm = hilfe.baue(["offizier"]);
    let gut = true;
    for (const stufen of [["mittel", "leicht"], ["stark", "mittel"]]) {
        let naechste = 0, punkte = 0;
        const start = Date.now();
        await Promise.all(Array.from({ length: Math.max(1, os.cpus().length - 3) }, async () => {
            const g = hilfe.starte(programm);
            while (naechste < GABEN) {
                const nr = naechste++;
                for (const platz of [0, 1]) {
                    const p = await spiel(g, nr, stufen, platz);
                    punkte += p;
                }
            }
            g.ende();
        }));
        const anteil = 100 * punkte / (2 * GABEN);
        gut = gut && anteil >= 58;
        console.log(`${stufen[0]} gegen ${stufen[1]}: ${anteil.toFixed(1)} % von ${2 * GABEN} Spielen (${Math.round((Date.now() - start) / 1000)} s)`);
    }
    process.exitCode = gut ? 0 : 1;
})();
