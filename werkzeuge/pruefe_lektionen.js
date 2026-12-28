// Rechnet jede Behauptung der Lektionen nach. Bewusst getrennt von app/logik und vom C-Programm geschrieben.
// node werkzeuge/pruefe_lektionen.js   (Ende 1, wenn etwas nicht stimmt)
// Eigene Prüfungen eines Spiels: werkzeuge/pruefe_<art>.js mit module.exports = { <was>(p, schritt) → "" | Fehlertext }.
"use strict";
const fs = require("fs");
const path = require("path");
const { ladeDaten } = require("../tests/lade.js");

const ARTEN = ["", "offizier", "sechs", "skat", "doko"];     // "" = Grundlagen
const BEWEISE = ["rechnung", "offen", "zufall", "sicher", "stich"];
const AUGEN = { A: 11, Z: 10, K: 4, D: 3, B: 2, 9: 0, 8: 0, 7: 0 };

// ---------- Kartenregeln ----------
// trumpf: k p h o, g (nur Buben), "" (kein Trumpf, Buben wie jede Karte zwischen Dame und 9)

const summe = karten => karten.reduce((s, k) => s + AUGEN[k[1]], 0);
const istTrumpf = (k, t) => t !== "" && (k[1] === "B" || k[0] === t);
const bedient = (k, erste, t) => istTrumpf(erste, t) ? istTrumpf(k, t) : !istTrumpf(k, t) && k[0] === erste[0];

function staerke(k, t) {
    if (k[1] === "B" && t !== "") return 100 + "ohpk".indexOf(k[0]);
    return ["7", "8", "9", "B", "D", "K", "Z", "A"].indexOf(k[1]);
}

// Schlägt die zweite Karte die erste?
function schlaegt(neu, alt, t) {
    if (istTrumpf(neu, t) !== istTrumpf(alt, t)) return istTrumpf(neu, t);
    if (!istTrumpf(neu, t) && neu[0] !== alt[0]) return false;
    return staerke(neu, t) > staerke(alt, t);
}

function erlaubt(hand, erste, t) {
    const passend = erste ? hand.filter(k => bedient(k, erste, t)) : [];
    return passend.length ? passend : hand;
}

function sieger(karten, t) {
    return karten.reduce((beste, k, i) => schlaegt(k, karten[beste], t) ? i : beste, 0);
}

// ---------- Offiziersskat: genaue Chance ----------
// Beide wissen gleich viel: Jede umgedrehte Karte ist eine gleichverteilt gezogene der noch unbekannten.
// Wert = [Chance zu gewinnen, Chance auf 60 : 60] für "ich"; ich suche zuerst die meisten Siege, der andere die wenigsten.

const besser = (a, b) => a[0] > b[0] + 1e-12 || (a[0] > b[0] - 1e-12 && a[1] > b[1] + 1e-12);

