// Jede Behauptung der Lektionen ist nachgerechnet, und das Nachrechnen merkt Falsches.
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { pruefe, pruefeSchritt } = require("../werkzeuge/pruefe_lektionen.js");
const { ladeDaten } = require("./lade.js");

const echt = o => JSON.parse(JSON.stringify(o));
const schritte = name => echt(ladeDaten(name).LEKTIONEN).flatMap(l => l.schritte);

test("alle Lektionen stimmen", () => assert.deepEqual(pruefe().fehler, []));

test("eine falsche Lösung fällt auf", () => {
    let geprueft = 0;
    for (const name of ["lektionen", "lektionen_offizier"])
        for (const s of schritte(name)) {
            if (s.art === "waehlen") {
                s.richtig = (s.richtig + 1) % s.antworten.length;
            } else if (s.art === "karte") {
                const da = s.lage.oben ? s.lage.oben[0].filter(k => k) : s.lage.hand;
                s.gut = [da.find(k => !s.gut.includes(k))];
            } else {
                continue;
            }
            geprueft++;
            assert.notDeepEqual(pruefeSchritt(s, "", {}), [], name + ": " + s.text);
        }
    assert.ok(geprueft > 12);
});

test("zu langer Text, fehlende Prüfung und doppelte Karte fallen auf", () => {
    assert.match(pruefeSchritt({ art: "zeigen", text: "x".repeat(141) }, "", {})[0], /141 Zeichen/);
    assert.notDeepEqual(pruefeSchritt({ art: "waehlen", text: "?", antworten: [1, 2], richtig: 0, hinweis: "!" }, "", {}), []);
    assert.match(pruefeSchritt({ art: "zeigen", text: "a", lage: { hand: ["hA", "hA"] } }, "", {})[0], /doppelt/);
    const tisch = (unten, augen) => ({ art: "zeigen", text: "a", lage: { ansicht: "LektionOffizier", oben: [["kZ"], ["o7"]], unten, stich: ["", "kA"], augen } });
    assert.match(pruefeSchritt(tisch([["x"], ["x"]]), "offizier", {})[0], /ungleich viele Karten: 2 und 3/);
    assert.match(pruefeSchritt(tisch([[""], [""]], [50, 50]), "offizier", {})[0], /ungleich/);
    assert.match(pruefeSchritt(tisch([["x"], [""]]), "offizier", {}).join() || "gut", /^gut$/);
});
