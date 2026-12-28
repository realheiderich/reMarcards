// Nachrechnen der Lektionen zum Doppelkopf. Regeln hier bewusst neu geschrieben.
"use strict";

const AUGEN = { A: 11, Z: 10, K: 4, D: 3, B: 2, 9: 0 };
const summe = karten => karten.reduce((s, k) => s + AUGEN[k[1]], 0);

// Normalspiel, hoch nach niedrig
const TRUMPF = ["hZ", "kD", "pD", "hD", "oD", "kB", "pB", "hB", "oB", "oA", "oZ", "oK", "o9"];
const istTrumpf = k => TRUMPF.includes(k);
const farbe = k => istTrumpf(k) ? "Trumpf" : k[0];

// Schlägt die später gelegte Karte die frühere? Von zwei gleichen nie.
function schlaegt(neu, alt) {
    if (istTrumpf(neu)) return !istTrumpf(alt) || TRUMPF.indexOf(neu) < TRUMPF.indexOf(alt);
    return !istTrumpf(alt) && neu[0] === alt[0] && "9KZA".indexOf(neu[1]) > "9KZA".indexOf(alt[1]);
}

const erlaubt = (hand, liegt) => {
    const passt = hand.filter(k => farbe(k) === farbe(liegt));
    return passt.length ? passt : hand;
};

const sieger = karten => karten.reduce((beste, k, i) => schlaegt(k, karten[beste]) ? i : beste, 0);

// Karten, die der Sprecher für diesen Stand (1 Re/Kontra … 5 schwarz) mindestens hält
const frist = stand => 12 - stand - 0;

// Punkte je Kontra- oder Re-Spieler im Normalspiel. augen: [Re, Kontra]; ansage: [Stand Re, Stand Kontra] mit 0 oder 1
// sonder: {re, kontra}; Ergebnis aus Sicht von Re
function wertung(augen, ansage, sonder) {
    const reGewinnt = augen[0] >= (ansage[1] && !ansage[0] ? 120 : 121);
    const verlierer = augen[reGewinnt ? 1 : 0];
    let wert = 1 + [90, 60, 30].filter(g => verlierer < g).length + (verlierer === 0 ? 1 : 0) + 2 * (ansage[0] + ansage[1]);
    if (!reGewinnt) wert = -(wert + 1);     // gegen die Kreuz-Damen
    return wert + (sonder ? sonder.re - sonder.kontra : 0);
}

const antwort = s => String(s.antworten[s.richtig]);
const soll = (ist, sollte) => ist === sollte ? "" : "richtig wäre " + sollte + ", nicht " + ist;
const gleich = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const zeichen = zahl => (zahl > 0 ? "+" : zahl < 0 ? "−" : "") + Math.abs(zahl);
const jaNein = (s, ja) => soll(antwort(s), ja ? "Ja" : "Nein");

module.exports = {
    dokoAugen: (p, s) => p.antwort ? soll(antwort(s), p.antwort[summe(p.karten) >= 40 ? 0 : 1])
        : soll(String(p.augen), String(summe(p.karten))),
    dokoGesamt: p => soll(String(p.augen), String(2 * 4 * Object.values(AUGEN).reduce((a, b) => a + b))),
    dokoTruempfe: p => !p.reihe.every((k, i) => k === TRUMPF[i]) || p.reihe.length !== TRUMPF.length ? "Reihenfolge stimmt nicht"
        : soll(String(p.zahl), String(2 * TRUMPF.length)),
    dokoErlaubt: (p, s) => gleich(s.gut, erlaubt(p.hand, p.liegt)) ? "" : "richtig wäre [" + erlaubt(p.hand, p.liegt) + "]",
    dokoStich: (p, s) => soll(antwort(s), p.antwort[sieger(p.karten)]),

    // Wer hat die zweite Kreuz-Dame? Richtig ist die einzige Aussage, die bei jeder Möglichkeit stimmt.
    // p.aussagen: je Antwort die Plätze, die dann alle Re wären, oder "allein"
    dokoPartei: (p, s) => {
        const welten = p.moeglich.map(zweite => new Set([p.gezeigt, zweite]));
        const stimmt = p.aussagen.map(a => welten.every(re => a === "allein" ? re.size === 1 : a.every(x => re.has(x))));
        if (stimmt.filter(x => x).length !== 1) return "nicht genau eine Aussage ist sicher";
        return soll(String(s.richtig), String(stimmt.indexOf(true)));
    },
    // Hochzeit: Partner wird, wer in den ersten drei Stichen als Erster außer "Du" gewinnt
    dokoKlaer: (p, s) => soll(antwort(s), p.antwort[p.gewinner.slice(0, 3).find(w => w !== "Du") || "allein"]),
    dokoFrist: (p, s) => soll(antwort(s), String(frist(p.stand))),
    dokoDarf: (p, s) => jaNein(s, p.karten >= frist(p.stand)),
    // Erwiderung: eine Karte weniger, als der Stand der anderen verlangt
    dokoErwidern: (p, s) => jaNein(s, p.karten >= frist(p.gegen) - 1),
    dokoWert: (p, s) => {
        const wert = wertung(p.augen, p.ansage, p.sonder);
        if (p.frage === "sieger") return soll(antwort(s), (wert > 0 ? "Re " : "Kontra ") + zeichen(Math.abs(wert)));
        return soll(antwort(s), zeichen(p.frage === "kontra" ? -wert : wert));
    }
};
