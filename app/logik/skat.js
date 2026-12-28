.pragma library
.import "karten.js" as Karten

// Skat, siehe spiele/skat.md. Vorhand = Geber + 1, Mittelhand = Geber + 2, Hinterhand = Geber.
var REIZ = [18, 20, 22, 23, 24, 27, 30, 33, 35, 36, 40, 44, 45, 46, 48, 50, 54, 55, 59, 60, 63, 66, 70, 72, 77, 80, 81, 84, 88, 90, 96,
    99, 100, 108, 110, 117, 120, 121, 126, 130, 132, 135, 140, 143, 144, 150, 153, 154, 156, 160, 162, 165, 168, 170, 176, 180, 187, 192,
    198, 204, 216, 240, 264];
var GRUND = { k: 12, p: 11, h: 10, o: 9, g: 24 };

var SPIEL = {
    name: "Skat", plaetze: [3], verdeckt: true,
    phasen: { einsicht: "allein", reizen: "offen", skat: "allein", druecken: "allein", ansage: "allein", spiel: "allein" },
    regeln: {},
    schluss: "stich", stichzahl: 10,
    mitten: ["nimm", "hand", "druecke"],                    // erst "sage" beendet den Zug des Alleinspielers
    takt: { einsicht: 4000, reizen: 700, skat: 4000 },
    runde: {
        geber: geber => (geber + 1) % 3,
        zuEnde: () => false,
        beenden: punkte => punkte.length % 3 === 0
    },
    blatt: () => Karten.blatt("AZKDB987"),
    neu: neu, erlaubt: erlaubt, handle: handle, sicht: sicht, ergebnis: ergebnis
};

// Je 3, 2 in den Skat, je 4, je 3, immer ab Vorhand
function neu(karten, geber) {
    const hand = [[], [], []];
    let i = 0, skat = [];
    [3, 4, 3].forEach((n, runde) => {
        for (let j = 1; j <= 3; j++) {
            const p = (geber + j) % 3;
            hand[p] = hand[p].concat(karten.slice(i, i + n));
            i += n;
        }
        if (runde === 0) {
            skat = karten.slice(i, i + 2);
            i += 2;
        }
    });
    const vorhand = (geber + 1) % 3, mittelhand = (geber + 2) % 3;
    return {
        phase: "einsicht", amZug: vorhand, geber: geber, hand: hand, skat: skat, gesehen: [false, false, false],
        reiz: 0, sagt: mittelhand, hoert: vorhand, teil: 1, gebote: [0, 0, 0], weg: [false, false, false],
        allein: -1, ausDerHand: false, trumpf: "", zusatz: "", aufgegeben: false, ausspiel: vorhand,
        stich: [], letzter: [], letzterVon: -1, gewinner: [], augen: [0, 0, 0], stiche: [0, 0, 0], gelegt: [[], [], []], verlauf: []
    };
}

// Buben, Trumpf, dann Kreuz, Pik, Herz, Karo; bei Null nur nach Farben. Vor der Ansage (trumpf "") wie Grand.
function sortiere(karten, trumpf) {
    const platz = k => {
        const farbe = Karten.FARBEN.indexOf(k[0]);
        if (trumpf === "n") return farbe * 10 - Karten.NULL.indexOf(k[1]);
        if (k[1] === "B") return farbe - 200;
        return (k[0] === trumpf ? -100 : farbe * 10) - Karten.RANG.indexOf(k[1]);
    };
    return karten.slice().sort((a, b) => platz(a) - platz(b));
}

function nullwert(ausDerHand, ouvert) {
    return ouvert ? (ausDerHand ? 59 : 46) : ausDerHand ? 35 : 23;
}

// Die erlaubten "sage …", auch schon bevor "druecke" oder "hand" gebucht ist
function ansagen(s, ausDerHand) {
    const liste = [];
    ["k", "p", "h", "o", "g"].forEach(t => {
        liste.push("sage " + t);
        if (ausDerHand) liste.push("sage " + t + " schneider", "sage " + t + " schwarz", "sage " + t + " ouvert");
    });
    if (nullwert(ausDerHand, false) >= s.reiz) liste.push("sage n");
    if (nullwert(ausDerHand, true) >= s.reiz) liste.push("sage n ouvert");
    return liste;
}

