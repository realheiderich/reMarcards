.pragma library
.import "karten.js" as Karten
.import "offizier.js" as Offizier
.import "maumau.js" as Maumau
.import "sechs.js" as Sechs
.import "skat.js" as Skat
.import "doko.js" as Doko

// Gemeinsamer Zugang zu allen Spielen. Nur Zustand.qml und tisch.js binden diese Datei ein.
var SPIELE = {};
[["offizier", Offizier], ["maumau", Maumau], ["sechs", Sechs], ["skat", Skat], ["doko", Doko]].forEach(s => {
    if (s[1].SPIEL) SPIELE[s[0]] = s[1].SPIEL;      // null = noch nicht gebaut
});

function neu(art, karten, geber, regeln, n) {
    return Object.assign({ art: art, regeln: regeln }, SPIELE[art].neu(karten, geber, regeln, n));
}

function mische(art, regeln, zufall) {
    return Karten.mische(SPIELE[art].blatt(regeln), zufall);
}

function passt(art, regeln, karten) {
    return karten.slice().sort().join() === SPIELE[art].blatt(regeln).sort().join();
}

// platz -1 = nur, was alle sehen. "erlaubt" folgt allein aus der Sicht und kann darum nichts verraten.
function sicht(z, platz) {
    const vorher = Math.max(0, z.verlauf.length - 60);
    const s = Karten.kopie(Object.assign({
        art: z.art, platz: platz, phase: z.phase, amZug: z.amZug, geber: z.geber, verlauf: z.verlauf.slice(vorher), vorher: vorher
    }, SPIELE[z.art].sicht(z, platz)));
    s.erlaubt = SPIELE[z.art].erlaubt(s);
    s.zwischenruf = SPIELE[z.art].zwischenruf ? SPIELE[z.art].zwischenruf(s) : false;
    return s;
}

// Neuer Zustand oder null, wenn die Handlung nicht erlaubt ist
function handle(z, platz, text) {
    if (platz < 0 || sicht(z, platz).erlaubt.indexOf(text) < 0) return null;
    const nach = Karten.kopie(z);
    SPIELE[z.art].handle(nach, platz, text);
    return nach;
}

// Was ein Computerplatz sein kann; Mau-Mau kennt keine Stufen
function stufen(art) {
    return SPIELE[art].stufen || ["leicht", "mittel", "stark"];
}

function ergebnis(z) {
    return SPIELE[z.art].ergebnis(z);
}
