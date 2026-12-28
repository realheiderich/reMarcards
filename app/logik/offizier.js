.pragma library
.import "karten.js" as Karten

// Offiziersskat, siehe spiele/offizier.md. "Ansager" ist, wer nicht gibt.
var SPIEL = {
    name: "Offiziersskat", plaetze: [2], verdeckt: false,
    phasen: { trumpf: "offen", spiel: "offen" },
    regeln: {},
    schluss: "stich", stichzahl: 16,
    runde: {
        spiele: 6,
        geber: geber => 1 - geber,
        zuEnde: punkte => punkte.length >= 6,
        beenden: () => false
    },
    blatt: () => Karten.blatt("AZKDB987"),
    neu: neu, erlaubt: erlaubt, handle: handle, sicht: sicht, ergebnis: ergebnis
};

// In Vierergruppen, abwechselnd: verdeckt Ansager, verdeckt Geber, offen Ansager, offen Geber; dann die zweite Reihe ebenso.
// Bei der Ansage liegen davon erst die ersten drei Gruppen, den Rest verbirgt sicht().
function neu(karten, geber) {
    const ansager = 1 - geber, unten = [[], []], oben = [[], []];
    [[unten, ansager], [unten, geber], [oben, ansager], [oben, geber],
     [unten, ansager], [unten, geber], [oben, ansager], [oben, geber]].forEach((w, i) =>
        karten.slice(i * 4, i * 4 + 4).forEach(k => w[0][w[1]].push(k)));
    return {
        phase: "trumpf", amZug: ansager, geber: geber, trumpf: "", oben: oben, unten: unten,
        stich: [], letzter: [], letzterVon: -1, gewinner: [], augen: [0, 0], stiche: [0, 0], gelegt: [[], []], verlauf: []
    };
}

function erlaubt(s) {
    if (s.amZug < 0 || s.platz !== s.amZug) return [];
    if (s.phase === "trumpf") return ["k", "p", "h", "o", "g"].map(t => "trumpf " + t);
    return Karten.bediene(s.oben[s.platz].filter(k => k), s.stich[0], s.trumpf).map(k => "spiele " + k);
}

function handle(z, platz, text) {
    const wort = text.split(" ");
    z.verlauf.push(platz + " " + text);
    if (wort[0] === "trumpf") {
        z.trumpf = wort[1];
        z.phase = "spiel";
        return;
    }
    z.oben[platz][z.oben[platz].indexOf(wort[1])] = "";
    z.gelegt[platz].push(wort[1]);
    z.stich.push(wort[1]);
    z.amZug = 1 - platz;
    if (z.stich.length < 2) return;

    const sieger = Karten.schlaegt(z.stich[1], z.stich[0], z.trumpf) ? platz : 1 - platz;
    z.augen[sieger] += Karten.summe(z.stich);
    z.stiche[sieger]++;
    z.gewinner.push(sieger);
    z.letzter = z.stich;
    z.letzterVon = 1 - platz;
    z.stich = [];
    // Erst jetzt umdrehen, beide zugleich: Sonst kennt der Nachspielende eine Karte mehr.
    [0, 1].forEach(q => z.oben[q].forEach((k, i) => {
        if (k || !z.unten[q][i]) return;
        z.oben[q][i] = z.unten[q][i];
        z.unten[q][i] = "";
        z.verlauf.push(q + " deckt " + z.oben[q][i]);
    }));
    z.amZug = sieger;
    if (z.gewinner.length === 16) {
        z.phase = "ende";
        z.amZug = -1;
    }
}

// Alles liegt offen oder ist für beide verdeckt: Die Sicht hängt nicht vom Platz ab.
function sicht(z) {
    const ansage = z.phase === "trumpf";
    return {
        trumpf: z.trumpf, stich: z.stich, letzter: z.letzter, letzterVon: z.letzterVon, gewinner: z.gewinner,
        augen: z.augen, stiche: z.stiche, gelegt: z.gelegt,
        oben: z.oben.map((reihe, q) => reihe.map((k, i) => !ansage || (i < 4 && q !== z.geber) ? k : "")),
        unten: z.unten.map(reihe => reihe.map((k, i) => k && (!ansage || i < 4) ? "x" : ""))
    };
}

function ergebnis(z) {
    if (z.phase !== "ende") return null;
    if (z.augen[0] === 60) return { sieger: [], augen: z.augen.slice(), punkte: [1, 1], rechnung: [["60 : 60", 1]] };
    const wer = z.augen[0] > 60 ? 0 : 1, punkte = [0, 0], rechnung = [["Gewonnen", 2]];
    if (z.augen[1 - wer] <= 30) rechnung.push(["Gegner höchstens 30 Augen", 1]);
    if (z.stiche[1 - wer] === 0) rechnung.push(["Gegner ohne Stich", 1]);
    punkte[wer] = rechnung.reduce((s, r) => s + r[1], 0);
    return { sieger: [wer], augen: z.augen.slice(), punkte: punkte, rechnung: rechnung };
}
