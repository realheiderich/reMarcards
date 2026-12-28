// Nachrechnen der Skat-Lektionen. Regeln und Suche hier bewusst neu geschrieben.
"use strict";

const AUGEN = { A: 11, Z: 10, K: 4, D: 3, B: 2, 9: 0, 8: 0, 7: 0 };
const GRUND = { o: 9, h: 10, p: 11, k: 12, g: 24 };
const BLATT = [..."kpho"].flatMap(f => [..."AZKDB987"].map(w => f + w));

const trumpf = (k, t) => k[1] === "B" || k[0] === t;
const rang = k => k[1] === "B" ? 20 + "ohpk".indexOf(k[0]) : "789DKZA".indexOf(k[1]);
const sticht = (neu, liegt, t) => trumpf(neu, t)
    ? !trumpf(liegt, t) || rang(neu) > rang(liegt)
    : !trumpf(liegt, t) && neu[0] === liegt[0] && rang(neu) > rang(liegt);
const bedienen = (hand, erste, t) => {
    const passend = hand.filter(k => trumpf(erste, t) ? trumpf(k, t) : !trumpf(k, t) && k[0] === erste[0]);
    return passend.length ? passend : hand;
};
const antwort = s => String(s.antworten[s.richtig]);
const soll = (ist, sollte) => ist === sollte ? "" : "richtig wäre " + sollte + ", nicht " + ist;

// Trümpfe von oben: vier Buben, dann die Farbe ab Ass
const reihe = t => ["kB", "pB", "hB", "oB"].concat(t === "g" ? [] : [..."AZKD987"].map(w => t + w));

function spitzen(karten, t) {
    const r = reihe(t), mit = karten.includes(r[0]);
    let n = 0;
    while (n < r.length && karten.includes(r[n]) === mit) n++;
    return { mit, n };
}

const wert = (karten, t) => GRUND[t] * (spitzen(karten, t).n + 1);

// Gewinnt der Alleinspieler gegen jede Verteilung und jedes Gegenspiel? Er sieht nur, was gefallen ist.
// Platz 0 spielt den Stich an, 1 folgt, 2 ist der Alleinspieler. welten: [Hand 0, Hand 1].
function sicher(t, hand, welten, stich, dran, ich, gegner) {
    if (ich >= 61) return true;
    if (gegner >= 60) return false;
    if (stich.length === 3) {
        let best = 0;
        for (let i = 1; i < 3; i++) if (sticht(stich[i].k, stich[best].k, t)) best = i;
        const wer = stich[best].wer, n = stich.reduce((s, x) => s + AUGEN[x.k[1]], 0);
        const i = ich + (wer === 2 ? n : 0), g = gegner + (wer === 2 ? 0 : n);
        if (!hand.length) return i >= 61;
        return sicher(t, hand, welten, [], wer, i, g);
    }
    const weiter = (h, w, k) => sicher(t, h, w, stich.concat({ k: k, wer: dran }), (dran + 1) % 3, ich, gegner);
    const darf = h => stich.length ? bedienen(h, stich[0].k, t) : h;
    if (dran === 2) return darf(hand).some(k => weiter(hand.filter(x => x !== k), welten, k));
    const nach = new Map();
    for (const w of welten)
        for (const k of darf(w[dran])) {
            const neu = w.slice();
            neu[dran] = neu[dran].filter(x => x !== k);
            if (!nach.has(k)) nach.set(k, []);
            nach.get(k).push(neu);
        }
    return [...nach].every(([k, w]) => weiter(hand, w, k));
}

// Alle Verteilungen der ungesehenen Karten; wer nicht bedient hat, hat die Farbe nicht.
function verteilungen(t, ungesehen, stich) {
    const aus = [], n = [ungesehen.length / 2, ungesehen.length / 2];
    for (let m = 0; m < 1 << ungesehen.length; m++) {
        const a = ungesehen.filter((k, i) => m >> i & 1), b = ungesehen.filter((k, i) => !(m >> i & 1));
        if (a.length !== n[0]) continue;
        if (bedienen(b.concat(stich[1]), stich[0], t).indexOf(stich[1]) < 0) continue;
        aus.push([a, b]);
    }
    return aus;
}

module.exports = {
    skatTruempfe: (p, s) => soll(antwort(s), String(BLATT.filter(k => trumpf(k, p.trumpf)).length)),
    skatTrumpfReihe: (p, s) => soll(s.lage.reihen[0].karten.join(" "), reihe(p.trumpf).join(" ")),
    skatNullReihe: (p, s) => soll(s.lage.reihen[0].karten.join(" "), [..."AKDBZ987"].map(w => "h" + w).join(" ")),
    skatSpitzen: (p, s) => {
        const x = spitzen(s.lage.hand, p.trumpf);
        return soll(antwort(s), (x.mit ? "mit " : "ohne ") + x.n);
    },
    skatWert: (p, s) => soll(antwort(s), String(wert(s.lage.hand, p.trumpf))),
    skatReicht: (p, s) => {     // Die Spitzen stehen erst mit den zwei gedrückten Karten fest.
        const zwoelf = s.lage.hand.concat(s.lage.reihen[0].karten);
        if (new Set(zwoelf).size !== 12) return "keine zwölf Karten";
        return soll(antwort(s), wert(zwoelf, p.trumpf) >= p.reiz ? "Ja" : "Nein, überreizt");
    },
    skatSicher: (p, s) => {
        const l = s.lage, stich = l.stich.map(x => x.karte).filter(k => k);
        const welten = verteilungen(l.trumpf, l.reihen[0].karten, stich);
        const alle = l.hand.concat(stich, l.reihen[0].karten);
        if (stich.length !== 2 || new Set(alle).size !== alle.length || !welten.length) return "Lage passt nicht";
        const offen = alle.reduce((n, k) => n + AUGEN[k[1]], 0);
        if (p.augen[0] + p.augen[1] + offen !== 120) return "Augen ergeben nicht 120";
        const liegt = stich.map((k, i) => ({ k: k, wer: i }));
        const gut = bedienen(l.hand, stich[0], l.trumpf).filter(k =>
            sicher(l.trumpf, l.hand.filter(x => x !== k), welten, liegt.concat({ k: k, wer: 2 }), 0, p.augen[0], p.augen[1]));
        return gut.join() === s.gut.join() ? "" : "richtig wäre [" + gut + "], nicht [" + s.gut + "]";
    },
    // Dein Partner hat ausgespielt, der Alleinspieler kommt noch: Kann ihn eine ungesehene Karte schlagen?
    skatStich: (p, s) => {
        const liegt = s.lage.stich[0].karte, offen = s.lage.reihen[0].karten;
        return soll(antwort(s), offen.some(k => sticht(k, liegt, s.lage.trumpf)) ? "Nein" : "Ja");
    }
};
