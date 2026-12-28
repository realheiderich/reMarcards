.pragma library
.import "karten.js" as Karten

// Doppelkopf, siehe spiele/doko.md. trumpf: "normal", k p h o (Farbsolo), d (Damen), b (Buben), a (Fleischlos);
// vor dem letzten Vorbehalt "". Gleiche Karten tragen denselben Text.
var SPIEL = {
    name: "Doppelkopf", plaetze: [4], verdeckt: true,
    phasen: { vorbehalt: "allein", spiel: "allein" },
    regeln: { neunen: true, dulle2: false },
    schalter: { neunen: "Mit Neunen", dulle2: "Zweite Herz-Zehn sticht die erste" },
    mitten: ["sage"],                                   // danach ist derselbe Platz noch dran
    schluss: "stich", stichzahl: z => z.regeln.neunen === false ? 10 : 12,
    runde: {
        geber: geber => (geber + 1) % 4,
        zuEnde: () => false,
        beenden: punkte => punkte.length % 4 === 0       // jeder hat gleich oft gegeben
    },
    blatt: blatt, neu: neu, erlaubt: erlaubt, handle: handle, sicht: sicht, ergebnis: ergebnis, zwischenruf: zwischenruf
};

var SEITEN = ["re", "kontra"];                          // Reihenfolge in ansage und spaet
var SEITENNAME = { re: "Re", kontra: "Kontra" };
var WORT = ["", "", "90", "60", "30", "schwarz"];       // Stand 1 heißt wie die Partei
var ZIEL = [0, 0, 151, 181, 211];                       // Augen nach eigener Absage
var HALT = [0, 0, 90, 60, 30];                          // Augen gegen eine Absage der anderen
var SCHWARZ = 5;
var FEHL = "AZKDB9";                                    // Rang in der Farbe, hoch nach niedrig
var TRUEMPFE = {};

function blatt(regeln) {
    const einfach = Karten.blatt(regeln.neunen === false ? "AZKDB" : "AZKDB9");
    return einfach.concat(einfach);
}

// Hoch nach niedrig
function truempfe(trumpf) {
    if (TRUEMPFE[trumpf]) return TRUEMPFE[trumpf];
    const reihe = w => Karten.FARBEN.map(f => f + w);
    let liste;
    if (trumpf === "a") liste = [];
    else if (trumpf === "d" || trumpf === "b") liste = reihe(trumpf.toUpperCase());
    else {
        const farbe = trumpf === "normal" ? "o" : trumpf;
        liste = ["hZ"].concat(reihe("D"), reihe("B"), ["A", "Z", "K", "9"].map(w => farbe + w).filter(k => k !== "hZ"));
    }
    TRUEMPFE[trumpf] = liste;
    return liste;
}

function gruppe(karte, trumpf) {
    return truempfe(trumpf).indexOf(karte) >= 0 ? "t" : karte[0];
}

// Trumpf, dann Kreuz, Pik, Herz, Karo, je von hoch nach niedrig
function sortiere(hand, trumpf) {
    const t = truempfe(trumpf);
    const ort = k => t.indexOf(k) >= 0 ? t.indexOf(k) : 100 + 10 * Karten.FARBEN.indexOf(k[0]) + FEHL.indexOf(k[1]);
    return hand.slice().sort((a, b) => ort(a) - ort(b));
}

// Schlägt die später gelegte Karte die bisher höchste? Von zwei gleichen gilt die erste, außer mit dulle2 bei der Herz-Zehn.
function schlaegt(karte, hoechste, trumpf, dulle2) {
    const t = truempfe(trumpf), n = t.indexOf(karte), a = t.indexOf(hoechste);
    if (n >= 0 && a >= 0) return n < a || (dulle2 && karte === "hZ" && hoechste === "hZ");
    if (n >= 0 || a >= 0) return n >= 0;
    return karte[0] === hoechste[0] && FEHL.indexOf(karte[1]) < FEHL.indexOf(hoechste[1]);
}

// Stelle der Siegerkarte im Stich
function gewinnt(stich, trumpf, dulle2) {
    let beste = 0;
    for (let i = 1; i < stich.length; i++) if (schlaegt(stich[i], stich[beste], trumpf, dulle2)) beste = i;
    return beste;
}