// lage: {trumpf, oben: [[…],[…]], unten: [["x" | ""],[…]], stich: ["", ""] je Platz, augen: [a, b], dran, verdeckt: [unbekannte Karten]}
// Platz 0 ist "ich". Gibt je erlaubter Karte dessen, der dran ist, ihren Wert.
function offizier(lage) {
    const t = lage.trumpf, gemerkt = new Map();
    // Auslage: je Platz eine Liste {k: offene Karte, u: liegt eine verdeckte darunter}
    const platz = q => lage.oben[q].map((k, i) => ({ k: k, u: lage.unten[q][i] === "x" })).filter(s => s.k || s.u);
    const liegtVon = lage.stich.findIndex(k => k);

    function wert(a, liegt, dran, meine, unbekannt) {
        if (!liegt && !a[0].length && !a[1].length) return meine > 60 ? [1, 0] : meine === 60 ? [0, 1] : [0, 0];
        const key = JSON.stringify([a, liegt, dran, meine, unbekannt]);
        let w = gemerkt.get(key);
        if (w) return w;
        for (const [, v] of zuege(a, liegt, dran, meine, unbekannt))
            if (!w || (dran === 0 ? besser(v, w) : besser(w, v))) w = v;
        gemerkt.set(key, w);
        return w;
    }

    function zuege(a, liegt, dran, meine, unbekannt) {
        const offen = a[dran].filter(s => s.k).map(s => s.k);
        return erlaubt(offen, liegt, t).map(k => [k, spiele(a, liegt, dran, meine, unbekannt, k)]);
    }

    function spiele(a, liegt, dran, meine, unbekannt, k) {
        const nach = [a[0].map(s => ({ ...s })), a[1].map(s => ({ ...s }))];
        nach[dran].find(s => s.k === k).k = "";
        if (!liegt) return wert(nach, k, 1 - dran, meine, unbekannt);
        const gewinner = schlaegt(k, liegt, t) ? dran : 1 - dran;
        const punkte = meine + (gewinner === 0 ? summe([liegt, k]) : 0);
        return decke_auf(nach, gewinner, punkte, unbekannt);
    }

    function decke_auf(a, dran, meine, unbekannt) {
        for (const q of [0, 1]) {
            const s = a[q].find(x => !x.k && x.u);
            if (!s) continue;
            const w = [0, 0];
            unbekannt.forEach((karte, i) => {
                s.k = karte;
                s.u = false;
                const v = decke_auf(a.map(r => r.map(x => ({ ...x }))), dran, meine, unbekannt.filter((x, j) => j !== i));
                w[0] += v[0] / unbekannt.length;
                w[1] += v[1] / unbekannt.length;
                s.k = "";
                s.u = true;
            });
            return w;
        }
        return wert([a[0].filter(s => s.k || s.u), a[1].filter(s => s.k || s.u)], null, dran, meine, unbekannt);
    }

    const a = [platz(0), platz(1)];
    const liegt = liegtVon < 0 ? null : lage.stich[liegtVon];
    return zuege(a, liegt, lage.dran, lage.augen[0], lage.verdeckt);
}

// "5 von 6"; null, wenn die Zahl kein einfacher Bruch ist
function bruch(p) {
    for (let n = 1; n <= 24; n++)
        if (Math.abs(p * n - Math.round(p * n)) < 1e-9) return Math.round(p * n) + " von " + n;
    return null;
}

// ---------- Mau-Mau ----------

// Zu zweit, nur eigene Züge: Welche erste Karte legt die ganze Hand ab, ohne dass der andere drankommt (Acht)?
function maumauDurch(hand, liegt) {
    return hand.filter(k => (k[0] === liegt[0] || k[1] === liegt[1]) && (hand.length === 1
        || (k[1] === "8" && maumauDurch(hand.filter(x => x !== k), k).length > 0)));
}

function binom(n, k) {
    let b = 1;
    for (let i = 0; i < k; i++) b = b * (n - i) / (i + 1);
    return b;
}

// Chance in Prozent, dass jemand mit "zahl" der unbekannten Karten eine der Wunschfarbe hat (Bube auf Bube aus)
function maumauChance(p, farbe) {
    const alle = [];
    for (const f of "kpho") for (const w of "AZKDB987") alle.push(f + w);
    const fehlt = alle.filter(k => !p.hand.includes(k) && !p.gefallen.includes(k));
    const passend = fehlt.filter(k => k[0] === farbe && k[1] !== "B").length;
    return Math.round(100 * (1 - binom(fehlt.length - passend, p.zahl) / binom(fehlt.length, p.zahl)));
}

// ---------- Prüfungen ----------

const gleich = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const antwort = s => String(s.antworten[s.richtig]);
const soll = (ist, sollte) => ist === sollte ? "" : "richtig wäre " + sollte + ", nicht " + ist;
const sollKarten = (s, karten) => gleich(s.gut, karten) ? "" : "richtig wäre [" + karten + "], nicht [" + s.gut + "]";