// Mit (positiv gezählt) oder ohne wie viele Spitzen, aus Hand samt Skat
function spitzen(zwoelf, trumpf) {
    const reihe = Karten.FARBEN.map(f => f + "B").concat(trumpf === "g" ? [] : "AZKD987".split("").map(w => trumpf + w));
    const mit = zwoelf.indexOf(reihe[0]) >= 0;
    let n = 1;
    while (n < reihe.length && (zwoelf.indexOf(reihe[n]) >= 0) === mit) n++;
    return { mit: mit, n: n };
}

// Höchste Stufe, die nach dem Aufnehmen noch zu erreichen ist: Wer ohne spielt, wird nicht schwarz machen.
function hoechsteStufe(sp) {
    return sp.mit ? 3 : sp.n < 7 ? 2 : 1;
}

// Hinweis vor der Ansage, nur nach dem Aufnehmen: Mit Handspiel rechnet er nie, er verriete sonst den Skat.
function braucht(s, trumpf) {
    const zwoelf = s.hand.concat(s.skat);
    if (s.ausDerHand || !GRUND[trumpf] || zwoelf.length !== 12) return "";
    const sp = spitzen(zwoelf, trumpf), grund = GRUND[trumpf], hoechstens = grund * (sp.n + hoechsteStufe(sp));
    if (hoechstens < s.reiz) return "höchstens " + hoechstens + ", Reiz " + s.reiz;
    const stufe = Math.ceil(s.reiz / grund) - sp.n;
    return stufe > 2 ? "braucht Schwarz" : stufe > 1 ? "braucht Schneider" : "";
}

function erlaubt(s) {
    if (s.phase === "einsicht") return s.platz >= 0 && !s.gesehen[s.platz] ? ["gesehen"] : [];
    if (s.amZug < 0 || s.platz !== s.amZug) return [];
    if (s.phase === "reizen") {
        if (s.teil === 3) return ["passe", "reize 18"];
        if (s.amZug === s.hoert) return ["halte", "passe"];
        return ["passe"].concat(REIZ.filter(r => r > s.reiz).map(r => "reize " + r));
    }
    if (s.phase === "skat") return ["nimm", "hand"];
    if (s.phase === "druecken") {
        const paare = [];
        s.hand.forEach((a, i) => s.hand.slice(i + 1).forEach(b => paare.push("druecke " + a + " " + b)));
        return paare;
    }
    if (s.phase === "ansage") return ansagen(s, s.ausDerHand);
    const karten = Karten.bediene(s.hand, s.stich[0], s.trumpf).map(k => "spiele " + k);
    return s.platz === s.allein && s.hand.length >= 9 ? karten.concat("gibauf") : karten;
}

function ende(z) {
    z.phase = "ende";
    z.amZug = -1;
}

function alleinspieler(z, p) {
    z.allein = p;
    z.amZug = p;
    z.phase = "skat";
}

function passe(z, p) {
    z.weg[p] = true;
    if (z.teil === 3) return ende(z);
    const bleibt = p === z.sagt ? z.hoert : z.sagt;
    if (z.teil === 1) {
        z.teil = 2;
        z.sagt = z.geber;
        z.hoert = bleibt;
        z.amZug = z.geber;
    } else if (z.reiz) {
        alleinspieler(z, bleibt);
    } else {
        z.teil = 3;     // keiner hat gereizt: Vorhand darf für 18
        z.amZug = bleibt;
    }
}

