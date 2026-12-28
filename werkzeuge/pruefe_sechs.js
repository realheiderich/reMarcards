// Nachrechnen der Lektionen zu Sechsundsechzig. Regeln und Löser hier bewusst neu geschrieben.
"use strict";

const BLATT = [..."kpho"].flatMap(f => [..."AZKDB9"].map(w => f + w));
const AUGEN = { A: 11, Z: 10, K: 4, D: 3, B: 2, 9: 0 };
const HOCH = "9BDKZA";      // aufsteigend

const summe = karten => karten.reduce((s, k) => s + AUGEN[k[1]], 0);
const sticht = (neu, liegt, t) => neu[0] === liegt[0] ? HOCH.indexOf(neu[1]) > HOCH.indexOf(liegt[1]) : neu[0] === t;

// Bei leerem oder zugedecktem Talon: höher in der Farbe, sonst die Farbe, sonst Trumpf
function bedienen(hand, liegt, t) {
    const farbe = hand.filter(k => k[0] === liegt[0]);
    const hoeher = farbe.filter(k => sticht(k, liegt, t));
    const trumpf = hand.filter(k => k[0] === t);
    return hoeher.length ? hoeher : farbe.length ? farbe : trumpf.length ? trumpf : hand;
}

const ohne = (liste, k) => liste.filter(x => x !== k);
const spielwert = (augen, stiche) => !stiche ? 3 : augen < 33 ? 2 : 1;

// Talon leer, alle Karten bekannt: Spielpunkte aus Sicht von Platz 0. "dran" spielt aus.
function ende(hand, t, stand, stiche, dran) {
    const vz = p => p ? -1 : 1;
    if (stand[dran] >= 66 && stiche[dran]) return vz(dran) * spielwert(stand[1 - dran], stiche[1 - dran]);
    const werte = hand[dran].map(c => nachKarte(hand, t, stand, stiche, dran, c));
    return dran ? Math.min(...werte) : Math.max(...werte);
}

function nachKarte(hand, t, stand, stiche, dran, c) {
    const o = 1 - dran, werte = bedienen(hand[o], c, t).map(d => {
        const w = sticht(d, c, t) ? o : dran;
        const h = [hand[0], hand[1]], s = stand.slice(), n = stiche.slice();
        h[dran] = ohne(h[dran], c);
        h[o] = ohne(h[o], d);
        s[w] += summe([c, d]);
        n[w]++;
        if (h[0].length) return ende(h, t, s, n, w);
        s[w] += 10;
        if (s[0] === s[1]) return 0;
        const v = s[0] > s[1] ? 0 : 1;
        return (v ? -1 : 1) * spielwert(s[1 - v], n[1 - v]);
    });
    return o ? Math.min(...werte) : Math.max(...werte);
}

// Zugedeckt: Gewinnt Platz 0 sicher, also bei jeder Verteilung und gegen jedes Spiel?
// "moeglich" sind alle Gegnerhände, die nach dem Gesehenen noch sein können. ansage = Ausspielkarte oder "".
function sicher(t, hand, moeglich, ich, ben, dran, karte) {
    function nachStich(c, d, meine, haende, ausspieler) {
        const w = ausspieler === 0 ? (sticht(d, c, t) ? 1 : 0) : (sticht(d, c, t) ? 0 : 1);
        const punkte = summe([c, d]);
        const i = ich + (w ? 0 : punkte), b = ben + (w ? punkte : 0);
        if (!w && i >= 66) return true;
        if (w && b >= 66) return false;
        if (!meine.length) return false;
        return sicher(t, meine, haende, i, b, w, "");
    }

    if (dran === 0) {
        return (karte ? [karte] : hand).some(c => {
            const antworten = new Set(moeglich.flatMap(h => bedienen(h, c, t)));
            return [...antworten].every(d => nachStich(c, d, ohne(hand, c),
                moeglich.filter(h => bedienen(h, c, t).includes(d)).map(h => ohne(h, d)), 0));
        });
    }
    const karten = new Set(moeglich.flat());
    return [...karten].every(c => {
        const haende = moeglich.filter(h => h.includes(c)).map(h => ohne(h, c));
        return bedienen(hand, c, t).some(d => nachStich(c, d, ohne(hand, d), haende, 1));
    });
}