const PRUEFUNGEN = {
    augen: (p, s) => soll(antwort(s), String(summe(p.karten))),
    fehlen: (p, s) => soll(antwort(s), String(Math.max(0, 61 - p.augen - summe(p.karten)))),
    // p.antwort: je Karte in Spielfolge der Antworttext
    stich: (p, s) => soll(antwort(s), p.antwort[sieger(p.karten, p.trumpf)]),
    hoeher: (p, s) => soll(antwort(s), p.antwort[sieger(p.karten, p.trumpf)]),
    erlaubt: (p, s) => sollKarten(s, erlaubt(p.hand, p.liegt, p.trumpf)),
    gewinnt: (p, s) => sollKarten(s, erlaubt(p.hand, p.liegt, p.trumpf).filter(k => schlaegt(k, p.liegt, p.trumpf))),
    // Der Stich ist verloren: möglichst wenig Augen
    wenigste: (p, s) => {
        const m = erlaubt(p.hand, p.liegt, p.trumpf);
        if (m.some(k => schlaegt(k, p.liegt, p.trumpf))) return "der Stich ist doch zu gewinnen";
        const wenig = Math.min(...m.map(k => AUGEN[k[1]]));
        return sollKarten(s, m.filter(k => AUGEN[k[1]] === wenig));
    },
    // Aussagen im Text über Rang, Augen und Trümpfe
    reihenfolge: p => p.karten.every((k, i) => !i || schlaegt(p.karten[i - 1], k, p.trumpf)) ? "" : "Reihenfolge stimmt nicht",
    gesamtaugen: p => soll(String(p.augen), String(4 * Object.values(AUGEN).reduce((a, b) => a + b))),
    truempfe: p => {
        let n = 0;
        for (const f of "kpho") for (const w of "AZKDB987") n += istTrumpf(f + w, p.trumpf);
        return soll(String(p.zahl), String(n));
    },
    sieger: p => soll(String(p.sieger), String(sieger(p.karten, p.trumpf))),
    // p: {zaehlt: verdeckte Plätze, treffer: davon günstige} → Antwort als "1 von 4"
    anteil: (p, s) => soll(antwort(s), bruch(p.treffer / p.zaehlt)),
    // Beste Karte(n) im Offiziersskat: p wie bei offizier(), dazu chancen: je Karte "3 von 4" (optional)
    offizier: (p, s) => {
        const werte = offizier(p);
        let beste = null;
        for (const [, v] of werte) if (!beste || besser(v, beste)) beste = v;
        const karten = werte.filter(([, v]) => !besser(beste, v)).map(([k]) => k);
        if (s.beweis === "offen" && p.verdeckt.length) return "offen, aber es liegt noch etwas verdeckt";
        for (const [k, c] of Object.entries(p.chancen || {})) {
            const v = werte.find(w => w[0] === k);
            if (!v || bruch(v[1][0]) !== c) return "Chance von " + k + " ist " + (v && bruch(v[1][0])) + ", nicht " + c;
        }
        // Höchstens 4 verdeckte, sonst rechnet das zu lange; Abstand mindestens 10 Punkte
        if (p.verdeckt.length > 4) return "mehr als 4 verdeckte Karten";
        const zweite = werte.filter(([k]) => !karten.includes(k)).map(([, v]) => v[0]);
        if (s.beweis === "zufall" && zweite.length && beste[0] - Math.max(...zweite) < .1) return "Abstand unter 10 Prozentpunkten";
        return sollKarten(s, karten);
    },
    // Was die gute oder schlechte Karte am Ende bringt: p.karte, p.ausgang = [Sieg, Unentschieden]
    ausgang: p => {
        const v = offizier(p).find(w => w[0] === p.karte);
        return v && Math.abs(v[1][0] - p.ausgang[0]) < 1e-9 && Math.abs(v[1][1] - p.ausgang[1]) < 1e-9
            ? "" : p.karte + " endet " + JSON.stringify(v && v[1]) + ", nicht " + JSON.stringify(p.ausgang);
    },
    maumauZiehen: (p, s) => soll(antwort(s), String(2 * p.siebenen)),
    maumauDurch: (p, s) => sollKarten(s, maumauDurch(p.hand, p.liegt)),
    maumauWunsch: (p, s) => {
        const chancen = p.farben.map(f => maumauChance(p, f));
        const text = chancen.map(c => c + " %");
        if (JSON.stringify(text) !== JSON.stringify(s.nach)) return "Chancen sind " + text.join(", ");
        return soll(String(s.richtig), String(chancen.indexOf(Math.min(...chancen))));
    }
};

// ---------- Form ----------

const KARTE = /^[kpho][AZKDB987]$/;

