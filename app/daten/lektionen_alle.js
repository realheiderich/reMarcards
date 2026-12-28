.pragma library
.import "lektionen.js" as Grundlagen
.import "lektionen_offizier.js" as Offizier
.import "lektionen_sechs.js" as Sechs
.import "lektionen_skat.js" as Skat
.import "lektionen_doko.js" as Doko

// Die Reiter der Lektionsseite; leere fehlen dort.
var REITER = [["grundlagen", "Grundlagen", Grundlagen], ["offizier", "Offiziersskat", Offizier], ["sechs", "Sechsundsechzig", Sechs],
    ["skat", "Skat", Skat], ["doko", "Doppelkopf", Doko]]
    .map(r => ({ art: r[0], name: r[1], lektionen: r[2].LEKTIONEN || [] }))
    .filter(r => r.lektionen.length > 0);

function reiter(art) {
    return REITER.filter(r => r.art === art)[0] || REITER[0];
}

function lektion(art, id) {
    return reiter(art).lektionen.filter(l => l.id === id)[0] || null;
}
