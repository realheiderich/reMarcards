// Computergegner, gemeinsames und Offiziersskat. Das Turnier der Stufen läuft getrennt: node tests/gegner_turnier.js
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const hilfe = require("./gegner_hilfe.js");
const { lade } = require("./lade.js");

const Spiele = lade("spiele"), Karten = lade("karten"), Gegner = lade("gegner");
const echt = o => JSON.parse(JSON.stringify(o));     // aus dem Kontext der Bibliothek in den des Tests

let folge = 12345;
const wuerfel = () => (folge = (folge * 48271) % 2147483647) / 2147483647;
const eine = liste => liste[Math.floor(wuerfel() * liste.length)];

function gib() {
    return Spiele.neu("offizier", Spiele.mische("offizier", {}, wuerfel), Math.floor(wuerfel() * 2), {}, 2);
}

const zieh = z => Spiele.handle(z, z.amZug, eine(Spiele.sicht(z, z.amZug).erlaubt));

let programm;
test.before(() => { programm = hilfe.baue(["offizier"]); });

test("Zeile und Antwort", () => {
    const text = Gegner.zeile(3, 1500, 7, { art: "offizier", trumpf: "", oben: [["kA", ""], ["x"]], verlauf: ["0 trumpf k"], nichts: null, ja: true });
    assert.equal(text, "zug 3 1500 7 art=offizier trumpf= oben=kA,/x verlauf=0_trumpf_k ja=1");
    assert.deepEqual(echt(Gegner.lies("zug 17 spiele kD")), { nr: 17, handlung: "spiele kD" });
    for (const t of ["zug 17 -", "messen offizier 5", "", "zug spiele kD"]) assert.equal(Gegner.lies(t), null, t);
});

test("C und JavaScript erlauben in 20.000 Stellungen dasselbe", () => {
    const sichten = [];
    let stellungen = 0;
    while (stellungen < 20000) {
        for (let z = gib(); z.phase !== "ende"; z = zieh(z), stellungen++)
            for (const platz of [0, 1, -1]) sichten.push(Spiele.sicht(z, platz));
    }
    const antworten = hilfe.alleRegeln(programm, sichten);
    assert.equal(antworten.length, sichten.length);
    sichten.forEach((s, i) => assert.deepEqual(antworten[i].sort(), echt(s.erlaubt).sort(), JSON.stringify(s)));
});

// Augen, die Platz 0 noch holt, wenn beide alles sehen und bestmöglich spielen (schlicht, ohne Abkürzungen).
function minimax(z) {
    const gemerkt = new Map();
    function weiter(oben, unten, liegt, dran) {
        if (liegt === null && !oben[0].some(k => k) && !oben[1].some(k => k)) return 0;
        const wer = JSON.stringify([oben, unten, liegt, dran]);
        if (gemerkt.has(wer)) return gemerkt.get(wer);
        const werte = Karten.bediene(oben[dran].filter(k => k), liegt || undefined, z.trumpf).map(karte => {
            const o = [oben[0].slice(), oben[1].slice()], u = [unten[0].slice(), unten[1].slice()];
            o[dran][o[dran].indexOf(karte)] = "";
            if (liegt === null) return weiter(o, u, karte, 1 - dran);
            const sieger = Karten.schlaegt(karte, liegt, z.trumpf) ? dran : 1 - dran;
            for (const q of [0, 1]) o[q].forEach((k, i) => {
                if (!k && u[q][i]) { o[q][i] = u[q][i]; u[q][i] = ""; }
            });
            return (sieger === 0 ? Karten.summe([liegt, karte]) : 0) + weiter(o, u, null, sieger);
        });
        const wert = dran === 0 ? Math.max(...werte) : Math.min(...werte);
        gemerkt.set(wer, wert);
        return wert;
    }
    return weiter(echt(z.oben), echt(z.unten), z.stich[0] || null, z.amZug);
}

// Aus Sicht von p: erst gewonnen/unentschieden/verloren, dann die Stufen 31 und 90 (3 Punkte)
function note(f, p) {
    const haupt = (f >= 60) + (f >= 61), neben = (f >= 31) + (f >= 90);
    return p ? (2 - haupt) * 10 + 2 - neben : haupt * 10 + neben;
}

