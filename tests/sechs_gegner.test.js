// Computergegner für Sechsundsechzig: Regeln, Ansagen, Zeit. Dazu sechs_loeser.test.js und sechs_turnier.test.js.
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
const wuerfel = zufallAus(66);
const gib = (zufall, geber) => Spiele.neu("sechs", Spiele.mische("sechs", {}, zufall), geber, {}, 2);
const erlaubt = z => Array.from(Spiele.sicht(z, z.amZug).erlaubt);

// Selten melden und zudecken, sonst sind die Spiele nach drei Zügen vorbei
function zieh(z) {
    const e = erlaubt(z), h = e[Math.floor(wuerfel() * e.length)];
    if ((h === "melde" && wuerfel() > 0.1) || (h === "zudecke" && wuerfel() > 0.4)) return zieh(z);
    return Spiele.handle(z, z.amZug, h);
}

let programm;
test.before(() => { programm = hilfe.baue(["sechs"]); });

test("C und JavaScript erlauben in 20.000 Stellungen dasselbe", () => {
    const sichten = [];
    for (let stellungen = 0, lauf = 0; stellungen < 20000; lauf++)
        for (let z = gib(wuerfel, lauf % 2); z.phase !== "ende"; z = zieh(z), stellungen++)
            for (const platz of [0, 1, -1]) sichten.push(Spiele.sicht(z, platz));
    const antworten = hilfe.alleRegeln(programm, sichten);
    assert.equal(antworten.length, sichten.length);
    sichten.forEach((s, i) => assert.deepEqual(antworten[i].sort(), echt(s.erlaubt).sort(), JSON.stringify(s)));
});

test("Tauschen, Melden und Ansagen sofort, auf jeder Stufe", async () => {
    const g = hilfe.starte(programm);
    const s = { art: "sechs", platz: 0, phase: "ausspiel", amZug: 0, trumpf: "h", hand: ["h9", "kK", "kD", "hK", "hD"], stich: [], gelegt: [[], []],
        augen: [20, 0], stiche: [1, 1], angesagt: [0, 0], paare: [[], []], muss: "", zu: -1, zuOhneStich: false, talon: 6, trumpfkarte: "hA", zahl: [6, 6], verlauf: [] };
    for (const stufe of ["leicht", "mittel", "stark"]) {
        const zug = mehr => g.zug(Object.assign({ stufe }, s, mehr));
        assert.equal(await zug({}), "tausche");
        assert.equal(await zug({ hand: ["kK", "kD", "hK", "hD"] }), "paar h");
        assert.equal(await zug({ augen: [66, 0] }), "tausche");
        assert.equal(await zug({ augen: [66, 0], hand: ["kK", "kD"] }), "melde");
        assert.equal(await zug({ augen: [26, 0], angesagt: [40, 0], hand: ["hK", "hD"], muss: "h" }), "melde");
    }
    g.ende();
});

test("Jede Stufe nennt eine erlaubte Handlung und hält die Zeit ein", async () => {
    const g = hilfe.starte(programm), laengste = {};
    for (const stufe of ["leicht", "mittel", "stark"]) {
        for (let lauf = 0; lauf < 5; lauf++)
            for (let z = gib(wuerfel, lauf % 2), n = 0; z.phase !== "ende"; n++) {
                const s = Object.assign(Spiele.sicht(z, z.amZug), { stufe }), start = Date.now();
                const h = await g.zug(s, { ms: 1500, saat: n });
                laengste[stufe] = Math.max(laengste[stufe] || 0, Date.now() - start);
                assert.ok(s.erlaubt.includes(h), stufe + " " + h);
                z = Spiele.handle(z, z.amZug, h);
            }
    }
    // knappe Frist: es bleibt bei den bis dahin gezogenen Verteilungen
    const s = Object.assign(Spiele.sicht(gib(wuerfel, 0), 1), { stufe: "stark" }), start = Date.now();
    assert.ok(s.erlaubt.includes(await g.zug(s, { ms: 1 })));
    assert.ok(Date.now() - start < 200);
    g.ende();
    console.log("längste Antwort in ms:", JSON.stringify(laengste));
    assert.ok(Math.max(...Object.values(laengste)) < 1500);
});

test("Zugedeckt: Was der Gegner beim Zugeben nachweislich nicht hat, bekommt er in keiner Verteilung", async () => {
    // Karo auf Kreuz: Er hat weder Kreuz noch Trumpf. Kreuz-Zehn gewinnt also sicher (56 + 10), Pik-Zehn nicht.
    const g = hilfe.starte(programm), wahl = {};
    const s = { art: "sechs", platz: 0, phase: "ausspiel", amZug: 0, trumpf: "h", hand: ["kZ", "pZ"], stich: [], letzter: ["kK", "oD"], letzterVon: 0,
        gewinner: [0, 0, 0, 0], gelegt: [["hA", "hZ", "oA", "kK"], ["hB", "h9", "oB", "oD"]], augen: [56, 0], stiche: [4, 0], angesagt: [0, 0], paare: [[], []],
        muss: "", zu: 0, zuOhneStich: true, talon: 12, trumpfkarte: "hK", zahl: [2, 2],
        verlauf: ["0 zudecke", "0 spiele hA", "1 spiele hB", "0 spiele hZ", "1 spiele h9", "0 spiele oA", "1 spiele oB", "0 spiele kK", "1 spiele oD"] };
    for (let saat = 1; saat <= 40; saat++) { const h = await g.zug(Object.assign({ stufe: "mittel" }, s), { saat }); wahl[h] = (wahl[h] || 0) + 1; }
    g.ende();
    assert.deepEqual(wahl, { "spiele kZ": 40 });
});

test("Unsinn bringt ihn nicht um", async () => {
    const g = hilfe.starte(programm);
    for (const felder of ["", "platz=7 amZug=7 trumpf=h", "platz=0 amZug=0 trumpf=? talon=99",
        "platz=0 amZug=0 trumpf=h talon=12 hand=zz,,kA gelegt=/ zahl=99,99 trumpfkarte=qq stufe=stark",
        "platz=0 amZug=0 trumpf=h phase=nachspiel hand=kA,kZ stich= zahl=6,6 talon=3 stufe=mittel",
        "platz=0 amZug=0 phase=nachspiel trumpf=h stich=zz hand=kA,kZ zahl=0,1 stufe=mittel",
        "platz=0 amZug=0 trumpf=h talon=3 trumpfkarte=hA hand=kA,kZ zahl=2,1 augen=99999999999,0 stufe=stark",
        "platz=1 amZug=1 trumpf=h hand=" + "kA,".repeat(3000) + " verlauf=0_nimmt_ paare=q/ stufe=stark"])
        assert.match(await g.frage("zug 1 100 1 art=sechs " + felder), /^zug 1 /, felder.slice(0, 80));
    g.ende();
});