// Ab Geber + 1: viermal 3, ohne Neunen 3, 4, 3
function neu(karten, geber) {
    const hand = [[], [], [], []];
    let i = 0;
    (karten.length === 48 ? [3, 3, 3, 3] : [3, 4, 3]).forEach(n => {
        for (let j = 1; j <= 4; j++, i += n) hand[(geber + j) % 4].push(...karten.slice(i, i + n));
    });
    const vorne = (geber + 1) % 4;
    return {
        phase: "vorbehalt", amZug: vorne, geber: geber, trumpf: "", hand: hand,
        damen: hand.map(h => h.filter(k => k === "kD").length),
        ruf: ["", "", "", ""], wunsch: ["", "", "", ""], allein: -1, hochzeit: -1, klaer: 0, partner: -1,
        ansage: [0, 0], spaet: [false, false], ansagen: [],
        stich: [], letzter: [], letzterVon: -1, ausspiel: vorne,
        augen: [0, 0, 0, 0], stiche: [0, 0, 0, 0], gelegt: [[], [], [], []], gewinner: [], verlauf: []
    };
}

// Die wahre Partei, "" = steht noch nicht fest
function partei(z, p) {
    if (z.allein >= 0) return p === z.allein ? "re" : "kontra";
    if (z.hochzeit >= 0) return p === z.hochzeit ? "re" : !z.klaer ? "" : p === z.partner ? "re" : "kontra";
    return z.damen[p] ? "re" : "kontra";
}

// Zeichen am Namen: nur was öffentlich geklärt ist oder der Platz selbst gezeigt hat, nie ein Schluss daraus [T 5.5.1]
function gezeigt(z, p) {
    if (z.allein >= 0 || z.hochzeit === p || (z.hochzeit >= 0 && z.klaer)) return partei(z, p);
    if (z.hochzeit >= 0) return "";
    const ansage = z.ansagen.filter(a => a[0] === p)[0];
    if (ansage) return ansage[1];
    return z.gelegt[p].indexOf("kD") >= 0 ? "re" : "";
}

function sicht(z, platz) {
    const ende = z.phase === "ende", spiel = z.phase !== "vorbehalt";
    return {
        trumpf: z.trumpf, neunen: z.regeln.neunen !== false, dulle2: !!z.regeln.dulle2,
        ruf: z.ruf, allein: z.allein, hochzeit: z.hochzeit, klaer: z.klaer,
        ansage: z.ansage, spaet: z.spaet, ansagen: z.ansagen,
        stich: z.stich, letzter: z.letzter, letzterVon: z.letzterVon, ausspiel: z.ausspiel,
        augen: z.augen, stiche: z.stiche, gelegt: z.gelegt, gewinner: z.gewinner,
        zahl: z.hand.map(h => h.length),
        partei: [0, 1, 2, 3].map(p => ende || (spiel && p === platz) ? partei(z, p) : gezeigt(z, p)),
        hand: platz >= 0 ? sortiere(z.hand[platz], z.trumpf || "normal") : [],
        wunsch: platz >= 0 ? z.wunsch[platz] : "",
        wuensche: ende ? z.wunsch : []
    };
}

// Karten, die der Sprecher für diesen Stand mindestens noch halten muss
function frist(neunen, hochzeit, klaer, stand) {
    return (neunen ? 12 : 10) - stand - (hochzeit >= 0 && klaer ? klaer - 1 : 0);
}

// Stände, die eine Partei noch nennen darf, wenn der Sprecher n Karten hält. Nur aus Öffentlichem.
function staende(s, seite, n) {
    if (s.phase !== "spiel" || !seite || (s.hochzeit >= 0 && !s.klaer)) return [];
    const nr = SEITEN.indexOf(seite), hat = s.ansage[nr], gegen = s.ansage[1 - nr];
    const braucht = stand => frist(s.neunen, s.hochzeit, s.klaer, stand);
    // Ist der nächste Stand noch offen, sind es auch alle höheren: Sie gelten als mit übersprungen angesagt.
    if (hat < SCHWARZ && !s.spaet[nr] && n >= braucht(hat + 1)) return [1, 2, 3, 4, 5].filter(x => x > hat);
    // Erwiderung: eine Karte weniger, als der Stand der anderen verlangt
    return !hat && gegen && n >= braucht(gegen) - 1 ? [1] : [];
}

function erlaubt(s) {
    const p = s.platz;
    if (p < 0 || s.amZug < 0) return [];
    if (s.phase === "vorbehalt") {
        if (p !== s.amZug) return [];
        const hochzeit = s.hand.filter(k => k === "kD").length === 2 ? ["hochzeit"] : [];
        return ["gesund"].concat(hochzeit, "ohpkdba".split("").map(t => "solo " + t));
    }
    const liste = [];
    if (p === s.amZug) {
        const g = s.stich.length ? gruppe(s.stich[0], s.trumpf) : "";
        const passend = s.hand.filter(k => gruppe(k, s.trumpf) === g);
        (passend.length ? passend : s.hand).forEach(k => {
            if (liste.indexOf("spiele " + k) < 0) liste.push("spiele " + k);
        });
    }
    return liste.concat(staende(s, s.partei[p], s.zahl[p]).map(x => "sage " + (WORT[x] || s.partei[p])));
}

