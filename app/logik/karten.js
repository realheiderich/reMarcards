.pragma library

// Karte = Farbe (k Kreuz, p Pik, h Herz, o Karo) + Wert (A Z K D B 9 8 7), Z = Zehn. "x" = verdeckt, "" = keine.
// trumpf: k p h o, g (Grand, nur die Buben) oder n (Null, kein Trumpf).

var FARBEN = ["k", "p", "h", "o"];
var AUGEN = { A: 11, Z: 10, K: 4, D: 3, B: 2, 9: 0, 8: 0, 7: 0 };
var RANG = "789DKZA";       // ohne Buben, aufsteigend
var NULL = "789ZBDKA";

function blatt(werte) {
    const alle = [];
    FARBEN.forEach(f => werte.split("").forEach(w => alle.push(f + w)));
    return alle;
}

// Fisher-Yates; zufall() liefert [0, 1)
function mische(karten, zufall) {
    const k = karten.slice();
    for (let i = k.length - 1; i > 0; i--) {
        const j = Math.floor(zufall() * (i + 1)), t = k[i];
        k[i] = k[j];
        k[j] = t;
    }
    return k;
}

function summe(karten) {
    return karten.reduce((s, k) => s + AUGEN[k[1]], 0);
}

// Wohin die Karte beim Bedienen gehört: "t" (Trumpf) oder ihre Farbe
function gruppe(karte, trumpf) {
    return trumpf !== "n" && (karte[1] === "B" || karte[0] === trumpf) ? "t" : karte[0];
}

function rang(karte, trumpf) {
    if (trumpf === "n") return NULL.indexOf(karte[1]);
    return karte[1] === "B" ? 20 - FARBEN.indexOf(karte[0]) : RANG.indexOf(karte[1]);
}

function schlaegt(neu, alt, trumpf) {
    const a = gruppe(alt, trumpf), n = gruppe(neu, trumpf);
    return n === a ? rang(neu, trumpf) > rang(alt, trumpf) : n === "t";
}

function bediene(hand, erste, trumpf) {
    const passend = erste ? hand.filter(k => gruppe(k, trumpf) === gruppe(erste, trumpf)) : [];
    return passend.length ? passend : hand.slice();
}

function kopie(o) {
    return JSON.parse(JSON.stringify(o));
}

// Entfernt genau eine Karte: Listen dürfen gleiche Karten enthalten.
function ohne(liste, weg) {
    const i = liste.indexOf(weg);
    return i < 0 ? liste.slice() : liste.slice(0, i).concat(liste.slice(i + 1));
}

// Zufallsfolge für das Neumischen (mulberry32), nur aus der geheimen Kartenfolge: Nachspielen ergibt dasselbe.
function saat(karten) {
    return karten.reduce((s, k) => (Math.imul(s, 31) + k.charCodeAt(0) * 128 + k.charCodeAt(1)) | 0, 7);
}

function weiter(stand) {
    return (stand + 0x6D2B79F5) | 0;
}

function zahl(stand) {
    let t = Math.imul(stand ^ (stand >>> 15), 1 | stand);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
