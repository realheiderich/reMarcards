.pragma library

// Lektionen: Form in .werkzeuge/bau/gegner/LEKTIONEN.md
var BLATT = ["kB", "pB", "oB", "hA", "hZ", "kA", "k7", "p8", "o9", "o7"];

function zeile(text, karten) {
    return { reihen: [{ text: text, karten: karten }] };
}

var LEKTIONEN = [
    {
        id: "skat-ablauf", titel: "Einer gegen zwei", schritte: [
            { art: "zeigen", text: "Einer spielt allein gegen zwei. Je 10 Karten, 2 liegen im Skat. Allein brauchst du 61 von 120 Augen.",
                lage: { hand: BLATT }, pruefe: { was: "gesamtaugen", augen: 120 } },
            { art: "zeigen", text: "Farbspiel: Die vier Buben sind die höchsten Trümpfe, danach folgt die Trumpffarbe ab Ass.",
                lage: zeile("Trumpf bei Herz", ["kB", "pB", "hB", "oB", "hA", "hZ", "hK", "hD", "h9", "h8", "h7"]),
                pruefe: { was: "skatTrumpfReihe", trumpf: "h" } },
            { art: "waehlen", text: "Beim Grand sind nur die Buben Trumpf. Wie viele Trümpfe gibt es?",
                antworten: ["4", "8", "11"], richtig: 0, hinweis: "Von jeder Farbe einer.",
                beweis: "rechnung", pruefe: { was: "skatTruempfe", trumpf: "g" } },
            { art: "zeigen", text: "Null: kein Trumpf, und du darfst keinen Stich machen. Die Zehn steht unter dem Buben.",
                lage: zeile("Null, von hoch nach niedrig", ["hA", "hK", "hD", "hB", "hZ", "h9", "h8", "h7"]),
                pruefe: { was: "skatNullReihe" } },
            { art: "waehlen", text: "Spitzen: Trümpfe ab dem Kreuz-Buben ohne Lücke. Hast du sie, heißt es „mit“, fehlen sie, „ohne“. Wie ist es hier bei Herz?",
                lage: { hand: BLATT, trumpf: "h" }, antworten: ["mit 2", "mit 3", "ohne 2"], richtig: 0,
                hinweis: "Kreuz-, Pik-, Herz-Bube: Wo ist die erste Lücke?", beweis: "rechnung", pruefe: { was: "skatSpitzen", trumpf: "h" } },
            { art: "waehlen", text: "Mit 2, Spiel 3. Herz zählt 10. Was ist das Spiel wert?",
                lage: { hand: BLATT, trumpf: "h" }, antworten: ["20", "30", "36"], richtig: 1,
                hinweis: "Spitzen plus 1, mal Farbwert.", beweis: "rechnung", pruefe: { was: "skatWert", trumpf: "h" } },
            { art: "zeigen", text: "Karo 9, Herz 10, Pik 11, Kreuz 12, Grand 24, Null immer 23. Schneider (bis 30 Augen) und Schwarz (kein Stich) erhöhen je um 1.",
                lage: { hand: BLATT } }
        ]
    },
    {
        id: "skat-reizen", titel: "Reizen und Drücken", schritte: [
            { art: "zeigen", text: "Links vom Geber sitzt Vorhand und spielt als Erster aus. Dann kommt Mittelhand, zuletzt der Geber: Hinterhand.",
                lage: { hand: BLATT } },
            { art: "zeigen", text: "Mittelhand bietet 18, 20, 22 und so weiter, Vorhand hält oder passt. Wer bleibt, reizt mit Hinterhand. Der Letzte spielt allein.",
                lage: { hand: BLATT } },
            { art: "waehlen", text: "Du darfst bis zum Wert deines Spiels reizen. Herz ist dein Trumpf: Was ist dein höchstes Gebot?",
                lage: { hand: BLATT, trumpf: "h" }, antworten: ["22", "30", "33"], richtig: 1,
                hinweis: "Mit 2, Spiel 3, Herz 10.", beweis: "rechnung", pruefe: { was: "skatWert", trumpf: "h" } },
            { art: "waehlen", text: "Du hast bis 27 gereizt und spielst Karo. Reicht es, wenn du ohne Schneider gewinnst?",
                lage: { hand: ["kB", "oA", "oZ", "oK", "o9", "o8", "pA", "p7", "h8", "k9"], trumpf: "o", reihen: [{ text: "Gedrückt", karten: ["hD", "k8"] }] },
                antworten: ["Ja", "Nein, überreizt"], richtig: 1, hinweis: "Mit 1, Spiel 2, mal 9. Schneider zählte eins mehr.",
                beweis: "rechnung", pruefe: { was: "skatReicht", trumpf: "o", reiz: 27 } },
            { art: "waehlen", text: "Du drückst Pik-Zehn und Kreuz-König. Wie viele Augen hast du damit schon?",
                lage: zeile("Gedrückt", ["pZ", "kK"]), antworten: ["10", "14", "21"], richtig: 1,
                hinweis: "Zehn zählt 10, König 4.", beweis: "rechnung", pruefe: { was: "augen", karten: ["pZ", "kK"] } },
            { art: "waehlen", text: "14 Augen liegen im Skat. Wie viele brauchst du noch aus Stichen?",
                lage: zeile("Gedrückt", ["pZ", "kK"]), antworten: ["46", "47", "51"], richtig: 1,
                hinweis: "Du brauchst 61.", beweis: "rechnung", pruefe: { was: "fehlen", augen: 14, karten: [] } },
            { art: "schaetzen", text: "Du spielst „Hand“, also ohne den Skat anzusehen, und spielst als Erster aus. Was gewinnt häufiger?",
                lage: { hand: ["pB", "oB", "hA", "hZ", "hK", "h9", "h7", "h8", "p8", "o7"] },
                wahl: [{ text: "Grand", von100: 62 }, { text: "Herz", von100: 91 }],
                fuss: "Von 100 Blättern, offen gerechnet" }
        ]
    },
    {
        id: "skat-spiel", titel: "Sicher gewinnen", schritte: [
            { art: "zeigen", text: "Zähl die Trümpfe mit. In einem Farbspiel sind es 11: vier Buben und sieben Karten der Farbe.",
                lage: { hand: BLATT, trumpf: "o" }, pruefe: { was: "truempfe", trumpf: "o", zahl: 11 } },
            { art: "karte", text: "Karo ist Trumpf, du spielst allein. Du hast 22 Augen samt Skat, die anderen 43. Welche Karte gewinnt sicher?",
                lage: { trumpf: "o", reihen: [{ text: "Noch nicht gefallen", karten: ["h7", "h8", "hZ", "pZ", "k7", "k8", "kK", "kZ"] }],
                    stich: [{ name: "Anna", karte: "pK" }, { name: "Ben", karte: "kD" }, { name: "Du", karte: "" }],
                    hand: ["o7", "o8", "oK", "oZ", "k9"] },
                gut: ["k9"], hinweis: "Jeder deiner Trümpfe kann später noch fehlen.",
                beweis: "sicher", pruefe: { was: "skatSicher", augen: [22, 43] } },
            { art: "waehlen", text: "Dein Partner Anna spielt das Pik-Ass aus, Ben spielt allein. Gehört der Stich sicher Anna?",
                lage: { trumpf: "h", reihen: [{ text: "Noch nicht gefallen", karten: ["h9", "pK", "p7", "kD"] }],
                    stich: [{ name: "Anna", karte: "pA" }, { name: "Du", karte: "" }, { name: "Ben", karte: "" }] },
                antworten: ["Ja", "Nein"], richtig: 1, hinweis: "Was, wenn Ben kein Pik hat?",
                beweis: "stich", pruefe: { was: "skatStich" } },
            { art: "waehlen", text: "Alle Trümpfe sind gefallen. Gehört der Stich jetzt sicher Anna?",
                lage: { trumpf: "h", reihen: [{ text: "Noch nicht gefallen", karten: ["pK", "p7", "kD", "o8"] }],
                    stich: [{ name: "Anna", karte: "pA" }, { name: "Du", karte: "" }, { name: "Ben", karte: "" }] },
                antworten: ["Ja", "Nein"], richtig: 0, hinweis: "Kann noch etwas das Ass schlagen?",
                beweis: "stich", pruefe: { was: "skatStich" } },
            { art: "zeigen", text: "Faustregel: Gehört der Stich sicher deinem Partner, gib viele Augen dazu.",
                lage: { trumpf: "h", stich: [{ name: "Anna", karte: "pA" }, { name: "Du", karte: "pZ" }, { name: "Ben", karte: "p7" }] } },
            { art: "ausspielen", text: "Spiel ein ganzes Spiel gegen den Computer.", spiel: "skat", stufe: "leicht" }
        ]
    }
];