// Knopf "Ansage" auf dem Tisch: rechnet nur mit der größten Kartenzahl, nie damit, wer wirklich könnte.
function zwischenruf(s) {
    const n = Math.max(...s.zahl);
    return SEITEN.some(seite => staende(s, seite, n).length > 0);
}

function handle(z, platz, text) {
    if (z.phase === "vorbehalt") return melde(z, platz, text);
    const wort = text.split(" ");
    if (wort[0] === "sage") return sage(z, platz, wort[1]);
    z.verlauf.push(platz + " " + text);
    z.hand[platz] = Karten.ohne(z.hand[platz], wort[1]);
    z.gelegt[platz].push(wort[1]);
    z.stich.push(wort[1]);
    if (z.stich.length < 4) z.amZug = (platz + 1) % 4;
    else raeume(z);
}

// Öffentlich ist zuerst nur "gesund" oder "vorbehalt". Nach dem letzten: Solo vor Hochzeit, sonst der weiter vorn Sitzende.
function melde(z, platz, text) {
    z.wunsch[platz] = text;
    z.ruf[platz] = text === "gesund" ? "gesund" : "vorbehalt";
    z.verlauf.push(platz + " " + z.ruf[platz]);
    z.amZug = (platz + 1) % 4;
    if (platz !== z.geber) return;
    const folge = [1, 2, 3, 4].map(j => (z.geber + j) % 4);
    const solo = folge.filter(q => z.wunsch[q].indexOf("solo") === 0)[0];
    const hochzeit = folge.filter(q => z.wunsch[q] === "hochzeit")[0];
    z.phase = "spiel";
    z.trumpf = "normal";
    if (solo !== undefined) {
        z.allein = solo;
        z.trumpf = z.wunsch[solo].slice(5);
        z.verlauf.push(solo + " " + z.wunsch[solo]);
    } else if (hochzeit !== undefined) {
        z.hochzeit = hochzeit;
        z.verlauf.push(hochzeit + " hochzeit");
    }
}

function sage(z, platz, wort) {
    const seite = partei(z, platz), nr = SEITEN.indexOf(seite), stand = Math.max(1, WORT.indexOf(wort));
    // Nur als Erwiderung erlaubt: Die Partei sagt danach nichts mehr ab.
    if (stand === 1 && z.hand[platz].length < frist(z.regeln.neunen !== false, z.hochzeit, z.klaer, 1)) z.spaet[nr] = true;
    z.ansage[nr] = stand;
    z.ansagen.push([platz, seite, stand]);
    z.verlauf.push(platz + " sage " + wort);
}

function raeume(z) {
    // Im stillen Solo gilt dulle2 weiter: Ginge der Stich an die erste Herz-Zehn, wüssten es alle.
    const s = (z.ausspiel + gewinnt(z.stich, z.trumpf, z.regeln.dulle2 && z.allein < 0)) % 4;
    z.augen[s] += Karten.summe(z.stich);
    z.stiche[s]++;
    z.gewinner.push(s);
    z.letzter = z.stich;
    z.letzterVon = z.ausspiel;
    z.stich = [];
    z.ausspiel = z.amZug = s;
    const nr = z.gewinner.length;
    if (z.hochzeit >= 0 && !z.klaer && (s !== z.hochzeit || nr === 3)) {
        z.klaer = nr;
        if (s !== z.hochzeit) z.partner = s;
    }
    if (!z.hand[s].length) {
        z.phase = "ende";
        z.amZug = -1;
    }
}

