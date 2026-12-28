.pragma library

// Zeilen für das C-Programm "gegner" (Nachricht 1) und seine Antworten (Nachricht 101, je eine Zeile).
// Listen mit ",", Listen von Listen mit "/", Leerzeichen als "_". Die Stufe reist als sicht.stufe mit.

function wert(v, tiefe) {
    if (Array.isArray(v)) return v.map(x => wert(x, tiefe + 1)).join(tiefe ? "," : v.some(Array.isArray) ? "/" : ",");
    return String(v === true ? 1 : v === false ? 0 : v).replace(/\s/g, "_");
}

function zeile(nr, ms, saat, sicht) {
    let text = "zug " + nr + " " + ms + " " + saat;
    for (const name in sicht) {
        const v = sicht[name];
        if (v !== null && v !== undefined) text += " " + name + "=" + wert(v, 0);
    }
    return text;
}

// {nr, handlung} oder null, wenn die Zeile keine Handlung nennt
function lies(text) {
    const m = /^zug (\d+) ([^-\n][^\n]*?)\s*$/.exec(text);
    return m ? { nr: Number(m[1]), handlung: m[2] } : null;
}
