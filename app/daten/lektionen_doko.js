.pragma library

// Lektionen Doppelkopf, spiele/doko.md Abschnitt 9. Normalspiel mit Neunen, ohne die Hausregel zur Herz-Zehn.
var TRUEMPFE = ["hZ", "kD", "pD", "hD", "oD", "kB", "pB", "hB", "oB", "oA", "oZ", "oK", "o9"];
var NAMEN = ["Anna", "Ben", "Carl", "Dora"];

function stich(karten, namen) {
    return karten.map((k, i) => ({ name: (namen || NAMEN)[i], karte: k }));
}

var LEKTIONEN = [
    {
        id: "doko-karten", titel: "Alles doppelt, 26 Trümpfe", schritte: [
            { art: "zeigen", text: "Jede Karte gibt es zweimal, zusammen 240 Augen: Ass 11, Zehn 10, König 4, Dame 3, Bube 2, Neun 0.",
                lage: { hand: ["kA", "kZ", "kK", "kD", "kB", "k9"] }, pruefe: { was: "dokoGesamt", augen: 240 } },
            { art: "zeigen", text: "Trumpf sind Herz-Zehn, alle Damen, alle Buben und das übrige Karo: 26 von 48 Karten.",
                lage: { reihen: [{ text: "Trumpf, von hoch nach niedrig", karten: TRUEMPFE }] },
                pruefe: { was: "dokoTruempfe", reihe: TRUEMPFE, zahl: 26 } },
            { art: "karte", text: "Anna spielt das Herz-Ass. Bediene.",
                lage: { stich: stich(["hA", ""], ["Anna", "Du"]), hand: ["hZ", "hK", "pA"] },
                gut: ["hK"], hinweis: "Die Herz-Zehn ist Trumpf, sie bedient kein Herz.",
                beweis: "rechnung", pruefe: { was: "dokoErlaubt", liegt: "hA", hand: ["hZ", "hK", "pA"] } },
            { art: "karte", text: "Anna spielt die Karo-Neun. Welche Karte darfst du legen?",
                lage: { stich: stich(["o9", ""], ["Anna", "Du"]), hand: ["hZ", "kB", "kA"] },
                gut: ["hZ", "kB"], hinweis: "Die Karo-Neun ist Trumpf. Trumpf musst du mit Trumpf bedienen.",
                beweis: "rechnung", pruefe: { was: "dokoErlaubt", liegt: "o9", hand: ["hZ", "kB", "kA"] } },
            { art: "waehlen", text: "Zweimal Kreuz-Ass: Wem gehört der Stich?",
                lage: { stich: stich(["kZ", "kA", "k9", "kA"]) },
                antworten: NAMEN, richtig: 1, hinweis: "Von zwei gleichen Karten ist die zuerst gelegte höher.",
                beweis: "rechnung", pruefe: { was: "dokoStich", karten: ["kZ", "kA", "k9", "kA"], antwort: NAMEN } },
            { art: "waehlen", text: "Zweimal Herz-Zehn: Wem gehört der Stich?",
                lage: { stich: stich(["hZ", "kD", "oA", "hZ"]) },
                antworten: NAMEN, richtig: 0, hinweis: "Auch hier gilt: Die erste ist höher.",
                beweis: "rechnung", pruefe: { was: "dokoStich", karten: ["hZ", "kD", "oA", "hZ"], antwort: NAMEN } }
        ]
    },
    {
        id: "doko-parteien", titel: "Re oder Kontra", schritte: [
            { art: "zeigen", text: "Wer eine Kreuz-Dame hat, spielt Re, die beiden anderen Kontra. Zu Beginn weiß keiner, wer zu ihm gehört.",
                lage: { hand: ["kD", "hD", "oB", "pA", "kZ", "h9"] } },
            { art: "waehlen", text: "Du hast keine Kreuz-Dame, Anna spielt eine. Was steht fest?",
                lage: { stich: stich(["kD", ""], ["Anna", "Du"]) },
                antworten: ["Anna ist Re", "Anna und Ben", "Anna ist allein"], richtig: 0,
                hinweis: "Die zweite Kreuz-Dame kann überall sein, auch noch einmal bei Anna.",
                beweis: "rechnung", pruefe: { was: "dokoPartei", gezeigt: "Anna", moeglich: ["Anna", "Ben", "Carl"],
                    aussagen: [["Anna"], ["Anna", "Ben"], "allein"] } },
            { art: "zeigen", text: "Mit beiden Kreuz-Damen: Hochzeit. Dein Partner wird, wer als Erster außer dir einen Stich macht.",
                lage: { hand: ["kD", "kD", "hZ", "oA", "pA", "h9"] } },
            { art: "waehlen", text: "Hochzeit: Du machst den ersten Stich, Ben den zweiten. Wer spielt mit dir?",
                antworten: ["Ben", "Niemand"], richtig: 0, hinweis: "Es zählt der erste Stich, den nicht du machst.",
                beweis: "rechnung", pruefe: { was: "dokoKlaer", gewinner: ["Du", "Ben"], antwort: { Ben: "Ben", allein: "Niemand" } } },
            { art: "waehlen", text: "Hochzeit: Du machst die ersten drei Stiche selbst. Und jetzt?",
                antworten: ["Du bist allein", "Stich 4 zählt"], richtig: 0, hinweis: "Gesucht wird nur drei Stiche lang.",
                beweis: "rechnung", pruefe: { was: "dokoKlaer", gewinner: ["Du", "Du", "Du"], antwort: { allein: "Du bist allein" } } },
            { art: "zeigen", text: "Zuerst meldet jeder „gesund“ oder Vorbehalt: Hochzeit oder Solo, einer gegen drei. Gesund mit beiden Kreuz-Damen heißt: still allein." }
        ]
    },
    {
        id: "doko-ansagen", titel: "Ansagen", schritte: [
            { art: "zeigen", text: "Wer an den Sieg glaubt, sagt Re oder Kontra: 2 Punkte mehr für die Sieger. Zurück geht nicht." },
            { art: "zeigen", text: "Danach „keine 90“: Die anderen bleiben darunter, sonst gewinnst du nicht. Weiter mit keine 60, keine 30, schwarz (kein Stich für sie)." },
            { art: "waehlen", text: "Wie viele Karten brauchst du mindestens, um Re zu sagen?",
                antworten: ["9", "11", "12"], richtig: 1, hinweis: "Du darfst schon eine Karte gelegt haben.",
                beweis: "rechnung", pruefe: { was: "dokoFrist", stand: 1 } },
            { art: "waehlen", text: "Deine Partei hat Re gesagt. Du hast 9 Karten. Darfst du noch „keine 90“ sagen?",
                antworten: ["Ja", "Nein"], richtig: 1, hinweis: "Jede Stufe verlangt eine Karte weniger als die davor: 11, 10, 9 …",
                beweis: "rechnung", pruefe: { was: "dokoDarf", stand: 2, karten: 9 } },
            { art: "waehlen", text: "Die anderen haben Re gesagt. Du hast 10 Karten. Darfst du noch Kontra sagen?",
                antworten: ["Ja", "Nein"], richtig: 0, hinweis: "Zum Erwidern reicht eine Karte weniger.",
                beweis: "rechnung", pruefe: { was: "dokoErwidern", gegen: 1, karten: 10 } },
            { art: "waehlen", text: "Re sagt an und holt nur 110 Augen. Was bekommt jeder Kontra-Spieler?",
                antworten: ["+2", "+3", "+4"], richtig: 2, hinweis: "Gewonnen 1, die Ansage 2 und noch 1, weil Kontra gegen die Kreuz-Damen gewinnt.",
                beweis: "rechnung", pruefe: { was: "dokoWert", augen: [110, 130], ansage: [1, 0], frage: "kontra" } },
            // Gemessen: 703 Normalspiele aus vier Computern der Stufe mittel (592 mit nur Re, 111 ohne Ansage)
            { art: "schaetzen", text: "Computer gegen Computer: Wie oft gewinnt Re, wenn nur Re angesagt hat, und wie oft ohne jede Ansage?",
                wahl: [{ text: "Mit Re", von100: 85 }, { text: "Ohne Ansage", von100: 33 }] }
        ]
    },
    {
        id: "doko-wertung", titel: "Was ein Spiel zählt", schritte: [
            { art: "zeigen", text: "Re braucht 121 Augen, Kontra reichen 120. Gewonnen zählt 1. Verlierer unter 90, unter 60, unter 30, ohne Stich: je 1 dazu." },
            { art: "waehlen", text: "Nichts angesagt, Re 121 : 119. Was bekommt jeder Re-Spieler?",
                antworten: ["+1", "+2", "−1"], richtig: 0, hinweis: "121 reichen Re, mehr ist nicht erreicht.",
                beweis: "rechnung", pruefe: { was: "dokoWert", augen: [121, 119], ansage: [0, 0] } },
            { art: "waehlen", text: "Nichts angesagt, 120 : 120. Wer gewinnt, mit wie viel?",
                antworten: ["Re +1", "Kontra +2", "Kontra +1"], richtig: 1, hinweis: "Wer gegen die Kreuz-Damen gewinnt, bekommt 1 dazu.",
                beweis: "rechnung", pruefe: { was: "dokoWert", augen: [120, 120], ansage: [0, 0], frage: "sieger" } },
            { art: "zeigen", text: "Je 1 Punkt: Fuchs (Karo-Ass der Gegner gefangen), Doppelkopf (Stich ab 40), Karlchen (Kreuz-Bube macht den letzten).",
                lage: { reihen: [{ text: "Doppelkopf: 42 Augen", karten: ["pA", "pA", "pZ", "pZ"] }] },
                pruefe: { was: "dokoAugen", karten: ["pA", "pA", "pZ", "pZ"], augen: 42 } },
            { art: "waehlen", text: "Ist dieser Stich ein Doppelkopf?",
                lage: { stich: stich(["pA", "pA", "pZ", "pK"]) },
                antworten: ["Ja", "Nein"], richtig: 1, hinweis: "Zähl die Augen: Es müssen 40 sein.",
                beweis: "rechnung", pruefe: { was: "dokoAugen", karten: ["pA", "pA", "pZ", "pK"], antwort: ["Ja", "Nein"] } },
            { art: "waehlen", text: "Re 130 : 110. Kontra fängt zwei Füchse und macht Karlchen. Was bekommt jeder Re-Spieler?",
                antworten: ["+1", "0", "−2"], richtig: 2, hinweis: "Sonderpunkte beider Parteien werden verrechnet.",
                beweis: "rechnung", pruefe: { was: "dokoWert", augen: [130, 110], ansage: [0, 0], sonder: { re: 0, kontra: 3 } } },
            { art: "ausspielen", text: "Ein Spiel gegen drei Computer.", spiel: "doko", stufe: "mittel" }
        ]
    }
];