// Die Wertung sammelt Posten [Art, Partei, Punkte, Name]. Punkte zählen für die genannte Partei.
function ergebnis(z) {
    if (z.phase !== "ende") return null;
    const partien = [0, 1, 2, 3].map(p => partei(z, p));
    const je = (werte, seite) => werte.reduce((a, w, p) => a + (partien[p] === seite ? w : 0), 0);
    const augen = { re: je(z.augen, "re"), kontra: je(z.augen, "kontra") };
    const stiche = { re: je(z.stiche, "re"), kontra: je(z.stiche, "kontra") };
    const stand = { re: z.ansage[0], kontra: z.ansage[1] };
    const gegner = seite => seite === "re" ? "kontra" : "re";
    const solo = partien.filter(x => x === "re").length === 1;

    const erreicht = seite => {
        const eigen = stand[seite], fremd = stand[gegner(seite)];
        if (eigen > 1) return eigen === SCHWARZ ? !stiche[gegner(seite)] : augen[seite] >= ZIEL[eigen];
        if (fremd > 1) return fremd === SCHWARZ ? stiche[seite] > 0 : augen[seite] >= HALT[fremd];
        const nurKontra = stand.kontra > 0 && !stand.re;
        return augen[seite] >= ((seite === "re") !== nurKontra ? 121 : 120);
    };
    const sieger = SEITEN.filter(erreicht)[0] || "";     // verfehlen beide ihre Absage, gewinnt niemand

    const posten = [];
    const unter = (verlierer, fuer) => {
        [90, 60, 30].forEach(g => { if (augen[verlierer] < g) posten.push(["unter", fuer, 1, String(g)]); });
        if (!stiche[verlierer]) posten.push(["unter", fuer, 1, "schwarz"]);
    };
    // Je abgesagtem Stand der anderen, gegen den die Partei genug Augen hat
    const dagegen = seite => [120, 90, 60, 30].slice(0, Math.max(0, stand[gegner(seite)] - 1)).forEach((g, i) => {
        if (augen[seite] >= g) posten.push(["dagegen", seite, 1, g + " gegen " + absage(i + 2)]);
    });
    if (sieger) {
        posten.push(["gewonnen", sieger, 1]);
        unter(gegner(sieger), sieger);
        SEITEN.forEach(seite => {
            if (stand[seite]) posten.push(["ansage", sieger, 2, SEITENNAME[seite]]);
            for (let i = 2; i <= stand[seite]; i++) posten.push(["absage", sieger, 1, absage(i)]);
        });
        dagegen(sieger);
        if (sieger === "kontra" && !solo) posten.push(["damen", sieger, 1]);
    } else {
        SEITEN.forEach(seite => {
            unter(gegner(seite), seite);
            dagegen(seite);
        });
    }
    if (!solo) sonderpunkte(z, posten);

    const wert = posten.reduce((a, e) => a + (e[1] === "re" ? e[2] : -e[2]), 0);
    return {
        sieger: [0, 1, 2, 3].filter(p => partien[p] === sieger),
        punkte: partien.map(x => x === "re" ? (solo ? 3 : 1) * wert : 0 - wert),
        augen: z.augen.slice(), rechnung: rechnung(posten, sieger || "re"),
        partei: partien, seiten: [augen.re, augen.kontra],
        still: solo && z.allein < 0 && z.hochzeit < 0
    };
}

// Fuchs, Doppelkopf und Karlchen, mit den endgültigen Parteien
function sonderpunkte(z, posten) {
    z.gewinner.forEach((wer, i) => {
        const stich = z.gelegt.map(l => l[i]), seite = partei(z, wer);    // Stelle = Platz
        if (Karten.summe(stich) >= 40) posten.push(["doppelkopf", seite, 1]);
        stich.forEach((k, p) => { if (k === "oA" && partei(z, p) !== seite) posten.push(["fuchs", seite, 1]); });
        if (i === z.gewinner.length - 1 && stich[wer] === "kB") posten.push(["karlchen", seite, 1]);
    });
}

function absage(stand) {
    return stand === SCHWARZ ? "schwarz" : "keine " + WORT[stand];
}

// Höchstens neun Zeilen [Text, Punkte], eine je Art, aus Sicht von "wessen"
function rechnung(posten, wessen) {
    const zaehle = was => namen => namen.length === 1 ? was : was + " × " + namen.length;
    const arten = [
        ["gewonnen", () => "Gewonnen"],
        ["unter", namen => "Unter " + namen.join(", ")],
        ["ansage", namen => namen.join(" und ")],
        ["absage", namen => namen.length === 1 ? "Abgesagt: " + namen[0] : "Absagen × " + namen.length],
        ["dagegen", namen => namen.length === 1 ? namen[0] : "Dagegen gehalten × " + namen.length],
        ["damen", () => "Gegen die Kreuz-Damen"],
        ["doppelkopf", zaehle("Doppelkopf")],
        ["fuchs", zaehle("Fuchs")],
        ["karlchen", zaehle("Karlchen")]
    ];
    const zeilen = [];
    arten.forEach(art => {
        const da = posten.filter(e => e[0] === art[0]);
        if (!da.length) return;
        const re = da.filter(e => e[1] === "re"), kontra = da.filter(e => e[1] === "kontra");
        const punkte = da.reduce((a, e) => a + (e[1] === wessen ? e[2] : -e[2]), 0);
        let text;
        if (re.length && kontra.length) {
            const kopf = { unter: "Unter 90 und tiefer", dagegen: "Dagegen gehalten", doppelkopf: "Doppelkopf", fuchs: "Fuchs", karlchen: "Karlchen" };
            text = kopf[art[0]] + ": Re " + re.length + ", Kontra " + kontra.length;
        } else {
            text = art[1](da.map(e => e[3]));
            if (da[0][1] !== wessen) text += ": " + SEITENNAME[da[0][1]];
        }
        zeilen.push([text, punkte]);
    });
    return zeilen;
}
