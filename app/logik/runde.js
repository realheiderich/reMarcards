.pragma library
.import "spiele.js" as Spiele

// Runde = mehrere Spiele mit Punktestand, so wie sie in der Datei "runde" steht:
// {fassung: 1, nr, art, regeln, plaetze: [{name} | {stufe}], punkte: [[n]], spiel: {karten, geber, handlungen} | null}

function gib(art, regeln, geber, zufall) {
    return { karten: Spiele.mische(art, regeln, zufall).join(""), geber: geber, handlungen: [] };
}

function neu(nr, art, regeln, plaetze, zufall) {
    return {
        fassung: 1, nr: nr, art: art, regeln: regeln, plaetze: plaetze, punkte: [],
        spiel: gib(art, regeln, Math.floor(zufall() * plaetze.length), zufall)
    };
}

// Punkte aller fertigen Spiele; ergebnis = das gerade fertige oder null
function alle(runde, ergebnis) {
    return ergebnis ? runde.punkte.concat([ergebnis.punkte]) : runde.punkte;
}

function summen(runde, ergebnis) {
    return runde.plaetze.map((p, i) => alle(runde, ergebnis).reduce((s, zeile) => s + zeile[i], 0));
}

function zuEnde(runde, ergebnis) {
    return Spiele.SPIELE[runde.art].runde.zuEnde(alle(runde, ergebnis));
}

// Darf man nach diesem Spiel aufhören, obwohl die Runde weitergehen könnte?
function beenden(runde, ergebnis) {
    return Spiele.SPIELE[runde.art].runde.beenden(alle(runde, ergebnis));
}

// Schreibt das fertige Spiel an und gibt neu; ist die Runde zu Ende, bleibt spiel null.
function weiter(runde, ergebnis, zufall) {
    const spiel = Spiele.SPIELE[runde.art];
    return Object.assign({}, runde, {
        punkte: alle(runde, ergebnis),
        spiel: zuEnde(runde, ergebnis) ? null
            : gib(runde.art, runde.regeln, spiel.runde.geber(runde.spiel.geber, ergebnis, runde.plaetze.length), zufall)
    });
}

// Ein laufendes Spiel (ergebnis null) zählt nicht.
function beendet(runde, ergebnis) {
    return Object.assign({}, runde, { punkte: alle(runde, ergebnis), spiel: null });
}

// Gelesene Runde oder null, wenn die Form nicht stimmt
function gueltig(o) {
    const liste = Array.isArray, ganz = Number.isInteger, objekt = x => x !== null && typeof x === "object" && !liste(x);
    if (!objekt(o) || o.fassung !== 1 || !ganz(o.nr) || !Object.prototype.hasOwnProperty.call(Spiele.SPIELE, o.art) || !objekt(o.regeln)) return null;
    if (!liste(o.plaetze) || Spiele.SPIELE[o.art].plaetze.indexOf(o.plaetze.length) < 0) return null;
    if (!o.plaetze.every(p => objekt(p) && (p.stufe === undefined ? typeof p.name === "string" : Spiele.stufen(o.art).indexOf(p.stufe) >= 0))) return null;
    if (o.plaetze.every(p => p.stufe !== undefined)) return null;
    if (Object.keys(Spiele.SPIELE[o.art].regeln).some(r => typeof o.regeln[r] !== "boolean")) return null;
    const n = o.plaetze.length;
    if (!liste(o.punkte) || !o.punkte.every(z => liste(z) && z.length === n && z.every(Number.isFinite))) return null;
    if (o.spiel === null) return o;
    const s = o.spiel;
    if (!objekt(s) || typeof s.karten !== "string" || !ganz(s.geber) || s.geber < 0 || s.geber >= n) return null;
    if (!liste(s.handlungen) || !s.handlungen.every(h => typeof h === "string")) return null;
    return Spiele.passt(o.art, o.regeln, s.karten.match(/..?/g) || []) ? o : null;
}
