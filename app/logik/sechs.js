.pragma library
.import "karten.js" as Karten

// Sechsundsechzig, siehe spiele/sechs.md.
var SPIEL = {
    name: "Sechsundsechzig", plaetze: [2], verdeckt: true,
    phasen: { ausspiel: "allein", nachspiel: "allein" },
    regeln: {},
    mitten: ["tausche", "paar", "zudecke"],     // danach ist derselbe noch dran
    schluss: "antwort",
    // Zahl der Stiche dieses Spiels, sobald jeder nur noch eine Karte hatte: Nach Zudecken sind es weniger als 12.
    stichzahl: z => z.gewinner.length + Math.max(z.hand[0].length, z.hand[1].length),
    runde: {
        // Nach 0 Punkten gibt derselbe noch einmal.
        geber: (geber, ergebnis) => ergebnis.punkte.some(p => p > 0) ? 1 - geber : geber,
        zuEnde: punkte => zuEnde(punkte),
        beenden: punkte => zuEnde(punkte)
    },
    blatt: () => Karten.blatt("AZKDB9"),
    neu: neu, erlaubt: erlaubt, handle: handle, sicht: sicht, ergebnis: ergebnis
};

var ORDNUNG = "9BDKZA";     // aufsteigend; der Bube ist hier eine gewöhnliche Karte

function zuEnde(punkte) {
    return [0, 1].some(p => punkte.reduce((s, zeile) => s + zeile[p], 0) >= 7);
}

function schlaegt(neu, alt, trumpf) {
    return neu[0] === alt[0] ? ORDNUNG.indexOf(neu[1]) > ORDNUNG.indexOf(alt[1]) : neu[0] === trumpf;
}

// Trumpf, dann Kreuz, Pik, Herz, Karo, je hoch nach niedrig
function sortiert(hand, trumpf) {
    const platz = k => (k[0] === trumpf ? 0 : 1 + Karten.FARBEN.indexOf(k[0])) * 10 - ORDNUNG.indexOf(k[1]);
    return hand.slice().sort((a, b) => platz(a) - platz(b));
}

// Je drei, drei, drei, drei; die 13. Karte ist die Trumpfkarte und liegt zuunterst im Talon.
function neu(karten, geber) {
    const vorne = 1 - geber, hand = [[], []];
    hand[vorne] = karten.slice(0, 3).concat(karten.slice(6, 9));
    hand[geber] = karten.slice(3, 6).concat(karten.slice(9, 12));
    return {
        phase: "ausspiel", amZug: vorne, geber: geber, trumpf: karten[12][0], hand: hand,
        talon: karten.slice(13).concat(karten[12]), zu: -1, zuOhneStich: false, angesagt: [0, 0], paare: [[], []], muss: "",
        marken: [0, 0], tausch: ["", ""], neu: ["", ""], grund: "", sieger: -1, wert: 0,
        stich: [], letzter: [], letzterVon: -1, gewinner: [], augen: [0, 0], stiche: [0, 0], gelegt: [[], []], verlauf: []
    };
}

// talon ist hier die Zahl der Karten (Sicht)
function bedienbar(hand, erste, trumpf, streng) {
    if (!streng) return hand;
    const farbe = hand.filter(k => k[0] === erste[0]), hoeher = farbe.filter(k => schlaegt(k, erste, trumpf));
    if (hoeher.length) return hoeher;
    if (farbe.length) return farbe;
    const stechen = hand.filter(k => k[0] === trumpf);
    return stechen.length ? stechen : hand;
}

function erlaubt(s) {
    if (s.amZug < 0 || s.platz !== s.amZug) return [];
    const p = s.platz, offen = s.zu < 0 && s.talon > 0, karte = k => "spiele " + k;
    if (s.phase === "nachspiel") return bedienbar(s.hand, s.stich[0], s.trumpf, !offen).map(karte);
    const h = [];
    if (offen && !s.muss) {
        if (s.stiche[p] > 0 && s.hand.indexOf(s.trumpf + "9") >= 0) h.push("tausche");
        Karten.FARBEN.forEach(f => { if (s.hand.indexOf(f + "K") >= 0 && s.hand.indexOf(f + "D") >= 0) h.push("paar " + f); });
    }
    if (offen) h.push("zudecke");
    if (s.stiche[p] > 0) h.push("melde");
    return h.concat((s.muss ? s.hand.filter(k => k[0] === s.muss && (k[1] === "K" || k[1] === "D")) : s.hand).map(karte));
}

// Angesagtes zählt nur mit einem eigenen Stich.
function stand(z, p) {
    return z.augen[p] + (z.stiche[p] ? z.angesagt[p] : 0);
}

function beende(z, sieger, wert, grund) {
    z.phase = "ende";
    z.amZug = -1;
    z.sieger = wert ? sieger : -1;
    z.wert = wert;
    z.grund = grund;
}

// Wert eines gewonnenen Spiels nach dem Stand des Verlierers
function spielwert(z, verlierer, augen) {
    return z.stiche[verlierer] === 0 ? 3 : augen < 33 ? 2 : 1;
}

// Wer falsch meldet, zugedeckt hat und verliert: 2, war der Gewinner stichlos 3
function verloren(z, verlierer, grund) {
    const sieger = 1 - verlierer, ohne = z.zu === verlierer ? z.zuOhneStich : z.stiche[sieger] === 0;
    beende(z, sieger, ohne ? 3 : 2, grund);
}

