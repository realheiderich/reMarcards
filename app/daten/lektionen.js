.pragma library

// Grundlagen für alle Spiele. Form: .werkzeuge/bau/gegner/LEKTIONEN.md, nachgerechnet von werkzeuge/pruefe_lektionen.js
var LEKTIONEN = [
    {
        id: "werte", titel: "Karten und Augen", schritte: [
            { art: "zeigen", text: "Von hoch nach tief: Ass, Zehn, König, Dame, 9, 8, 7. Die Buben haben eine Sonderrolle.",
                lage: { hand: ["hA", "hZ", "hK", "hD", "h9", "h8", "h7"] },
                pruefe: { was: "reihenfolge", trumpf: "", karten: ["hA", "hZ", "hK", "hD", "h9", "h8", "h7"] } },
            { art: "zeigen", text: "Augen: Ass 11, Zehn 10, König 4, Dame 3, Bube 2. 9, 8, 7 zählen nichts. Alle 32 Karten haben zusammen 120 Augen.",
                lage: { hand: ["hA", "hZ", "hK", "hD", "hB", "h9"] }, pruefe: { was: "gesamtaugen", augen: 120 } },
            { art: "waehlen", text: "Wie viele Augen liegen in diesem Stich?",
                lage: { stich: [{ name: "Ben", karte: "kZ" }, { name: "Du", karte: "pK" }] },
                antworten: [6, 14, 15, 21], richtig: 1, hinweis: "Zehn 10, König 4.",
                beweis: "rechnung", pruefe: { was: "augen", karten: ["kZ", "pK"] } },
            { art: "waehlen", text: "Beide sind Kreuz. Welche Karte ist höher?",
                lage: { stich: [{ name: "Ben", karte: "kK" }, { name: "Du", karte: "kZ" }] },
                antworten: ["König", "Zehn"], richtig: 1, hinweis: "Die Zehn steht gleich unter dem Ass.",
                beweis: "rechnung", pruefe: { was: "hoeher", trumpf: "", karten: ["kK", "kZ"], antwort: ["König", "Zehn"] } }
        ]
    },
    {
        id: "stich", titel: "Stich und Bedienen", schritte: [
            { art: "zeigen", text: "Jeder legt eine Karte: ein Stich. Die höchste Karte der zuerst gelegten Farbe gewinnt ihn.",
                lage: { stich: [{ name: "Ben", karte: "hK" }, { name: "Du", karte: "" }] },
                folge: [{ stich: [{ name: "Ben", karte: "hK" }, { name: "Du", karte: "hA" }] }],
                pruefe: { was: "sieger", trumpf: "", karten: ["hK", "hA"], sieger: 1 } },
            { art: "waehlen", text: "Ohne Trumpf: Ben hat zuerst gelegt. Wem gehört der Stich?",
                lage: { stich: [{ name: "Ben", karte: "h9" }, { name: "Du", karte: "pA" }] },
                antworten: ["Ben", "Dir"], richtig: 0, hinweis: "Pik ist nicht die zuerst gelegte Farbe.",
                beweis: "rechnung", pruefe: { was: "stich", trumpf: "", karten: ["h9", "pA"], antwort: ["Ben", "Dir"] } },
            { art: "zeigen", text: "Du musst bedienen: die gleiche Farbe legen, wenn du eine hast. Hast du keine, darfst du jede Karte legen.",
                lage: { stich: [{ name: "Ben", karte: "hK" }, { name: "Du", karte: "" }], hand: ["pA", "hZ", "h9"] } },
            { art: "karte", text: "Ohne Trumpf. Bediene und hol dir den Stich.",
                lage: { stich: [{ name: "Ben", karte: "hK" }, { name: "Du", karte: "" }], hand: ["pA", "hZ", "h9"] },
                gut: ["hZ"], hinweis: "Du hast Herz. Welches Herz ist höher als der König?",
                beweis: "rechnung", pruefe: { was: "gewinnt", trumpf: "", liegt: "hK", hand: ["pA", "hZ", "h9"] },
                danach: { stich: [{ name: "Ben", karte: "hK" }, { name: "Du", karte: "hZ" }], hand: ["pA", "h9"] } }
        ]
    },
    {
        id: "trumpf", titel: "Trumpf", schritte: [
            { art: "zeigen", text: "Eine Farbe ist Trumpf, hier Herz. Trumpf schlägt jede andere Farbe. Bedienen geht trotzdem vor.",
                lage: { trumpf: "h", stich: [{ name: "Ben", karte: "pA" }, { name: "Du", karte: "h7" }] },
                pruefe: { was: "sieger", trumpf: "h", karten: ["pA", "h7"], sieger: 1 } },
            { art: "karte", text: "Herz ist Trumpf, du hast kein Pik. Hol dir das Ass.",
                lage: { trumpf: "h", stich: [{ name: "Ben", karte: "pA" }, { name: "Du", karte: "" }], hand: ["h7", "kK", "o9"] },
                gut: ["h7"], hinweis: "Nur ein Trumpf schlägt das Pik-Ass.",
                beweis: "rechnung", pruefe: { was: "gewinnt", trumpf: "h", liegt: "pA", hand: ["h7", "kK", "o9"] },
                danach: { stich: [{ name: "Ben", karte: "pA" }, { name: "Du", karte: "h7" }], hand: ["kK", "o9"] } },
            { art: "karte", text: "Der Stich ist verloren. Gib so wenig Augen her wie möglich.",
                lage: { trumpf: "h", stich: [{ name: "Ben", karte: "pA" }, { name: "Du", karte: "" }], hand: ["pZ", "p7", "hA"] },
                gut: ["p7"], hinweis: "Du musst Pik bedienen. Welches Pik zählt nichts?",
                beweis: "rechnung", pruefe: { was: "wenigste", trumpf: "h", liegt: "pA", hand: ["pZ", "p7", "hA"] },
                danach: { stich: [{ name: "Ben", karte: "pA" }, { name: "Du", karte: "p7" }], hand: ["pZ", "hA"] } }
        ]
    },
    {
        id: "buben", titel: "Die vier Buben", schritte: [
            { art: "zeigen", text: "In Offiziersskat und Skat sind die Buben die höchsten Trümpfe: Kreuz, Pik, Herz, Karo. Mit der Trumpffarbe sind es elf Trümpfe.",
                lage: { trumpf: "h", hand: ["kB", "pB", "hB", "oB", "hA", "hZ"] },
                pruefe: [{ was: "reihenfolge", trumpf: "h", karten: ["kB", "pB", "hB", "oB", "hA", "hZ"] }, { was: "truempfe", trumpf: "h", zahl: 11 }] },
            { art: "waehlen", text: "Herz ist Trumpf. Wer gewinnt den Stich?",
                lage: { trumpf: "h", stich: [{ name: "Ben", karte: "hA" }, { name: "Du", karte: "oB" }] },
                antworten: ["Herz-Ass", "Karo-Bube"], richtig: 1, hinweis: "Jeder Bube steht über dem Ass.",
                beweis: "rechnung", pruefe: { was: "stich", trumpf: "h", karten: ["hA", "oB"], antwort: ["Herz-Ass", "Karo-Bube"] } },
            { art: "karte", text: "Herz ist Trumpf, Karo-Ass liegt. Ein Bube gehört nie zu seiner Farbe. Was darfst du legen?",
                lage: { trumpf: "h", stich: [{ name: "Ben", karte: "oA" }, { name: "Du", karte: "" }], hand: ["oB", "o7", "kZ"] },
                gut: ["o7"], hinweis: "Der Karo-Bube ist Trumpf, kein Karo. Du hast aber Karo.",
                beweis: "rechnung", pruefe: { was: "erlaubt", trumpf: "h", liegt: "oA", hand: ["oB", "o7", "kZ"] },
                danach: { stich: [{ name: "Ben", karte: "oA" }, { name: "Du", karte: "o7" }], hand: ["oB", "kZ"] } }
        ]
    },
    {
        id: "zaehlen", titel: "Bis 61 zählen", schritte: [
            { art: "zeigen", text: "Im Offiziersskat brauchst du 61 von 120 Augen zum Gewinnen. Zähle nach jedem Stich mit.",
                lage: { reihen: [{ text: "Deine Stiche", karten: ["hA", "h9", "kZ", "k8"] }] } },
            { art: "waehlen", text: "Du hattest 35 Augen und holst diesen Stich. Wie viele fehlen dir noch bis 61?",
                lage: { stich: [{ name: "Ben", karte: "kK" }, { name: "Du", karte: "kA" }] },
                antworten: [0, 11, 15, 26], richtig: 1, hinweis: "Erst den Stich dazuzählen: 35 + 4 + 11.",
                beweis: "rechnung", pruefe: { was: "fehlen", augen: 35, karten: ["kK", "kA"] } }
        ]
    },
    {
        id: "maumau", titel: "Mau-Mau: Sieben, Acht, Bube", schritte: [
            { art: "zeigen", text: "Lege Farbe oder Wert passend. Der Bube passt fast immer und wünscht eine Farbe.",
                lage: { stich: [{ name: "Ablage", karte: "h9" }], hand: ["hK", "p9", "kB"] } },
            { art: "waehlen", text: "Zu dritt: Vor dir liegen zwei Siebenen, du hast keine. Wie viele Karten ziehst du?",
                lage: { reihen: [{ text: "Zuletzt gelegt", karten: ["k7", "p7"] }] },
                antworten: [2, 4, 6], richtig: 1, hinweis: "Jede Sieben zählt 2, und sie addieren sich.",
                beweis: "rechnung", pruefe: { was: "maumauZiehen", siebenen: 2 } },
            { art: "karte", text: "Zu zweit: Die Acht lässt den anderen aussetzen. Werde alle Karten los, bevor er drankommt.",
                lage: { stich: [{ name: "Ablage", karte: "h8" }, { name: "Du", karte: "" }], hand: ["k8", "p8", "kA"] },
                gut: ["p8"], hinweis: "Nach der letzten Acht muss das Kreuz-Ass noch passen.",
                beweis: "sicher", pruefe: { was: "maumauDurch", liegt: "h8", hand: ["k8", "p8", "kA"] },
                danach: { stich: [{ name: "Ablage", karte: "p8" }, { name: "Du", karte: "" }], hand: ["k8", "kA"] } },
            { art: "waehlen", text: "Du hast den Buben gelegt. Ben hat 3 Karten. Wünsch dir die Farbe, die er am seltensten hat.",
                lage: { reihen: [{ text: "Gefallen", karten: ["hB", "kK", "k7", "hK", "h9", "h7", "oA", "pK"] }], hand: ["kA", "k9", "kD", "pZ"] },
                antworten: ["Kreuz", "Herz", "Pik", "Karo"], richtig: 0,
                nach: ["28 %", "51 %", "60 %", "68 %"], fuss: "Bei zufälliger Verteilung",
                hinweis: "Von welcher Farbe liegt und hältst du schon das meiste?",
                beweis: "rechnung", pruefe: { was: "maumauWunsch", hand: ["kA", "k9", "kD", "pZ"], gefallen: ["hB", "kK", "k7", "hK", "h9", "h7", "oA", "pK"],
                    zahl: 3, farben: ["k", "h", "p", "o"] } },
            { art: "zeigen", text: "Faustregel: Heb den Buben auf und wünsch deine Farbe. Aber lieber Bube legen als ziehen.",
                lage: { hand: ["kB", "h9", "hK"] } },
            { art: "ausspielen", text: "Spiel eine Partie gegen den Computer.", spiel: "maumau", stufe: "computer" }
        ]
    }
];
