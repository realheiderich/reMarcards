import QtQuick
import net.asivery.ApploadUtils
import "../logik/doko.js" as Doko
import "../logik/sprache.js" as Sprache

// Doppelkopf für 1 bis 4 Menschen. Maße: spiele/doko.md, Abschnitt 7.
Item {
    id: seite
    property var app
    property var daten
    readonly property var zustand: app.zustand
    property var sicht: zustand.sicht
    readonly property string phase: sicht ? sicht.phase : ""
    readonly property bool amZug: feld.offen && sicht !== null && sicht.platz === sicht.amZug
    property var auswahl: []
    readonly property string karte: auswahl.length && sicht ? sicht.hand[auswahl[0]] || "" : ""
    property bool vorbehalt: false          // "Vorbehalt" ist gewählt
    property string wahl: ""                // "gesund", "hochzeit", "solo x" oder ""
    property int frage: 0                   // Stand, zu dem die Rückfrage offen ist

    readonly property var soli: ({ k: "Kreuz-Solo", p: "Pik-Solo", h: "Herz-Solo", o: "Karo-Solo", d: "Damensolo", b: "Bubensolo", a: "Fleischlos" })
    readonly property var worte: ["", "", "90", "60", "30", "schwarz"]

    onSichtChanged: {
        auswahl = [];
        vorbehalt = false;
        wahl = "";
        frage = 0;
    }

    function titel() {
        if (!sicht) return "";
        if (phase === "vorbehalt") return "Vorbehalt";
        if (sicht.allein >= 0) return soli[sicht.trumpf] + " · " + zustand.namen[sicht.allein];
        if (sicht.hochzeit < 0) return "Normalspiel";
        const allein = sicht.klaer > 0 && sicht.partei.filter(x => x === "re").length === 1;
        return "Hochzeit · " + zustand.namen[sicht.hochzeit] + (allein ? " allein" : "");
    }

    // Die Sicht nennt auch die eigene Partei. Am Namen steht nur, was am Tisch alle wissen.
    function zeichen(p) {
        if (sicht.allein >= 0 || (sicht.hochzeit >= 0 && (p === sicht.hochzeit || sicht.klaer > 0))) return sicht.partei[p];
        if (sicht.hochzeit >= 0 || phase === "vorbehalt") return "";
        return hatAngesagt(p) || sicht.gelegt[p].indexOf("kD") >= 0 ? sicht.partei[p] : "";
    }

    function hatAngesagt(p) {
        return sicht.ansagen.some(a => a[0] === p);
    }

    function absage(p) {
        const stand = Math.max.apply(null, sicht.ansagen.map(a => a[0] === p ? a[2] : 0).concat(0));
        return stand < 2 ? "" : stand === 5 ? "schwarz" : "keine " + worte[stand];
    }

    // Stand -> Handlung der erlaubten Ansagen
    function ansagen() {
        const l = {};
        if (sicht) sicht.erlaubt.forEach(h => {
            if (h.indexOf("sage ") !== 0) return;
            const w = h.slice(5);
            l[Math.max(1, worte.indexOf(w))] = h;
        });
        return l;
    }

    function ansageText(stand) {
        const partei = sicht.partei[sicht.platz] === "kontra" ? "Kontra" : "Re";
        return stand === 1 ? partei : stand === 5 ? "schwarz" : "keine " + worte[stand];
    }

    // Bei nur einem Menschen warten die Computer, solange die Rückfrage offen ist.
    function frageAnsage(stand) {
        app.sperre();
        if (feld.allein) zustand.ruhe(true);
        frage = stand;      // zuletzt: ruhe() leert die Rückfrage
    }

    function nein() {
        app.sperre();
        frage = 0;
        if (feld.allein) zustand.ruhe(false);
    }

    function sage(stand) {
        app.sperre();
        const h = ansagen()[stand];
        frage = 0;
        if (h) zustand.handle(h);
    }

    DisplayMethodArea {
        anchors.fill: parent
        displayMethod: seite.auswahl.length || seite.wahl !== "" ? DisplayMethodArea.Fast : DisplayMethodArea.Content
    }

    Kopf {
        breit: true
        titel: seite.titel()
        onZurueck: feld.zurueck()
    }

    // ---------- Tisch ----------

    Stich {
        zustand: seite.zustand
        // Während der Vorbehalte liegt noch nichts: Leere Plätze halten die Reihenfolge fest.
        sicht: !seite.sicht || seite.phase !== "vorbehalt" ? seite.sicht
            : Object.assign({}, seite.sicht, { stich: Array((seite.sicht.amZug - seite.sicht.ausspiel + 4) % 4).fill("") })
        karte: seite.karte
        onGelegt: karte => seite.zustand.handle("spiele " + karte)
        unter: Item {
            id: angaben
            readonly property int platz: parent ? parent.platz : 0
            readonly property var sicht: seite.sicht
            readonly property string partei: sicht ? seite.zeichen(platz) : ""
            readonly property bool angesagt: sicht !== null && seite.hatAngesagt(platz)
            // Ein Vorbehalt, der nicht zum Zug kam, bleibt stehen.
            readonly property bool unterlegen: sicht !== null && seite.phase !== "vorbehalt" && sicht.ruf[platz] === "vorbehalt"
                && platz !== sicht.allein && platz !== sicht.hochzeit
            readonly property int stiche: sicht ? sicht.stiche[platz] : 0
            width: 216
            height: 108

            component Zeile: Text {
                width: 216
                color: "black"
                font.pixelSize: 28
                minimumPixelSize: 20
                fontSizeMode: Text.HorizontalFit
                elide: Text.ElideRight
                horizontalAlignment: Text.AlignHCenter
            }

            Rectangle {
                objectName: "partei-" + angaben.platz
                visible: angaben.partei !== ""
                x: (216 - width) / 2
                width: wer.width + 24
                height: 36
                color: angaben.angesagt ? "black" : "white"
                border.width: 2
                border.color: "black"
                Text {
                    id: wer
                    objectName: "partei-text-" + angaben.platz
                    anchors.centerIn: parent
                    text: angaben.partei === "re" ? "Re" : "Kontra"
                    color: angaben.angesagt ? "white" : "black"
                    font.pixelSize: 28
                }
            }
            Zeile {
                objectName: "absage-" + angaben.platz
                y: 36
                text: Sprache.t(angaben.sicht ? seite.absage(angaben.platz) : "")
            }
            Zeile {
                objectName: "unten-" + angaben.platz
                y: 72
                font.pixelSize: angaben.unterlegen && angaben.stiche >= 10 ? 26 : 28
                text: !angaben.sicht ? "" : Sprache.t(seite.phase === "vorbehalt" ? (angaben.sicht.ruf[angaben.platz] === "vorbehalt" ? "Vorbehalt" : angaben.sicht.ruf[angaben.platz])
                    : angaben.unterlegen ? "Vorbehalt · " + angaben.stiche + " St."
                    : angaben.stiche === 1 ? "1 Stich" : angaben.stiche + " Stiche")
            }
        }
    }

    // Vor dem Klärungsstich und während der Vorbehalte ist "zwischenruf" falsch.
    Knopf {
        objectName: "ansage"
        visible: seite.sicht !== null && !feld.allein && !feld.gerufen && feld.rufen === "" && seite.sicht.zwischenruf
        x: 566
        y: 235
        width: 224
        text: "Ansage"
        onGetippt: {
            seite.app.sperre();
            feld.frageNamen();
        }
    }
    Knopf {
        objectName: "ansage-zurueck"
        visible: feld.rufen !== ""
        x: 566
        y: 235
        width: 224
        text: "Zurück"
        onGetippt: {
            seite.app.sperre();
            feld.decke();
        }
    }

    // ---------- Blatt ----------

    Blattfeld {
        id: feld
        app: seite.app
        blatt: Item {
            // Vorbehalt
            Repeater {
                model: ["Gesund", "Vorbehalt"]
                Knopf {
                    required property string modelData
                    required property int index
                    objectName: index ? "vorbehalt" : "gesund"
                    visible: seite.phase === "vorbehalt" && seite.amZug
                    x: 435 * index
                    y: 12
                    width: 423
                    text: index === 0 && seite.sicht.hand.filter(k => k === "kD").length === 2 ? "Gesund · allein" : modelData
                    gewaehlt: index ? seite.vorbehalt : seite.wahl === "gesund"
                    onGetippt: {
                        seite.vorbehalt = index === 1;
                        seite.wahl = index ? "" : "gesund";
                    }
                }
            }
            Repeater {
                model: seite.vorbehalt ? Doko.sortiere(seite.sicht.hand, seite.wahl.indexOf("solo ") === 0 ? seite.wahl.slice(5) : "normal") : []
                Image {
                    required property string modelData
                    required property int index
                    objectName: "art-karte-" + index
                    x: 68 * index
                    y: 136
                    source: "../karten/klein/" + Sprache.bild(modelData) + ".png"
                }
            }
            Repeater {
                model: ["k", "p", "h", "o", "d", "b", "a", ""]
                Knopf {
                    required property string modelData
                    required property int index
                    readonly property string handlung: modelData === "" ? "hochzeit" : "solo " + modelData
                    objectName: "art-" + (modelData || "hochzeit")
                    visible: seite.vorbehalt && seite.amZug && seite.sicht.erlaubt.indexOf(handlung) >= 0
                    x: [0, 218, 435, 653][index % 4]
                    y: index < 4 ? 310 : 426
                    width: 205
                    zeichen: index < 4 ? modelData : ""
                    text: index < 4 ? "" : ["Damen", "Buben", "Fleischlos", "Hochzeit"][index - 4]
                    gewaehlt: seite.wahl === handlung
                    onGetippt: seite.wahl = handlung
                }
            }

            // Ansagen
            Repeater {
                model: 5
                Knopf {
                    required property int index
                    readonly property int stand: index + 1
                    objectName: "sage-" + stand
                    visible: seite.phase === "spiel" && seite.frage === 0 && seite.ansagen()[stand] !== undefined
                    x: 174 * index
                    y: 12
                    width: 162
                    text: visible ? seite.ansageText(stand) : ""
                    onGetippt: seite.frageAnsage(stand)
                }
            }
            // "Nein" liegt dort, wo eben getippt wurde.
            Knopf {
                objectName: "sage-nein"
                visible: seite.frage > 0
                x: seite.frage <= 3 ? 0 : 348
                y: 12
                width: 510
                text: "Nein"
                onGetippt: seite.nein()
            }
            Knopf {
                objectName: "sage-ja"
                visible: seite.frage > 0
                x: seite.frage <= 3 ? 522 : 0
                y: 12
                width: 336
                text: !visible ? "" : seite.frage === 1 ? seite.ansageText(1) : seite.ansageText(1) + ", " + seite.ansageText(seite.frage)
                onGetippt: seite.sage(seite.frage)
            }

            Handfeld {
                y: 136
                visible: !seite.vorbehalt
                karten: seite.sicht.hand
                waehlbar: seite.zustand.spielbar
                auswahl: seite.auswahl
                onGewaehlt: stellen => seite.auswahl = stellen
            }
        }
    }

    // Sieht immer gleich aus: Ein blasser Knopf zeigte dem Tisch, wann sich jemand umentscheidet.
    Knopf {
        objectName: "fertig"
        visible: seite.phase === "vorbehalt" && seite.amZug
        x: 277
        y: 869
        width: 400
        text: "Fertig"
        onGetippt: if (seite.wahl !== "") seite.zustand.handle(seite.wahl)
    }
    Knopf {
        objectName: "blatt-zu"
        visible: feld.gerufen && feld.offen
        x: 277
        y: 869
        width: 400
        text: "Zurück"
        onGetippt: {
            seite.app.sperre();
            feld.decke();
        }
    }
}
