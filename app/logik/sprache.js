.pragma library
.import "../daten/englisch.js" as Englisch

// Der Code spricht Deutsch. Erst beim Anzeigen tauscht t() die Wörter, wenn "jetzt" auf Englisch steht.
var jetzt = "de";

function setze(sprache) {
    jetzt = sprache;
}

// Zusammengesetzte Texte zerfallen an diesen Stellen.
var FUGEN = ["\n", "   ", " · ", " : "];

function t(text) {
    if (jetzt !== "en" || typeof text !== "string" || text === "") return text;
    if (Englisch.WORTE.hasOwnProperty(text)) return Englisch.WORTE[text];
    for (const fuge of FUGEN) if (text.indexOf(fuge) >= 0) return text.split(fuge).map(t).join(fuge);
    for (const m of Englisch.MUSTER) {
        const treffer = m[0].exec(text);
        if (treffer) return m[1].replace(/\$(\d)/g, (alles, i) => t(treffer[i]));
    }
    return text.indexOf(", ") >= 0 ? text.split(", ").map(t).join(", ") : text;
}

// Name des Kartenbilds: Bube und Dame tragen im Englischen J und Q.
function bild(karte) {
    return jetzt !== "en" ? karte : karte.replace(/^([kpho])B$/, "$1J").replace(/^([kpho])D$/, "$1Q");
}
