.pragma library

// Sechsundsechzig, siehe spiele/sechs.md, Abschnitt 9. Nachgerechnet von werkzeuge/pruefe_sechs.js.
var GEFALLEN = ["hK", "hD", "hZ", "hB", "h9", "kA", "kZ", "kD", "kB", "k9", "pA", "pZ", "pK", "pD", "pB", "oZ", "oK", "oD", "oB", "o9"];

var LEKTIONEN = [
    {
        id: "sechs-regeln", titel: "Ziehen ohne Bedienen", schritte: [
            { art: "zeigen", text: "Zu zweit mit 24 Karten. Von hoch nach tief: Ass, Zehn, König, Dame, Bube, 9. Der Bube ist hier eine kleine Karte.",
                lage: { hand: ["hA", "hZ", "hK", "hD", "hB", "h9"] },
                pruefe: { was: "reihenfolge", trumpf: "", karten: ["hA", "hZ", "hK", "hD", "hB", "h9"] } },
            { art: "zeigen", text: "Ass 11, Zehn 10, König 4, Dame 3, Bube 2 Augen, zusammen 120. Wer zuerst 66 hat und das meldet, gewinnt.",
                lage: { hand: ["hA", "hZ", "hK", "hD", "hB", "h9"] }, pruefe: { was: "gesamtaugen", augen: 120 } },
            { art: "zeigen", text: "Jeder hat 6 Karten, der Rest ist der Talon. Die offene Karte zeigt den Trumpf. Nach jedem Stich zieht jeder eine, der Gewinner zuerst.",
                lage: { trumpf: "h", reihen: [{ text: "Trumpfkarte", karten: ["hA"] }], hand: ["hB", "kZ", "kD", "pK", "p9", "oA"] } },
            { art: "karte", text: "Herz ist Trumpf. Solange der Talon offen liegt, musst du nicht bedienen. Hol dir das Kreuz-Ass.",
                lage: { trumpf: "h", stich: [{ name: "Ben", karte: "kA" }, { name: "Du", karte: "" }], hand: ["hB", "kZ", "p9"] },
                gut: ["hB"], hinweis: "Nur ein Trumpf schlägt das Ass.",
                beweis: "rechnung", pruefe: { was: "sechsGewinnt", trumpf: "h", liegt: "kA", hand: ["hB", "kZ", "p9"] },
                danach: { stich: [{ name: "Ben", karte: "kA" }, { name: "Du", karte: "hB" }], hand: ["kZ", "p9"] } },
            { art: "karte", text: "Ben legt den Herz-König, Herz ist Trumpf. Hol dir den Stich.",
                lage: { trumpf: "h", stich: [{ name: "Ben", karte: "hK" }, { name: "Du", karte: "" }], hand: ["hB", "hZ", "kA"] },
                gut: ["hZ"], hinweis: "Der Bube steht hier unter dem König.",
                beweis: "rechnung", pruefe: { was: "sechsGewinnt", trumpf: "h", liegt: "hK", hand: ["hB", "hZ", "kA"] },
                danach: { stich: [{ name: "Ben", karte: "hK" }, { name: "Du", karte: "hZ" }], hand: ["hB", "kA"] } },
            { art: "karte", text: "König und Dame einer Farbe sagst du beim Ausspielen an: 20, in Trumpf 40. Welche Karten gehören zum 40er?",
                lage: { trumpf: "h", stich: [{ name: "Du", karte: "" }, { name: "Ben", karte: "" }], hand: ["hK", "hD", "pA"] },
                gut: ["hK", "hD"], hinweis: "Trumpf ist Herz.",
                beweis: "rechnung", pruefe: { was: "sechsPaar", trumpf: "h", farbe: "h", hand: ["hK", "hD", "pA"] },
                danach: { stich: [{ name: "Du", karte: "hD" }, { name: "Ben", karte: "" }], hand: ["hK", "pA"] } },
            { art: "zeigen", text: "Mit der Trumpf-9 und einem eigenen Stich darfst du beim Ausspielen die offene Trumpfkarte eintauschen.",
                lage: { trumpf: "h", reihen: [{ text: "Trumpfkarte", karten: ["hA"] }], hand: ["h9", "kK", "pZ"] },
                folge: [{ reihen: [{ text: "Trumpfkarte", karten: ["h9"] }], hand: ["hA", "kK", "pZ"] }] }
        ]
    },
    {
        id: "sechs-zaehlen", titel: "Mitzählen und melden", schritte: [
            { art: "zeigen", text: "Zähl nach jedem Stich mit. Die App hilft nicht. Angesagtes zählt erst mit einem Stich. Meldest du falsch, kriegt der andere 2 oder 3 Punkte." },
            { art: "waehlen", text: "Das sind deine Stiche. Wie viele Augen hast du?",
                lage: { reihen: [{ text: "Deine Stiche", karten: ["hA", "kZ", "pK", "pB", "oD", "o9"] }] },
                antworten: [28, 30, 33, 35], richtig: 1, hinweis: "11 + 10 + 4 + 2 + 3 + 0.",
                beweis: "rechnung", pruefe: { was: "augen", karten: ["hA", "kZ", "pK", "pB", "oD", "o9"] } },
            { art: "waehlen", text: "30 Augen und 40 angesagt. Du holst diesen Stich. Wie viel hast du?",
                lage: { trumpf: "h", stich: [{ name: "Ben", karte: "kB" }, { name: "Du", karte: "kA" }] },
                antworten: [53, 70, 83], richtig: 2, hinweis: "30 und 40, dazu Bube und Ass.",
                beweis: "rechnung", pruefe: { was: "sechsStand", augen: 30, ansage: 40, karten: ["kB", "kA"] } },
            { art: "waehlen", text: "Du hast 52 Augen und holst diesen Stich. Darfst du 66 melden?",
                lage: { stich: [{ name: "Ben", karte: "pZ" }, { name: "Du", karte: "pA" }] },
                antworten: ["Ja", "Nein"], richtig: 0, hinweis: "Zehn und Ass sind 21 Augen.",
                beweis: "rechnung", pruefe: { was: "sechsReicht", augen: 52, karten: ["pZ", "pA"] } },
            { art: "waehlen", text: "Du meldest richtig. Ben hat 20 Augen. Wie viele Punkte bekommst du? (Ohne Stich 3, unter 33 sind es 2, sonst 1.)",
                antworten: [1, 2, 3], richtig: 1, hinweis: "Ben hat einen Stich, aber keine 33.",
                beweis: "rechnung", pruefe: { was: "sechsPunkte", augen: 20, stiche: 1 } },
            { art: "zeigen", text: "Meldet niemand, bringt der letzte Stich 10 Augen extra, und wer mehr hat, gewinnt. Eine Partie geht bis 7 Punkte." },
            { art: "waehlen", text: "Der Talon ist leer, alles andere ist gefallen. Welche Karten hat Ben?",
                lage: { reihen: [{ text: "Gefallen", karten: GEFALLEN.slice(0, 10) }, { text: "", karten: GEFALLEN.slice(10) }], hand: ["hA", "kK"] },
                antworten: ["Pik-9, Karo-Ass", "Pik-Ass, Karo-9", "Herz-9, Karo-Ass"], richtig: 0, hinweis: "Welche Karten fehlen oben und in deiner Hand?",
                beweis: "rechnung", pruefe: { was: "sechsRest", hand: ["hA", "kK"], gefallen: GEFALLEN, karten: [["p9", "oA"], ["pA", "o9"], ["h9", "oA"]] } }
        ]
    },
    {
        id: "sechs-ende", titel: "Ohne Talon, Zudecken", schritte: [
            { art: "zeigen", text: "Zudecken: Niemand zieht mehr, der letzte Stich zählt nichts extra. Schaffst du keine 66, bekommt der andere 2 oder 3 Punkte." },
            { art: "zeigen", text: "Ist der Talon leer oder zugedeckt, gilt: in der Farbe höher, sonst die Farbe, sonst Trumpf, sonst beliebig.",
                lage: { trumpf: "h", stich: [{ name: "Ben", karte: "pK" }, { name: "Du", karte: "" }], hand: ["pA", "p9", "hB"] } },
            { art: "karte", text: "Der Talon ist leer, Herz ist Trumpf. Was darfst du legen?",
                lage: { trumpf: "h", stich: [{ name: "Ben", karte: "kZ" }, { name: "Du", karte: "" }], hand: ["kD", "k9", "hA", "pA"] },
                gut: ["kD", "k9"], hinweis: "Du hast Kreuz, aber keines schlägt die Zehn.",
                beweis: "rechnung", pruefe: { was: "sechsErlaubt", trumpf: "h", liegt: "kZ", hand: ["kD", "k9", "hA", "pA"] },
                danach: { stich: [{ name: "Ben", karte: "kZ" }, { name: "Du", karte: "k9" }], hand: ["kD", "hA", "pA"] } },
            { art: "karte", text: "Talon leer, Herz ist Trumpf, 43 : 54, du spielst aus. Nur eine Karte gewinnt.",
                lage: { trumpf: "h", reihen: [{ text: "Ben hat", karten: ["hD", "oK", "pD"] }],
                    stich: [{ name: "Du", karte: "" }, { name: "Ben", karte: "" }], hand: ["oB", "k9", "oA"] },
                gut: ["k9"], hinweis: "Ben hat kein Kreuz. Was muss er dann tun?",
                beweis: "offen", pruefe: { was: "sechsEnde", trumpf: "h", hand: ["oB", "k9", "oA"], gegner: ["hD", "oK", "pD"], stand: [43, 54], stiche: [3, 3] },
                danach: { reihen: [{ text: "Ben hat", karten: ["oK", "pD"] }], stich: [{ name: "Du", karte: "k9" }, { name: "Ben", karte: "hD" }], hand: ["oB", "oA"] } },
            { art: "waehlen", text: "Du hast zugedeckt, 45 : 30, und spielst aus. Reichen deine Karten sicher für 66?",
                lage: { trumpf: "h", reihen: [{ text: "Trumpfkarte", karten: ["hB"] }], hand: ["hA", "hZ", "k9"] },
                antworten: ["Sicher", "Nicht sicher"], richtig: 0, hinweis: "Ass und Zehn in Trumpf stechen alles.",
                beweis: "sicher", pruefe: { was: "sechsSicher", trumpf: "h", hand: ["hA", "hZ", "k9"], trumpfkarte: "hB", stand: [45, 30] } },
            { art: "waehlen", text: "Dieselben Karten, aber du hast nur 44. Reicht es jetzt sicher?",
                lage: { trumpf: "h", reihen: [{ text: "Trumpfkarte", karten: ["hB"] }], hand: ["hA", "hZ", "k9"] },
                antworten: ["Sicher", "Nicht sicher"], richtig: 1, hinweis: "44 + 11 + 10 sind 65. Muss Ben Augen dazugeben?",
                beweis: "sicher", pruefe: { was: "sechsSicher", trumpf: "h", hand: ["hA", "hZ", "k9"], trumpfkarte: "hB", stand: [44, 30] } },
            { art: "karte", text: "Zugedeckt, 58 : 39, du spielst aus. Welche Karte gewinnt bei jeder Verteilung?",
                lage: { trumpf: "h", reihen: [{ text: "Trumpfkarte", karten: ["hB"] }],
                    stich: [{ name: "Du", karte: "" }, { name: "Ben", karte: "" }], hand: ["kZ", "oK", "hA"] },
                gut: ["hA"], hinweis: "Welche Karte kann Ben nicht schlagen?",
                beweis: "sicher", pruefe: { was: "sechsSicher", trumpf: "h", hand: ["kZ", "oK", "hA"], trumpfkarte: "hB", stand: [58, 39] },
                danach: { stich: [{ name: "Du", karte: "hA" }, { name: "Ben", karte: "" }], hand: ["kZ", "oK"] } },
            { art: "ausspielen", text: "Spiel eine Partie gegen den Computer.", spiel: "sechs", stufe: "mittel" }
        ]
    }
];
