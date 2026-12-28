// Gemeinsames für sechs_loeser.test.js und sechs_zugedeckt.test.js: der Löser des Computers gegen vollständige Suche
"use strict";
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

// Spielpunkte aus Sicht von Platz 0, wenn beide alles sehen (schlicht, ohne Abkürzungen)
function wert(z) {
    if (z.phase === "ende") return Spiele.ergebnis(z).punkte[0] - Spiele.ergebnis(z).punkte[1];
    const werte = erlaubt(z).map(h => wert(Spiele.handle(z, z.amZug, h)));
    return z.amZug === 0 ? Math.max(...werte) : Math.min(...werte);
}

// Stellungen ohne Ziehen. Damit es nur eine Verteilung gibt, gelten alle Gegnerkarten als offen genommen.
function ohneZiehen(anzahl, zugedeckt) {
    const liste = [];
    while (liste.length < anzahl) {
        let z = gib(wuerfel, liste.length % 2);
        const karten = 2 + Math.floor(wuerfel() * 3);
        while (z.phase !== "ende" && !((zugedeckt ? z.zu >= 0 : !z.talon.length && z.zu < 0) && z.hand[z.amZug].length <= karten)) z = zieh(z);
        if (z.phase === "ende" || erlaubt(z).length < 2) continue;
        liste.push(z);
    }
    return liste;
}

async function pruefe(programm, zugedeckt) {
    const g = hilfe.starte(programm);
    let zaehlt = 0;
    for (const z of ohneZiehen(800, zugedeckt)) {
        const p = z.amZug, s = Spiele.sicht(z, p), o = 1 - p;
        const sicht = Object.assign(echt(s), { stufe: "mittel", verlauf: Array.from(z.hand[o], k => o + " nimmt " + k) });
        const noten = new Map(Array.from(s.erlaubt, h => [h, (p ? -1 : 1) * wert(Spiele.handle(z, p, h))]));
        const wahl = await g.zug(sicht, { ms: 2000 });
        if (new Set(noten.values()).size > 1) zaehlt++;
        assert.equal(noten.get(wahl), Math.max(...noten.values()), JSON.stringify({ z, noten: [...noten], wahl }));
    }
    g.ende();
    assert.ok(zaehlt > 100, "zu wenige Stellungen, in denen die Handlung zählt: " + zaehlt);
}

exports.pruefe = pruefe;