function handle(z, platz, text) {
    const wort = text.split(" "), g = 1 - platz;
    z.verlauf.push(platz + " " + text);
    if (wort[0] === "tausche") {
        const neun = z.trumpf + "9", karte = z.talon.pop();
        z.talon.push(neun);
        z.hand[platz] = Karten.ohne(z.hand[platz], neun).concat(karte);
        if (z.neu[platz] === neun) z.neu[platz] = "";
        z.tausch[0] = karte;
        z.verlauf.push(platz + " nimmt " + karte);
    } else if (wort[0] === "paar") {
        const wert = wort[1] === z.trumpf ? 40 : 20;
        z.angesagt[platz] += wert;
        z.paare[platz].push(wort[1]);
        z.muss = wort[1];
        z.marken[0] = wert;
    } else if (wort[0] === "zudecke") {
        z.zu = platz;
        z.zuOhneStich = z.stiche[g] === 0;
    } else if (wort[0] === "melde") {
        if (stand(z, platz) < 66) verloren(z, platz, "falsch gemeldet");
        else if (z.zu === g) verloren(z, g, "gemeldet");
        else beende(z, platz, spielwert(z, g, stand(z, g)), "gemeldet");
    } else {
        spiele(z, platz, wort[1]);
    }
}

function spiele(z, platz, karte) {
    z.hand[platz] = Karten.ohne(z.hand[platz], karte);
    z.neu[platz] = "";
    z.gelegt[platz].push(karte);
    z.stich.push(karte);
    z.muss = "";
    if (z.stich.length === 1) {
        z.phase = "nachspiel";
        z.amZug = 1 - platz;
        return;
    }
    const sieger = schlaegt(karte, z.stich[0], z.trumpf) ? platz : 1 - platz;
    z.augen[sieger] += Karten.summe(z.stich);
    z.stiche[sieger]++;
    z.gewinner.push(sieger);
    z.letzter = z.stich;
    z.letzterVon = 1 - platz;
    z.stich = [];
    z.marken = [0, z.marken[0]];
    z.tausch = ["", z.tausch[0]];
    z.phase = "ausspiel";
    z.amZug = sieger;
    if (z.zu < 0 && z.talon.length) [sieger, 1 - sieger].forEach(q => {
        z.neu[q] = z.talon.shift();
        z.hand[q].push(z.neu[q]);
    });
    if (z.hand[0].length || z.hand[1].length) return;

    if (z.zu >= 0) {
        // Der letzte Stich samt 66 gilt für den Zudecker als gemeldet.
        if (sieger === z.zu && stand(z, sieger) >= 66)
            beende(z, sieger, spielwert(z, 1 - sieger, stand(z, 1 - sieger)), "gemeldet");
        else verloren(z, z.zu, "zugedeckt, nicht geschafft");
        return;
    }
    const a = [stand(z, 0), stand(z, 1)];
    a[sieger] += 10;
    if (a[0] === a[1]) return beende(z, -1, 0, "gleich viel");
    const vorne = a[0] > a[1] ? 0 : 1;
    beende(z, vorne, spielwert(z, 1 - vorne, a[1 - vorne]), "mehr Augen");
}

// Positivliste; spiele.js kopiert das Ergebnis
function sicht(z, platz) {
    const s = {
        trumpf: z.trumpf, stich: z.stich, letzter: z.letzter, letzterVon: z.letzterVon, gewinner: z.gewinner,
        augen: z.augen, stiche: z.stiche, gelegt: z.gelegt,
        hand: platz >= 0 ? sortiert(z.hand[platz], z.trumpf) : [],
        neu: platz >= 0 ? z.neu[platz] : "",
        zahl: z.hand.map(h => h.length),
        talon: z.talon.length,
        trumpfkarte: z.talon.length ? z.talon[z.talon.length - 1] : "",
        zu: z.zu, zuOhneStich: z.zuOhneStich, angesagt: z.angesagt, paare: z.paare, muss: z.muss, marken: z.marken, tausch: z.tausch
    };
    if (z.phase === "ende") {
        s.haende = z.hand.map(h => sortiert(h, z.trumpf));
        s.talonKarten = z.talon;
        s.grund = z.grund;
    }
    return s;
}

// augen: Stand beider Seiten samt Ansagen und den 10 für den letzten Stich
function ergebnis(z) {
    if (z.phase !== "ende") return null;
    const punkte = [0, 0], augen = [stand(z, 0), stand(z, 1)], paar = x => x[0] + " : " + x[1];
    const ansagen = [augen[0] - z.augen[0], augen[1] - z.augen[1]], rechnung = [["Augen " + paar(z.augen), ""]];
    if (ansagen[0] || ansagen[1]) rechnung.push(["Ansagen " + paar(ansagen), ""]);
    if (z.grund === "mehr Augen" || z.grund === "gleich viel") {
        const zehn = [0, 0];
        zehn[z.gewinner[z.gewinner.length - 1]] = 10;
        augen[0] += zehn[0];
        augen[1] += zehn[1];
        rechnung.push(["Letzter Stich " + paar(zehn), ""]);
    }
    rechnung.push(["Stand " + paar(augen), ""], [z.grund, z.wert]);
    if (z.sieger >= 0) punkte[z.sieger] = z.wert;
    return { sieger: z.sieger < 0 ? [] : [z.sieger], punkte: punkte, augen: augen, rechnung: rechnung };
}
