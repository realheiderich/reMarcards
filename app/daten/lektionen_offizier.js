.pragma library

// Offiziersskat. Lage mit ansicht "LektionOffizier": oben/unten/stich je Platz, Platz 0 bist du.
var AUSLAGE = {
    ansicht: "LektionOffizier", trumpf: "h",
    oben: [["kA", "pZ", "h9", "o8", "k9", "pK", "oD", "h7"], ["kK", "pA", "hB", "o7", "kD", "p8", "oZ", "h8"]],
    unten: [["x", "x", "x", "x", "x", "x", "x", "x"], ["x", "x", "x", "x", "x", "x", "x", "x"]],
    stich: ["", ""]
};

function lage(oben, augen, stich, unten) {
    return { ansicht: "LektionOffizier", trumpf: "h", oben: oben, augen: augen, stich: stich || ["", ""],
        unten: unten || oben.map(r => r.map(() => "")) };
}

var LEKTIONEN = [
    {
        id: "auslage", titel: "Auslage und Aufdecken", schritte: [
            { art: "zeigen", text: "Je 8 Stapel: oben offen, darunter verdeckt. Auch du kennst deine verdeckten Karten nicht.", lage: AUSLAGE },
            { art: "zeigen", text: "Nach dem Stich drehen sich die frei gewordenen Karten um, bei beiden zugleich.", lage: AUSLAGE,
                folge: [
                    { stich: ["kA", ""], oben: [["", "pZ", "h9", "o8", "k9", "pK", "oD", "h7"], AUSLAGE.oben[1]] },
                    { stich: ["kA", "kK"], oben: [["", "pZ", "h9", "o8", "k9", "pK", "oD", "h7"], ["", "pA", "hB", "o7", "kD", "p8", "oZ", "h8"]] },
                    { stich: ["", ""], oben: [["o9", "pZ", "h9", "o8", "k9", "pK", "oD", "h7"], ["p7", "pA", "hB", "o7", "kD", "p8", "oZ", "h8"]],
                        unten: [["", "x", "x", "x", "x", "x", "x", "x"], ["", "x", "x", "x", "x", "x", "x", "x"]] }
                ] },
            { art: "karte", text: "Herz ist Trumpf, du hast kein Kreuz offen. Hol dir das Kreuz-Ass. Verdeckte Karten zählen nicht.",
                lage: lage([["pZ", "h9", "oK"], ["o7", "kD", "p8"]], null, ["", "kA"], [["x", "x", "x"], ["x", "x", ""]]),
                gut: ["h9"], hinweis: "Ohne offenes Kreuz darfst du alles legen. Was schlägt das Ass?",
                beweis: "rechnung", pruefe: { was: "gewinnt", trumpf: "h", liegt: "kA", hand: ["pZ", "h9", "oK"] },
                danach: { stich: ["h9", "kA"], oben: [["pZ", "", "oK"], ["o7", "kD", "p8"]] } }
        ]
    },
    {
        id: "trumpf-holen", titel: "Trumpf holen, Zehnen retten", schritte: [
            { art: "zeigen", text: "Faustregel: Erst dem Gegner die Trümpfe nehmen, dann die Asse spielen. Sonst sticht er sie.",
                lage: lage([["pA", "h8"], ["h7", "kK"]], [55, 50]) },
            { art: "karte", text: "Herz ist Trumpf, alles liegt offen, es steht 55 : 50. Welche Karte gewinnt?",
                lage: lage([["pA", "h8"], ["h7", "kK"]], [55, 50]),
                gut: ["h8"], hinweis: "Was macht Ben, wenn du das Pik-Ass spielst?",
                nach: "70 : 50", beweis: "offen",
                pruefe: { was: "offizier", trumpf: "h", oben: [["pA", "h8"], ["h7", "kK"]], unten: [["", ""], ["", ""]], stich: ["", ""], augen: [55, 50], dran: 0, verdeckt: [] },
                danach: { stich: ["h8", "h7"], oben: [["pA", ""], ["", "kK"]] } }
        ]
    },
    {
        id: "aufdecken", titel: "Aufdecken mit Absicht", schritte: [
            { art: "zeigen", text: "Was nirgends zu sehen war, liegt noch verdeckt. Zähl diese Karten mit.",
                lage: lage([["p8", "h9", "pK"], ["h8", "oB", "oK"]], [55, 44], null, [["x", "", ""], ["x", "", ""]]) },
            { art: "waehlen", text: "Nur Pik-Ass und Pik-9 fehlen noch. Wie oft liegt das Ass unter deiner Pik-8?",
                lage: lage([["p8", "h9", "pK"], ["h8", "oB", "oK"]], [55, 44], null, [["x", "", ""], ["x", "", ""]]),
                antworten: ["1 von 4", "1 von 3", "1 von 2"], richtig: 2, hinweis: "Zwei Karten, zwei Plätze.",
                beweis: "rechnung", pruefe: { was: "anteil", treffer: 1, zaehlt: 2 } },
            { art: "karte", text: "Du führst 55 : 44. Unter zwei Karten liegen Pik-Ass und Pik-9. Höchste Gewinnchance?",
                lage: lage([["p8", "h9", "pK"], ["h8", "oB", "oK"]], [55, 44], null, [["x", "", ""], ["x", "", ""]]),
                gut: ["p8"], hinweis: "Nur eine Karte deckt bei dir etwas auf.",
                nach: "Gewinnchance 1 von 2", beweis: "zufall",
                pruefe: { was: "offizier", trumpf: "h", oben: [["p8", "h9", "pK"], ["h8", "oB", "oK"]], unten: [["x", "", ""], ["x", "", ""]],
                    stich: ["", ""], augen: [55, 44], dran: 0, verdeckt: ["pA", "p9"], chancen: { p8: "1 von 2", h9: "0 von 1", pK: "0 von 1" } } }
        ]
    },
    {
        id: "offizier-partie", titel: "Zu Ende rechnen", schritte: [
            { art: "zeigen", text: "Faustregel: Gib billige Stiche ab, wenn du danach die teuren sicherer holst.",
                lage: lage([["kK", "hZ", "k7"], ["p8", "kZ", "oZ"]], [39, 47]) },
            { art: "karte", text: "Alles offen, Herz ist Trumpf, 39 : 47. Nur eine Karte gewinnt. Welche?",
                lage: lage([["kK", "hZ", "k7"], ["p8", "kZ", "oZ"]], [39, 47]),
                gut: ["k7"], hinweis: "Ben muss Kreuz bedienen. Wer soll danach ausspielen?",
                beweis: "offen",
                pruefe: { was: "offizier", trumpf: "h", oben: [["kK", "hZ", "k7"], ["p8", "kZ", "oZ"]], unten: [["", "", ""], ["", "", ""]],
                    stich: ["", ""], augen: [39, 47], dran: 0, verdeckt: [] },
                danach: { stich: ["k7", "kZ"], oben: [["kK", "hZ", ""], ["p8", "", "oZ"]] } },
            { art: "ausspielen", text: "Spiel eine ganze Partie gegen den Computer.", spiel: "offizier", stufe: "mittel" }
        ]
    }
];