function handle(z, platz, text) {
    const w = text.split(" ");
    z.verlauf.push(platz + " " + (w[0] === "druecke" ? "druecke" : text));
    if (w[0] === "gesehen") {
        z.gesehen[platz] = true;
        const fehlt = [1, 2, 3].map(i => (z.geber + i) % 3).filter(p => !z.gesehen[p]);
        if (fehlt.length) {
            z.amZug = fehlt[0];
        } else {
            z.phase = "reizen";
            z.amZug = z.sagt;
        }
    } else if (w[0] === "reize") {
        z.reiz = z.gebote[platz] = Number(w[1]);
        if (z.teil === 3) alleinspieler(z, platz);
        else z.amZug = z.hoert;
    } else if (w[0] === "halte") {
        z.gebote[platz] = z.reiz;
        z.amZug = z.sagt;
    } else if (w[0] === "passe") {
        passe(z, platz);
    } else if (w[0] === "nimm") {
        z.hand[platz] = z.hand[platz].concat(z.skat);
        z.skat = [];
        z.phase = "druecken";
    } else if (w[0] === "hand") {
        z.ausDerHand = true;
        z.phase = "ansage";
    } else if (w[0] === "druecke") {
        z.skat = [w[1], w[2]];
        z.hand[platz] = z.hand[platz].filter(k => z.skat.indexOf(k) < 0);
        z.phase = "ansage";
    } else if (w[0] === "sage") {
        z.trumpf = w[1];
        z.zusatz = w[2] || "";
        z.phase = "spiel";
        z.amZug = z.ausspiel;
        if (!z.ausDerHand && GRUND[z.trumpf]) {
            const sp = spitzen(z.hand[platz].concat(z.skat), z.trumpf);
            if (GRUND[z.trumpf] * (sp.n + hoechsteStufe(sp)) < z.reiz) ende(z);      // sicher überreizt
        }
    } else if (w[0] === "gibauf") {
        z.aufgegeben = true;
        ende(z);
    } else {
        spiele(z, platz, w[1]);
    }
}

function spiele(z, p, karte) {
    z.hand[p] = Karten.ohne(z.hand[p], karte);
    z.gelegt[p].push(karte);
    z.stich.push(karte);
    if (z.stich.length < 3) {
        z.amZug = (p + 1) % 3;
        return;
    }
    let beste = 0;
    [1, 2].forEach(i => { if (Karten.schlaegt(z.stich[i], z.stich[beste], z.trumpf)) beste = i; });
    const sieger = (z.ausspiel + beste) % 3;
    z.augen[sieger] += Karten.summe(z.stich);
    z.stiche[sieger]++;
    z.gewinner.push(sieger);
    z.letzter = z.stich;
    z.letzterVon = z.ausspiel;
    z.stich = [];
    z.ausspiel = z.amZug = sieger;
    const alleStiche = z.zusatz === "schwarz" || (z.zusatz === "ouvert" && z.trumpf !== "n");
    if (z.gewinner.length === 10 || (z.trumpf === "n" && sieger === z.allein) || (alleStiche && sieger !== z.allein)) ende(z);
}

function sicht(z, platz) {
    const vorbei = z.phase === "ende" && z.allein >= 0;
    const gedrueckt = platz === z.allein && !z.ausDerHand && (z.phase === "ansage" || z.phase === "spiel");
    return {
        gesehen: z.gesehen, reiz: z.reiz, sagt: z.sagt, hoert: z.hoert, teil: z.teil, gebote: z.gebote, weg: z.weg,
        allein: z.allein, ausDerHand: z.ausDerHand, trumpf: z.trumpf, zusatz: z.zusatz, aufgegeben: z.aufgegeben, ausspiel: z.ausspiel,
        stich: z.stich, letzter: z.letzter, letzterVon: z.letzterVon, gewinner: z.gewinner,
        augen: z.augen, stiche: z.stiche, gelegt: z.gelegt,
        hand: platz >= 0 ? sortiere(z.hand[platz], z.trumpf) : [],
        zahl: z.hand.map(h => h.length),
        offen: z.zusatz === "ouvert" ? sortiere(z.hand[z.allein], z.trumpf) : [],
        skat: vorbei || (platz >= 0 && gedrueckt) ? z.skat : [],
        haende: vorbei ? z.hand.map(h => sortiere(h, z.trumpf)) : []
    };
}