function auswahl(liste, k) {
    if (!k) return [[]];
    return liste.flatMap((x, i) => auswahl(liste.slice(i + 1), k - 1).map(r => [x, ...r]));
}

// p: {trumpf, hand, trumpfkarte, gefallen?, stand: [du, Ben]} – Ben hat so viele Karten wie du.
function verteilungen(p) {
    const weg = [...p.hand, p.trumpfkarte, ...(p.gefallen || [])];
    return auswahl(BLATT.filter(k => !weg.includes(k)), p.hand.length);
}

const gewinnt = (p, karte) => sicher(p.trumpf, p.hand, verteilungen(p), p.stand[0], p.stand[1], 0, karte);

const gleich = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const soll = (ist, sollte) => ist === sollte ? "" : "richtig wäre " + sollte + ", nicht " + ist;
const antwort = s => String(s.antworten[s.richtig]);

function sollKarten(s, karten, hand) {
    if (!gleich(s.gut, karten)) return "richtig wäre [" + karten + "], nicht [" + s.gut + "]";
    return hand.length > karten.length ? "" : "keine falsche Karte möglich";
}

module.exports = {
    sechsGewinnt: (p, s) => sollKarten(s, p.hand.filter(k => sticht(k, p.liegt, p.trumpf)), p.hand),
    sechsErlaubt: (p, s) => sollKarten(s, bedienen(p.hand, p.liegt, p.trumpf), p.hand),
    sechsPaar: (p, s) => {
        const paar = p.hand.filter(k => k[0] === p.farbe && (k[1] === "K" || k[1] === "D"));
        return paar.length === 2 ? sollKarten(s, paar, p.hand) : "kein Paar";
    },
    sechsStand: (p, s) => soll(antwort(s), String(p.augen + p.ansage + summe(p.karten))),
    sechsReicht: (p, s) => soll(antwort(s), p.augen + summe(p.karten) >= 66 ? "Ja" : "Nein"),
    sechsPunkte: (p, s) => soll(antwort(s), String(spielwert(p.augen, p.stiche))),
    // p.karten: je Antwort die genannten Karten
    sechsRest: (p, s) => {
        const rest = BLATT.filter(k => !p.hand.includes(k) && !p.gefallen.includes(k));
        const richtig = p.karten.map((k, i) => gleich(k, rest) ? i : -1).filter(i => i >= 0);
        return richtig.length === 1 ? soll(String(s.richtig), String(richtig[0])) : "Bens Karten sind [" + rest + "]";
    },
    // gut = alle Karten, mit denen Platz 0 gewinnt; alle anderen verlieren
    sechsEnde: (p, s) => {
        if (new Set([...p.hand, ...p.gegner]).size !== p.hand.length + p.gegner.length) return "Karte doppelt";
        const werte = p.hand.map(c => [c, nachKarte([p.hand, p.gegner], p.trumpf, p.stand, p.stiche, 0, c)]);
        if (werte.some(([, v]) => v === 0)) return "eine Karte endet unentschieden";
        return sollKarten(s, werte.filter(([, v]) => v > 0).map(([c]) => c), p.hand);
    },
    // Als Kartenwahl: gut = die Karten, mit denen der Sieg sicher ist. Als Frage: Antwort "Sicher" oder "Nicht sicher".
    sechsSicher: (p, s) => {
        if (s.art === "karte") return sollKarten(s, p.hand.filter(k => gewinnt(p, k)), p.hand);
        return soll(antwort(s), gewinnt(p, "") ? "Sicher" : "Nicht sicher");
    },
    ende: ende,
    bedienen: bedienen,
    gewinnt: gewinnt
};
