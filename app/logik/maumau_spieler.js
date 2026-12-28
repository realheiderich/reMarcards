.pragma library
.import "karten.js" as Karten

// Computerspieler für Mau-Mau: feste Faustregel, bekommt nur die Sicht seines Platzes. zufall() liefert [0,1)
function zug(s, zufall) {
    const karten = s.erlaubt.filter(t => t.indexOf("spiele") === 0).map(t => t.split(" ")[1]).filter((k, i, l) => l.indexOf(k) === i);
    const sonst = s.erlaubt[s.erlaubt.length - 1];      // "ziehe" oder "weiter"
    if (!karten.length) return sonst;
    if (s.hand.length === 1) return "spiele " + karten[0];
    const nah = s.zahl[(s.platz + 1) % s.zahl.length] <= 2;
    let beste = "", note = -1e9;
    karten.forEach(k => {
        const n = bewerte(k, s, nah) + zufall() * 0.1;
        if (n > note) {
            note = n;
            beste = k;
        }
    });
    return "spiele " + beste + (beste[1] === "B" ? " " + wunsch(s, beste) : "");
}

function inFarbe(karten, f) {
    return karten.filter(k => k[0] === f && k[1] !== "B").length;
}

// Buben aufheben; Farbe behalten, von der noch viel da ist; 7 und 8 für den, der fast fertig ist
function bewerte(k, s, nah) {
    if (k[1] === "B") return -10;
    const n = inFarbe(Karten.ohne(s.hand, k), k[0]);
    if (k[1] === "8") return n + (nah || s.zahl.length === 2 ? 3 : 0);
    if (k[1] === "7") return n + (nah ? 3 : -3);
    return n;
}

// eigene häufigste Farbe; bei Gleichstand die, von der am meisten gefallen ist
function wunsch(s, bube) {
    const rest = Karten.ohne(s.hand, bube), wert = f => 10 * inFarbe(rest, f) + s.gelegt.filter(k => k[0] === f).length;
    return Karten.FARBEN.reduce((a, f) => wert(f) > wert(a) ? f : a, "k");
}