function abrechnung(z) {
    const a = z.allein, augen = z.augen[a] + Karten.summe(z.skat);
    const offen = z.zusatz === "ouvert", angesagtSchwarz = offen || z.zusatz === "schwarz";
    if (z.trumpf === "n") {
        const wert = nullwert(z.ausDerHand, offen), name = "Null" + (z.ausDerHand ? " Hand" : "") + (offen ? " ouvert" : "");
        return { wert: wert, gewonnen: !z.aufgegeben && z.stiche[a] === 0, rechnung: [[name, ""]] };
    }
    // Schneider und Schwarz gelten für beide Parteien, aber nur, wenn zu Ende gespielt wurde.
    const ganz = z.gewinner.length === 10;
    const schwarz = ganz && (z.stiche[a] === 10 || z.stiche[a] === 0);
    const schneider = ganz && (schwarz || augen >= 90 || augen <= 30);
    const stufen = ["Spiel"];
    if (z.ausDerHand) stufen.push("Hand");
    if (schneider || z.zusatz) stufen.push("Schneider");
    if (z.zusatz) stufen.push("angesagt");
    if (schwarz || angesagtSchwarz) stufen.push("Schwarz");
    if (angesagtSchwarz) stufen.push("angesagt");
    if (offen) stufen.push("ouvert");
    const sp = spitzen(z.hand[a].concat(z.gelegt[a], z.skat), z.trumpf), grund = GRUND[z.trumpf];
    const faktor = sp.n + stufen.length, wert = grund * faktor;
    const gewonnen = !z.aufgegeben && ganz && augen >= (z.zusatz ? 90 : 61) && (!angesagtSchwarz || z.stiche[a] === 10) && wert >= z.reiz;
    const zeile = [(sp.mit ? "mit " : "ohne ") + sp.n].concat(stufen.map((s, i) => s + " " + (sp.n + i + 1))).join(", ");
    return { wert: wert, gewonnen: gewonnen, grund: grund, rechnung: [[zeile, ""], [faktor + " × " + grund, ""]] };
}

function ergebnis(z) {
    if (z.phase !== "ende") return null;
    const punkte = [0, 0, 0], augen = z.augen.slice(), a = z.allein;
    if (a < 0) return { sieger: [], punkte: punkte, augen: augen, rechnung: [], allein: -1 };
    augen[a] += Karten.summe(z.skat);
    const r = abrechnung(z), rechnung = r.rechnung;
    let wert = r.wert;
    if (wert < z.reiz) {
        wert = r.grund * Math.ceil(z.reiz / r.grund);
        rechnung.push(["Reiz " + z.reiz + ": überreizt", ""]);
    }
    if (z.aufgegeben) rechnung.push(["aufgegeben", ""]);
    punkte[a] = r.gewonnen ? wert : -2 * wert;
    if (r.gewonnen) rechnung[rechnung.length - 1][1] = wert;
    else rechnung.push(["verloren, doppelt: 2 × " + wert, punkte[a]]);
    return {
        sieger: r.gewonnen ? [a] : [0, 1, 2].filter(p => p !== a),
        punkte: punkte, augen: augen, rechnung: rechnung, allein: a
    };
}

// Gesamtwertung nach Seeger-Fabian: je Zeile der Punkteliste hat nur der Alleinspieler Punkte.
function wertung(punkteliste) {
    const w = [0, 1, 2].map(() => ({ punkte: 0, gewonnen: 0, verloren: 0 }));
    punkteliste.forEach(zeile => zeile.forEach((n, a) => {
        if (!n) return;
        w[a].punkte += n + (n > 0 ? 50 : -50);
        w[a][n > 0 ? "gewonnen" : "verloren"]++;
        if (n < 0) w.forEach((x, p) => { if (p !== a) x.punkte += 40; });
    }));
    return w;
}

function gesamt(punkteliste) {
    return wertung(punkteliste).map(w => w.punkte);
}

// Rang je Platz (1 = vorn); bei Gleichstand mehr gewonnene, dann weniger verlorene Spiele, sonst geteilt.
function raenge(punkteliste) {
    const w = wertung(punkteliste);
    const vor = (a, b) => b.punkte - a.punkte || b.gewonnen - a.gewonnen || a.verloren - b.verloren;
    return w.map(ich => 1 + w.filter(x => vor(x, ich) < 0).length);
}