function pruefeSchritt(s, art, eigene) {
    const fehler = [];
    const lang = (t, was) => { if (t && t.length > 140) fehler.push(was + " hat " + t.length + " Zeichen"); };
    if (!["zeigen", "karte", "waehlen", "schaetzen", "ausspielen"].includes(s.art)) return ["unbekannte Art " + s.art];
    if (!s.text) fehler.push("Text fehlt");
    lang(s.text, "Text");
    lang(s.hinweis, "Hinweis");
    const behauptet = s.art === "karte" || s.art === "waehlen";
    if (behauptet && (!BEWEISE.includes(s.beweis) || !s.pruefe)) fehler.push("Beweisart oder Prüfung fehlt");
    if (behauptet && !s.hinweis) fehler.push("Hinweis fehlt");
    if (s.art === "waehlen" && (!Array.isArray(s.antworten) || s.antworten.length < 2 || s.antworten.length > 6
        || !(s.richtig >= 0 && s.richtig < s.antworten.length))) fehler.push("Antworten");
    if (s.art === "karte") {
        const l = s.lage || {}, da = [].concat(l.hand || [], ...(l.oben || []));
        if (!s.gut || !s.gut.length || !s.gut.every(k => da.includes(k))) fehler.push("gute Karte liegt nicht in der Lage");
    }
    if (s.art === "schaetzen" && !(s.wahl && s.wahl.every(w => w.text && w.von100 >= 0 && w.von100 <= 100))) fehler.push("wahl");
    if (s.art === "ausspielen" && !["offizier", "maumau", "sechs", "skat", "doko"].includes(s.spiel)) fehler.push("spiel fehlt");
    // Jede Karte nur einmal, außer im Doppelkopf
    const lagen = [s.lage, ...(s.folge || []), s.danach].filter(Boolean);
    let lage = {};
    for (const teil of lagen) {
        lage = Object.assign({}, lage, teil);
        const alle = [].concat(lage.hand || [], ...(lage.oben || []), (lage.stich || []).map(x => typeof x === "string" ? x : x.karte),
            ...(lage.reihen || []).map(r => r.karten)).filter(k => k);
        for (const k of alle) if (!KARTE.test(k)) fehler.push("keine Karte: " + k);
        if (lage.ansicht === "LektionOffizier") {
            // Beide haben gleich viele Karten; wer schon im Stich liegt, hat eine gespielt.
            const zahl = q => lage.oben[q].concat(lage.unten[q], lage.stich[q]).filter(k => k).length;
            if (zahl(0) !== zahl(1)) fehler.push("ungleich viele Karten: " + zahl(0) + " und " + zahl(1));
            if (teil === s.lage && lage.augen && !lage.unten.flat().includes("x") && lage.augen[0] + lage.augen[1] + summe(alle) !== 120) fehler.push("nicht 120 Augen");
        }
        if (art !== "doko" && new Set(alle).size !== alle.length) fehler.push("Karte doppelt in der Lage: " + alle);
    }
    for (const p of [].concat(s.pruefe || [])) {
        const f = PRUEFUNGEN[p.was] || eigene[p.was];
        const meldung = f ? f(p, s) : "unbekannte Prüfung " + p.was;
        if (meldung) fehler.push(p.was + ": " + meldung);
    }
    return fehler;
}

function pruefe() {
    const fehler = [], ids = new Set();
    let schritte = 0;
    for (const art of ARTEN) {
        const name = "lektionen" + (art ? "_" + art : "");
        if (!fs.existsSync(path.join(__dirname, "..", "app", "daten", name + ".js"))) continue;
        const datei = path.join(__dirname, "pruefe_" + art + ".js");
        const eigene = art && fs.existsSync(datei) ? require(datei) : {};
        for (const l of ladeDaten(name).LEKTIONEN) {
            const id = art + ":" + l.id;
            if (!l.id || !l.titel || !l.schritte || !l.schritte.length || ids.has(id)) fehler.push(name + " " + l.id + ": Form");
            ids.add(id);
            (l.schritte || []).forEach((s, i) => {
                schritte++;
                for (const f of pruefeSchritt(JSON.parse(JSON.stringify(s)), art, eigene)) fehler.push(name + " " + l.id + " " + (i + 1) + ": " + f);
            });
        }
    }
    return { fehler, lektionen: ids.size, schritte };
}

module.exports = { pruefe, pruefeSchritt, offizier, bruch };

if (require.main === module) {
    const e = pruefe();
    e.fehler.forEach(f => console.log(f));
    console.log(e.lektionen + " Lektionen, " + e.schritte + " Schritte, " + e.fehler.length + " Fehler");
    process.exitCode = e.fehler.length ? 1 : 0;
}
