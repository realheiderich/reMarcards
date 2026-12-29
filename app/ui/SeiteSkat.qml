import QtQuick
import net.asivery.ApploadUtils
import "../logik/skat.js" as Skat
import "../logik/sprache.js" as Sprache

// Skat für 1 bis 3 Menschen. Maße: spiele/skat.md, Abschnitt 7.
Item {
    id: seite
    property var app
    property var daten
    readonly property var zustand: app.zustand
    property var sicht: zustand.sicht
    readonly property string phase: sicht ? sicht.phase : ""
    readonly property bool allein: feld.offen && sicht !== null && sicht.platz >= 0 && sicht.platz === sicht.allein
    readonly property bool amZug: feld.offen && sicht !== null && sicht.platz === sicht.amZug
    readonly property var namen: zustand.namen

    // Drücken und Handspiel werden erst mit der Ansage gebucht.
    property string vorab: ""               // "", "druecke" oder "hand"
    property var gedrueckt: []              // die zwei markierten Karten
    property var auswahl: []
    property string farbe: ""               // gewählte Spielart
    property string zusatz: ""
    property string fragt: ""               // Rückfrage: "passe", "nimm", "ansage", "gibauf"
    property int gebot: 0                   // Stelle in den angebotenen Reizwerten

    readonly property bool ansagt: allein && (phase === "ansage" || phase === "druecken" && vorab === "druecke" || phase === "skat" && vorab === "hand")
    readonly property bool ausDerHand: sicht !== null && (sicht.ausDerHand || vorab === "hand")
    readonly property var ansagen: ansagt ? Array.from(Skat.ansagen(sicht, ausDerHand)) : []
    readonly property bool nurOuvert: farbe === "n" && ansagen.indexOf("sage n") < 0
    readonly property string gewaehlt: farbe === "" ? "" : "sage " + farbe + (nurOuvert ? " ouvert" : zusatz ? " " + zusatz : "")
    readonly property string karte: phase === "spiel" && auswahl.length && sicht ? sicht.hand[auswahl[0]] || "" : ""
    readonly property var reizwerte: !sicht ? [] : sicht.erlaubt.filter(h => h.indexOf("reize ") === 0).map(h => h.split(" ")[1])

    onSichtChanged: {
        auswahl = [];
        gebot = 0;
        fragt = "";
        // Die Vorwahl gilt nur für dasselbe offene Blatt; Decken verwirft sie.
        if (!sicht || sicht.platz < 0 || phase !== "druecken" && phase !== "skat") verwirf();
    }

    function verwirf() {
        vorab = "";
        gedrueckt = [];
        farbe = "";
        zusatz = "";
    }

    function frage(was) {
        app.sperre();
        fragt = was;
    }

    function antworte(ja, handlung) {
        app.sperre();
        fragt = "";
        if (ja) zustand.handle(handlung);
    }

    function sageAn() {
        const sage = gewaehlt, davor = vorab === "druecke" ? ["druecke " + gedrueckt[0] + " " + gedrueckt[1]] : vorab === "hand" ? ["hand"] : [];
        app.sperre();
        fragt = "";
        zustand.handle(davor.concat([sage]));
    }

    // ‹ führt aus der Ansage zurück, sonst von der Seite
    function zurueck() {
        if (ansagt && vorab !== "") {
            app.sperre();
            fragt = "";
            farbe = "";
            zusatz = "";
            const zwei = gedrueckt;
            vorab = "";
            auswahl = sicht.hand.map((k, i) => i).filter(i => zwei.indexOf(sicht.hand[i]) >= 0);
        } else {
            feld.zurueck();
        }
    }

    function waehleZusatz(wort) {
        const stufen = ["", "schneider", "schwarz", "ouvert"], i = stufen.indexOf(wort);
        zusatz = stufen.indexOf(zusatz) >= i ? stufen[i - 1] : wort;
    }

    function titel() {
        if (!sicht) return "";
        if (phase === "einsicht" || phase === "reizen") return phase === "reizen" ? "Reizen" : "Skat";
        const wer = namen[sicht.allein] || "";
        return sicht.trumpf === "" ? wer : ({ k: "Kreuz", p: "Pik", h: "Herz", o: "Karo", g: "Grand", n: "Null" })[sicht.trumpf] + " · " + wer;
    }

    function unter() {
        if (!sicht || sicht.allein < 0 || phase === "einsicht" || phase === "reizen") return "";
        const zusaetze = { schneider: "Schneider angesagt", schwarz: "Schwarz angesagt", ouvert: "Ouvert" };
        return ["Reiz " + sicht.reiz].concat(sicht.ausDerHand ? "Hand" : [], sicht.zusatz ? zusaetze[sicht.zusatz] : []).join(" · ");
    }

    // Vorhand, Mittelhand, Hinterhand
    readonly property var reihum: sicht ? [1, 2, 3].map(i => (sicht.geber + i) % 3) : []

    DisplayMethodArea {
        anchors.fill: parent
        displayMethod: seite.auswahl.length ? DisplayMethodArea.Fast : DisplayMethodArea.Content
    }

    Kopf {
        breit: true
        titel: seite.titel()
        unter: seite.unter()
        onZurueck: seite.zurueck()
    }

    // ---------- Einsicht und Reizen ----------

    Item {
        visible: seite.phase === "einsicht" || seite.phase === "reizen"

        Knopf {
            objectName: "blatt"
            visible: seite.phase === "reizen" && seite.zustand.menschen.length > 1
            x: 566
            y: 235
            width: 224
            text: "Blatt"
            gewaehlt: feld.rufen !== ""
            onGetippt: {
                seite.fragt = "";
                if (feld.rufen !== "") feld.decke();
                else feld.frageNamen();
            }
        }

        Repeater {
            model: seite.reihum
            Item {
                id: spalte
                required property int modelData
                required property int index
                x: 48 + 294 * index
                y: 392
                Text {
                    width: 270
                    text: Sprache.t(seite.namen[spalte.modelData] || "")
                    color: "black"
                    font.pixelSize: 36
                    elide: Text.ElideRight
                    horizontalAlignment: Text.AlignHCenter
                }
                Text {
                    objectName: "gebot-" + spalte.modelData
                    y: 52
                    width: 270
                    readonly property int wert: seite.sicht.gebote[spalte.modelData]
                    text: Sprache.t([].concat(wert ? wert : [], seite.sicht.weg[spalte.modelData] ? "passt" : []).join(", "))
                    color: "black"
                    font.pixelSize: 48
                    horizontalAlignment: Text.AlignHCenter
                }
                Rectangle {
                    objectName: "dran-" + spalte.modelData
                    visible: seite.phase === "reizen" && seite.sicht.amZug === spalte.modelData
                    y: 116
                    width: 270
                    height: 8
                    color: "black"
                }
            }
        }

        Item {
            id: reizknoepfe
            // Sieht jemand außer der Reihe in sein Blatt, gälten Ja und Passe für einen anderen.
            visible: seite.phase === "reizen" && feld.rufen === "" && (seite.sicht.platz < 0 || seite.sicht.platz === seite.sicht.amZug)
            readonly property bool hoert: seite.sicht !== null && seite.sicht.erlaubt.indexOf("halte") >= 0
            readonly property bool sagt: seite.reizwerte.length > 0 && seite.sicht.teil < 3

            Knopf {
                objectName: "gebot-weniger"
                visible: reizknoepfe.sagt
                x: 48
                y: 560
                width: 112
                pfeil: -1
                blass: seite.gebot === 0
                onGetippt: seite.gebot--
            }
            Knopf {
                objectName: "bieten"
                visible: reizknoepfe.sagt
                x: 176
                y: 560
                width: 602
                text: seite.reizwerte[seite.gebot] || ""
                onGetippt: seite.zustand.handle("reize " + seite.reizwerte[seite.gebot])
            }
            Knopf {
                objectName: "gebot-mehr"
                visible: reizknoepfe.sagt
                x: 794
                y: 560
                width: 112
                pfeil: 1
                blass: seite.gebot >= seite.reizwerte.length - 1
                onGetippt: seite.gebot++
            }
            Knopf {
                objectName: "ja"
                visible: reizknoepfe.hoert
                x: 48
                y: 560
                text: reizknoepfe.hoert ? "Ja " + seite.sicht.reiz : ""
                onGetippt: seite.zustand.handle("halte")
            }
            Knopf {
                objectName: "spielen18"
                visible: seite.sicht !== null && seite.sicht.teil === 3 && seite.reizwerte.length > 0
                x: 48
                y: 560
                text: "Spielen 18"
                onGetippt: seite.zustand.handle("reize 18")
            }
            Knopf {
                objectName: "passe"
                visible: seite.fragt === "" && seite.sicht !== null && seite.sicht.erlaubt.indexOf("passe") >= 0
                x: 48
                y: 688
                width: 417
                text: "Passe"
                onGetippt: seite.frage("passe")
            }
            Knopf {
                objectName: "passe-nein"
                visible: seite.fragt === "passe"
                x: 48
                y: 688
                width: 417
                text: "Nein"
                onGetippt: seite.antworte(false)
            }
            Knopf {
                objectName: "passe-ja"
                visible: seite.fragt === "passe"
                x: 489
                y: 688
                width: 417
                text: "Passe"
                onGetippt: seite.antworte(true, "passe")
            }
        }
    }

    // ---------- Stiche ----------

    Stich {
        visible: seite.phase !== "einsicht" && seite.phase !== "reizen"
        zustand: seite.zustand
        karte: seite.karte
        siegerName: seite.sicht !== null && seite.sicht.offen.length === 0
        onGelegt: karte => seite.zustand.handle("spiele " + karte)
        unter: Text {
            readonly property int zahl: seite.sicht && parent ? seite.sicht.stiche[parent.platz] : 0
            visible: seite.phase === "spiel" || seite.phase === "ende"
            text: Sprache.t(zahl + (zahl === 1 ? " Stich" : " Stiche"))
            color: "black"
            font.pixelSize: 28
        }
    }

    // Ouvert: die restlichen Karten des Alleinspielers, für alle
    Repeater {
        model: seite.sicht ? seite.sicht.offen : []
        Image {
            required property string modelData
            required property int index
            objectName: "offen-" + index
            x: 300 + index * Math.min(84, Math.floor(506 / Math.max(1, seite.sicht.offen.length - 1)))
            y: 212
            source: "../karten/klein/" + Sprache.bild(modelData) + ".png"
        }
    }

    // ---------- Blatt ----------

    Blattfeld {
        id: feld
        app: seite.app
        blatt: Item {
            Knopf {
                objectName: "fertig"
                visible: seite.phase === "einsicht" && seite.sicht.erlaubt.indexOf("gesehen") >= 0
                y: 12
                text: "Fertig"
                onGetippt: seite.zustand.handle("gesehen")
            }
            Knopf {
                objectName: "zurueck-blatt"
                visible: seite.phase === "reizen" && !feld.allein
                y: 12
                text: "Zurück"
                onGetippt: feld.decke()
            }

            Item {
                visible: seite.allein && seite.phase === "skat" && seite.vorab === ""
                Knopf {
                    objectName: "nimm"
                    visible: seite.fragt === ""
                    y: 12
                    width: 417
                    text: "Skat aufnehmen"
                    onGetippt: seite.frage("nimm")
                }
                Knopf {
                    objectName: "hand"
                    visible: seite.fragt === ""
                    x: 441
                    y: 12
                    width: 417
                    text: "Hand"
                    onGetippt: {
                        seite.app.sperre();
                        seite.vorab = "hand";
                    }
                }
                Knopf {
                    objectName: "nimm-nein"
                    visible: seite.fragt === "nimm"
                    y: 12
                    width: 417
                    text: "Nein"
                    onGetippt: seite.antworte(false)
                }
                Knopf {
                    objectName: "nimm-ja"
                    visible: seite.fragt === "nimm"
                    x: 441
                    y: 12
                    width: 417
                    text: "Skat aufnehmen"
                    onGetippt: seite.antworte(true, "nimm")
                }
            }

            Knopf {
                objectName: "gedrueckt"
                visible: seite.allein && seite.phase === "druecken" && seite.vorab === ""
                y: 12
                text: "Fertig"
                blass: seite.auswahl.length !== 2
                onGetippt: {
                    seite.app.sperre();
                    seite.gedrueckt = seite.auswahl.map(i => seite.sicht.hand[i]);
                    seite.vorab = "druecke";
                }
            }

            Item {
                visible: seite.phase === "spiel" && seite.sicht.erlaubt.indexOf("gibauf") >= 0
                Knopf {
                    objectName: "aufgeben"
                    visible: seite.fragt === ""
                    x: 588
                    y: 12
                    width: 270
                    text: "Aufgeben"
                    onGetippt: seite.frage("gibauf")
                }
                Knopf {
                    objectName: "aufgeben-ja"
                    visible: seite.fragt === "gibauf"
                    y: 12
                    width: 417
                    text: "Aufgeben"
                    onGetippt: seite.antworte(true, "gibauf")
                }
                Knopf {
                    objectName: "aufgeben-nein"
                    visible: seite.fragt === "gibauf"
                    x: 441
                    y: 12
                    width: 417
                    text: "Nein"
                    onGetippt: seite.antworte(false)
                }
            }

            Handfeld {
                visible: !seite.ansagt
                y: 136
                karten: seite.ansagt ? [] : seite.sicht.hand
                waehlbar: seite.phase === "spiel" ? seite.zustand.spielbar : seite.allein && seite.phase === "druecken" ? null : []
                hoechstens: seite.phase === "druecken" ? 2 : 1
                auswahl: seite.auswahl
                onGewaehlt: stellen => {
                    seite.fragt = "";
                    seite.auswahl = stellen;
                }
            }

            // ---------- Ansage ----------

            Item {
                visible: seite.ansagt

                Repeater {
                    model: seite.ansagt ? Array.from(Skat.sortiere(seite.sicht.hand.filter(k => seite.gedrueckt.indexOf(k) < 0), seite.farbe)) : []
                    Image {
                        required property string modelData
                        required property int index
                        objectName: "ansage-karte-" + index
                        x: 84 * index
                        y: 12
                        source: "../karten/klein/" + Sprache.bild(modelData) + ".png"
                    }
                }

                Repeater {
                    model: ["o", "h", "p", "k", "g", "n"]
                    Knopf {
                        required property string modelData
                        required property int index
                        objectName: "art-" + modelData
                        visible: seite.ansagen.indexOf("sage " + modelData) >= 0 || seite.ansagen.indexOf("sage " + modelData + " ouvert") >= 0
                        x: 145 * index
                        y: 182
                        width: 133
                        zeichen: "ohpk".indexOf(modelData) >= 0 ? modelData : ""
                        text: modelData === "g" ? "Grand" : modelData === "n" ? "Null" : ""
                        gewaehlt: seite.farbe === modelData
                        onGetippt: {
                            seite.fragt = "";
                            seite.farbe = modelData;
                            seite.zusatz = "";
                        }
                    }
                }

                Repeater {
                    model: ["schneider", "schwarz", "ouvert"]
                    Knopf {
                        required property string modelData
                        required property int index
                        objectName: "zusatz-" + modelData
                        visible: seite.farbe !== "" && seite.ansagen.indexOf("sage " + seite.farbe + " " + modelData) >= 0
                        x: 294 * index
                        y: 306
                        width: 270
                        text: modelData === "schneider" ? "Schneider" : modelData === "schwarz" ? "Schwarz" : "Ouvert"
                        gewaehlt: seite.farbe === "n" ? seite.nurOuvert || seite.zusatz === "ouvert"
                            : ["schneider", "schwarz", "ouvert"].indexOf(seite.zusatz) >= index
                        onGetippt: {
                            seite.fragt = "";
                            if (seite.farbe !== "n") seite.waehleZusatz(modelData);
                            else if (!seite.nurOuvert) seite.zusatz = seite.zusatz === "" ? "ouvert" : "";
                        }
                    }
                }

                Text {
                    objectName: "hinweis"
                    y: 424
                    width: 858
                    text: Sprache.t(seite.ansagt && seite.farbe !== "" ? Skat.braucht(seite.sicht, seite.farbe) : "")
                    color: "black"
                    font.pixelSize: 28
                }

                Knopf {
                    objectName: "ansagen"
                    visible: seite.fragt !== "ansage"
                    x: 441
                    y: 472
                    width: 417
                    text: "Ansagen"
                    blass: seite.gewaehlt === ""
                    onGetippt: seite.frage("ansage")
                }
                Knopf {
                    objectName: "ansagen-nein"
                    visible: seite.fragt === "ansage"
                    x: 441
                    y: 472
                    width: 417
                    text: "Nein"
                    onGetippt: seite.antworte(false)
                }
                Knopf {
                    objectName: "ansagen-ja"
                    visible: seite.fragt === "ansage"
                    y: 472
                    width: 417
                    text: "Ansagen"
                    onGetippt: seite.sageAn()
                }
            }
        }
    }
}