// Späte Stellungen, in denen höchstens eine Karte verdeckt ist: dann gibt es nur eine Verteilung.
function spaete(anzahl) {
    const liste = [];
    while (liste.length < anzahl) {
        const ab = 11 + Math.floor(wuerfel() * 4);
        let z = gib();
        while (z.phase !== "ende" && (z.phase === "trumpf" || z.gewinner.length < ab)) z = zieh(z);
        if (wuerfel() < .5) z = zieh(z);        // auch mit einer Karte auf dem Tisch
        const verdeckt = z.unten.flat().filter(k => k).length;
        if (z.phase === "ende" || verdeckt > 1 || Spiele.sicht(z, z.amZug).erlaubt.length < 2) continue;
        liste.push(z);
    }
    return liste;
}

function nach(z, p, h) {
    const n = Spiele.handle(z, p, h);
    return note(n.augen[0] + (n.phase === "ende" ? 0 : minimax(n)), p);
}

async function pruefe_loeser(bin, anzahl) {
    const g = hilfe.starte(bin);
    let unterschiede = 0;
    for (const z of spaete(anzahl)) {
        const p = z.amZug, s = Spiele.sicht(z, p);
        const noten = new Map(s.erlaubt.map(h => [h, nach(z, p, h)]));
        const wahl = await g.zug(s, { ms: 1 });
        if (new Set(noten.values()).size > 1) unterschiede++;
        assert.equal(noten.get(wahl), Math.max(...noten.values()), JSON.stringify({ z, noten: [...noten], wahl }));
    }
    g.ende();
    assert.ok(unterschiede > anzahl / 20, "zu wenige Stellungen, in denen die Karte zählt: " + unterschiede);
}

test("Löser gegen vollständige Suche", () => pruefe_loeser(programm, 1200));
test("Löser mit winziger Tabelle", () => pruefe_loeser(hilfe.baue(["offizier"], ["-DTABELLE_BITS=1"]), 600));

// Alles offen, Trumpf Herz, Platz 0 ist dran (O20, O21)
function offen(mein, sein, augen) {
    const reihe = text => text.split(" ").concat(Array(8).fill("")).slice(0, 8);
    return { art: "offizier", platz: 0, phase: "spiel", amZug: 0, geber: 1, trumpf: "h", oben: [reihe(mein), reihe(sein)],
        unten: [Array(8).fill(""), Array(8).fill("")], stich: [], augen: augen, gewinner: Array(13).fill(0),
        gelegt: [[], []], stufe: "stark" };
}

test("O20 und O21", async () => {
    const g = hilfe.starte(programm);
    assert.equal(await g.zug(offen("oD k9 oZ", "h9 o8 h7", [50, 57])), "spiele oZ");
    assert.equal(await g.zug(offen("pA h8", "h7 kK", [77, 28])), "spiele h8");
    g.ende();
});

test("Jede Stufe nennt eine erlaubte Handlung und hält die Zeit ein", async () => {
    const g = hilfe.starte(programm);
    for (const stufe of ["leicht", "mittel", "stark"]) {
        for (let z = gib(), n = 0; z.phase !== "ende"; n++) {
            const s = Object.assign(Spiele.sicht(z, z.amZug), { stufe });
            const start = Date.now(), h = await g.zug(s, { ms: 200, saat: n });
            assert.ok(s.erlaubt.includes(h), stufe + " " + h);
            assert.ok(Date.now() - start < 1200, stufe + " braucht " + (Date.now() - start) + " ms");
            z = Spiele.handle(z, z.amZug, h);
        }
    }
    g.ende();
});

test("Unsinn bringt ihn nicht um", async () => {
    const g = hilfe.starte(programm);
    for (const zeile of ["zug 1 100 1", "zug 2 100 1 art=offizier", "zug 3 100 1 art=offizier phase=spiel amZug=7",
        "zug 4 100 1 art=offizier phase=spiel amZug=0 oben=zz,,/ unten=x,x,x,x,x,x,x,x,x/x gelegt=kA stich=qq augen= trumpf=?",
        "zug 5 100 1 art=offizier phase=trumpf amZug=1 oben=" + "kA,".repeat(3000), "zug 6 100 1 art=gibtsnicht"])
        assert.match(await g.frage(zeile), /^zug \d /, zeile.slice(0, 80));
    assert.ok((await g.zug(Spiele.sicht(gib(), -1))) !== undefined);
    g.ende();
});

test("Nichts Verdecktes im Auftrag nötig: gleiche Sicht, gleiche Antwort", async () => {
    const g = hilfe.starte(programm);
    const z = gib(), s = Object.assign(Spiele.sicht(z, z.amZug), { stufe: "mittel" });
    assert.equal(await g.zug(s, { saat: 9, ms: 3000 }), await g.zug(s, { saat: 9, ms: 3000 }));
    g.ende();
});
