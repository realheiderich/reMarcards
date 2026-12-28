.pragma library
.import "karten.js" as Karten

// Mau-Mau, 2 bis 4 Plätze, siehe spiele/maumau.md
var SPIEL = {
    name: "Mau-Mau", plaetze: [2, 3, 4], verdeckt: true,
    phasen: { zug: "allein", gezogen: "allein", bezahlt: "allein" },
    regeln: { siebenWeiter: true, bubeAufBube: false },
    schalter: { siebenWeiter: "Sieben weitergeben", bubeAufBube: "Bube auf Bube" },
    stufen: ["computer"], mitten: ["ziehe"], schluss: "",
    runde: {
        geber: (geber, ergebnis, n) => (geber + 1) % n,
        zuEnde: () => false,
        beenden: () => true
    },
    blatt: () => Karten.blatt("AZKDB987"),
    neu: neu, erlaubt: erlaubt, handle: handle, sicht: sicht, ergebnis: ergebnis
};
var HAND = 5;

// Reihum ab Geber + 1 je eine Karte, fünfmal; die nächste ist die Startkarte.
function neu(karten, geber, regeln, n) {
    const hand = Array(n).fill(0).map(() => []);
    for (let i = 0; i < HAND * n; i++) hand[(geber + 1 + i) % n].push(karten[i]);
    return {
        phase: "zug", amZug: (geber + 1) % n, geber: geber, hand: hand, neu: hand.map(() => []),
        stapel: karten.slice(HAND * n + 1), ablage: [karten[HAND * n]], wunsch: "", strafe: 0,
        ohne: 0,                        // Züge in Folge, in denen niemand legte oder zog
        misch: Karten.saat(karten), sieger: -1, verlauf: []
    };
}

function passt(k, s) {
    const oben = s.gelegt[s.gelegt.length - 1];
    if (s.strafe) return k[1] === "7";
    if (k[1] === "B") return s.bubeAufBube || oben[1] !== "B";
    return s.wunsch ? k[0] === s.wunsch : k[0] === oben[0] || k[1] === oben[1];
}

function erlaubt(s) {
    if (s.amZug < 0 || s.platz !== s.amZug) return [];
    if (s.phase === "bezahlt") return ["weiter"];
    const h = [];
    (s.phase === "gezogen" ? s.neu.slice(-1) : s.hand).filter(k => passt(k, s)).forEach(k => {
        if (k[1] === "B" && s.hand.length > 1) Karten.FARBEN.forEach(f => h.push("spiele " + k + " " + f));
        else h.push("spiele " + k);
    });
    return h.concat(s.phase === "gezogen" ? "weiter" : "ziehe");
}

// Leerer Stapel: alles unter der obersten Karte neu mischen
function fuelle(z) {
    if (z.stapel.length || z.ablage.length < 2) return;
    z.stapel = Karten.mische(z.ablage.slice(0, -1), () => Karten.zahl(z.misch = Karten.weiter(z.misch)));
    z.ablage = z.ablage.slice(-1);
    z.verlauf.push("-1 mische");
}

function ziehe(z, p, anzahl) {
    let n = 0;
    for (; n < anzahl && z.stapel.length; n++) {
        const k = z.stapel.shift();
        z.hand[p].push(k);
        z.neu[p].push(k);
        fuelle(z);
    }
    z.verlauf.push(p + " ziehe " + n);
    return n;
}

function naechster(z, schritte) {
    z.neu[z.amZug] = [];
    z.phase = "zug";
    z.amZug = (z.amZug + schritte) % z.hand.length;
}

function schluss(z, sieger) {
    z.phase = "ende";
    z.amZug = -1;
    z.sieger = sieger;
}

function handle(z, p, text) {
    const w = text.split(" "), n = z.hand.length, q = (p + 1) % n;
    if (w[0] === "weiter") {
        z.verlauf.push(p + " weiter");
        return naechster(z, 1);
    }
    if (w[0] === "ziehe") {
        const strafe = z.strafe, kam = ziehe(z, p, strafe || 1);
        z.strafe = 0;
        z.ohne = kam ? 0 : z.ohne + 1;
        if (kam) z.phase = strafe ? "bezahlt" : "gezogen";
        else if (z.ohne === n) schluss(z, -1);
        else naechster(z, 1);
        return;
    }
    const karte = w[1], sieben = karte[1] === "7", acht = karte[1] === "8";
    z.hand[p] = Karten.ohne(z.hand[p], karte);
    z.ablage.push(karte);
    z.wunsch = w[2] || "";
    z.ohne = 0;
    z.verlauf.push(p + " " + text);
    if (!z.hand[p].length) return schluss(z, p);
    fuelle(z);
    if (acht) z.verlauf.push(q + " aus");
    if (sieben && z.regeln.siebenWeiter) z.strafe += 2;
    else if (sieben) ziehe(z, q, 2);
    naechster(z, acht || (sieben && !z.regeln.siebenWeiter) ? 2 : 1);
}

// Buben links, dann nach Farben
function sortiere(hand) {
    const farbe = k => Karten.FARBEN.indexOf(k[0]);
    const rang = k => k[1] === "B" ? farbe(k) - 4 : 8 * farbe(k) + "AZKD987".indexOf(k[1]);
    return hand.slice().sort((a, b) => rang(a) - rang(b));
}

function sicht(z, platz) {
    return {
        hand: platz < 0 ? [] : sortiere(z.hand[platz]), neu: platz < 0 ? [] : z.neu[platz],
        zahl: z.hand.map(h => h.length), stapel: z.stapel.length, gelegt: z.ablage,
        wunsch: z.wunsch, strafe: z.strafe, sieger: z.sieger,
        siebenWeiter: z.regeln.siebenWeiter, bubeAufBube: z.regeln.bubeAufBube
    };
}

function ergebnis(z) {
    if (z.phase !== "ende") return null;
    return { sieger: z.sieger < 0 ? [] : [z.sieger], punkte: z.hand.map((h, p) => p === z.sieger ? 1 : 0), rechnung: [] };
}
