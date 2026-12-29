import QtQuick
import net.asivery.ApploadUtils
import "../logik/sprache.js" as Sprache

// Mau-Mau für 1 bis 4 Menschen. Maße: spiele/maumau.md, Abschnitt 7.
Item {
    id: seite
    property var app
    property var daten
    readonly property var zustand: app.zustand
    property var sicht: zustand.sicht
    readonly property int n: sicht ? sicht.zahl.length : 0
    readonly property string phase: sicht ? sicht.phase : ""
    readonly property bool amZug: feld.offen && sicht !== null && sicht.platz === sicht.amZug
    property var auswahl: []
    property string farbe: ""               // Wunsch zum gewählten Buben
    readonly property string karte: auswahl.length && sicht ? sicht.hand[auswahl[0]] || "" : ""
    readonly property bool wuenscht: karte !== "" && karte[1] === "B" && sicht.hand.length > 1

    onSichtChanged: waehle([])

    function waehle(stellen) {
        auswahl = stellen;
        farbe = "";
    }

    function lege() {
        if (karte !== "" && (!wuenscht || farbe !== "")) zustand.handle("spiele " + karte + (wuenscht ? " " + farbe : ""));
    }

    // Musste p nur deshalb ziehen, weil "vor" eine Sieben war, die nicht weitergegeben wird?
    function vor7(vor, p) {
        return !sicht.siebenWeiter && vor !== undefined && vor.karte[1] === "7" && vor.kriegt < 0 && vor.platz !== p;
    }

    // Seit dem eigenen Zug: je Zug {platz, karte, kam, wunsch, aus, kriegt, zwei}, höchstens sechs
    function eintraege() {
        const l = [];
        let offen = null;       // wer gezogen hat, legt vielleicht noch
        sicht.verlauf.slice(sicht.neuAb).forEach(t => {
            const w = t.split(" "), p = Number(w[0]), vor = l[l.length - 1];
            if (p === sicht.amZug && p === sicht.platz && w[1] === "ziehe" && !vor7(vor, p)) return;     // sein laufender Zug
            if (w[1] === "ziehe" && vor7(vor, p)) {
                vor.kriegt = p;
                vor.zwei = Number(w[2]);
            } else if (w[1] === "ziehe") {
                l.push(offen = { platz: p, karte: "", kam: Number(w[2]), wunsch: "", aus: -1, kriegt: -1, zwei: 0 });
            } else if (w[1] === "spiele") {
                if (!offen || offen.platz !== p) l.push(offen = { platz: p, karte: "", kam: 0, wunsch: "", aus: -1, kriegt: -1, zwei: 0 });
                offen.karte = w[2];
                offen.wunsch = w[3] || "";
                offen = null;
            } else if (w[1] === "aus" && vor) {
                vor.aus = p;
            } else if (w[1] === "weiter") {
                offen = null;
            }
        });
        return l.slice(-6);
    }

    DisplayMethodArea {
        anchors.fill: parent
        displayMethod: seite.auswahl.length ? DisplayMethodArea.Fast : DisplayMethodArea.Content
    }

    // ---------- Spieler ----------

    Pfeil { x: 48; y: 76; onGetippt: feld.zurueck() }

    Repeater {
        model: seite.n
        Item {
            id: spieler
            required property int index
            readonly property int zahl: seite.sicht.zahl[index]
            x: 184 + index * width
            width: 722 / seite.n
            Text {
                y: 80
                width: parent.width
                text: Sprache.t(seite.zustand.namen[spieler.index] || "")
                color: "black"
                font.pixelSize: 28
                elide: Text.ElideRight
                horizontalAlignment: Text.AlignHCenter
            }
            Rectangle {
                visible: spieler.zahl === 1
                x: (parent.width - width) / 2
                y: 124
                width: mau.width + 24
                height: 58
                color: "black"
                Text { id: mau; anchors.centerIn: parent; text: "Mau"; color: "white"; font.pixelSize: 44; font.bold: true }
            }
            Text {
                objectName: "zahl-" + spieler.index
                visible: spieler.zahl !== 1
                y: 118
                width: parent.width
                text: spieler.zahl
                color: "black"
                font.pixelSize: 56
                font.bold: true
                horizontalAlignment: Text.AlignHCenter
            }
            Rectangle {
                objectName: "dran-" + spieler.index
                visible: seite.sicht.amZug === spieler.index
                x: 8
                y: 192
                width: parent.width - 16
                height: 8
                color: "black"
            }
        }
    }

    // ---------- Seit deinem Zug ----------

    Repeater {
        model: seite.sicht ? seite.eintraege() : []
        Item {
            id: eintrag
            required property var modelData
            required property int index
            objectName: "eintrag-" + index
            x: 69 + 143 * index
            y: 224
            component Name: Text {
                property int platz: -1
                visible: platz >= 0
                x: -20
                width: 140
                text: Sprache.t(seite.zustand.namen[platz] || "")
                color: "black"
                font.pixelSize: 24
                elide: Text.ElideRight
                horizontalAlignment: Text.AlignHCenter
            }

            Image { source: "../karten/klein/" + Sprache.bild(eintrag.modelData.karte || "x") + ".png" }
            Rectangle {
                readonly property bool nurGezogen: eintrag.modelData.karte === ""
                visible: nurGezogen || eintrag.modelData.kam > 0
                x: nurGezogen ? (100 - width) / 2 : 100 - width
                y: nurGezogen ? 45 : 0
                width: kam.width + 16
                height: nurGezogen ? 60 : 46
                color: "white"
                border.width: 3
                border.color: "black"
                Text {
                    id: kam
                    anchors.centerIn: parent
                    text: "+" + eintrag.modelData.kam
                    color: "black"
                    font.pixelSize: parent.nurGezogen ? 44 : 32
                    font.bold: true
                }
            }
            Name { y: 156; platz: eintrag.modelData.platz }
            Image {
                visible: eintrag.modelData.wunsch !== ""
                x: 33
                y: 190
                source: visible ? "../karten/zeichen/" + eintrag.modelData.wunsch + "34.png" : ""
            }
            Name { id: aus; y: 190; platz: eintrag.modelData.aus }
            Rectangle { visible: aus.visible; x: 50 - width / 2; y: 202; width: Math.min(140, aus.implicitWidth) + 8; height: 3; color: "black" }
            Name { id: kriegt; y: 190; platz: eintrag.modelData.kriegt }
            Text {
                visible: kriegt.visible
                x: 50 - width / 2
                y: 216
                text: "+" + eintrag.modelData.zwei
                color: "black"
                font.pixelSize: 24
                font.bold: true
            }
        }
    }

    // ---------- Tisch ----------

    Rectangle {
        objectName: "strafe"
        visible: seite.sicht !== null && seite.sicht.strafe > 0
        x: 150 - width / 2
        y: 575
        width: strafe.width + 32
        height: 110
        color: "black"
        Text {
            id: strafe
            anchors.centerIn: parent
            text: seite.sicht ? "+" + seite.sicht.strafe : ""
            color: "white"
            font.pixelSize: 96
            font.bold: true
        }
    }

    Item {
        x: 265
        y: 480
        width: 200
        height: 300
        Image {
            visible: seite.sicht !== null && seite.sicht.stapel > 0
            source: "../karten/x.png"
        }
        Rectangle {
            visible: seite.sicht !== null && seite.sicht.stapel === 0
            anchors.fill: parent
            radius: 10
            border.width: 3
            border.color: "black"
        }
        // Halten wie im Streifen: Ziehen ist endgültig.
        Streifen {
            objectName: "ziehen"
            visible: seite.amZug && seite.phase === "zug"
            x: 0
            y: 0
            width: 200
            height: 300
            aufKarte: true
            text: "halten"
            dauer: 600 * seite.zustand.tempo
            onGehalten: seite.zustand.handle("ziehe")
        }
    }
    Text {
        objectName: "stapelzahl"
        x: 265
        y: 792
        width: 200
        text: seite.sicht ? seite.sicht.stapel : ""
        color: "black"
        font.pixelSize: 32
        font.bold: true
        horizontalAlignment: Text.AlignHCenter
    }

    Rectangle {
        objectName: "ablage"
        x: 489 - 13
        y: 480 - 13
        width: 226
        height: 326
        radius: 16
        color: "white"
        border.width: seite.amZug && seite.phase !== "bezahlt" ? 8 : 0
        border.color: "black"
        Image {
            x: 13
            y: 13
            source: seite.sicht ? "../karten/" + Sprache.bild(seite.sicht.gelegt[seite.sicht.gelegt.length - 1]) + ".png" : ""
        }
        MouseArea { anchors.fill: parent; onClicked: seite.lege() }
    }

    Image {
        objectName: "wunsch"
        visible: seite.sicht !== null && seite.sicht.wunsch !== ""
        x: 752
        y: 574
        source: visible ? "../karten/zeichen/" + seite.sicht.wunsch + "112.png" : ""
    }

    // Sieht mit und ohne gewählte Karte gleich aus: Ein blasser Knopf verriete, dass die gezogene passt.
    Knopf {
        objectName: "fertig"
        visible: seite.amZug && (seite.phase === "gezogen" || seite.phase === "bezahlt")
        x: 277
        y: 869
        width: 400
        text: "Fertig"
        onGetippt: if (!seite.auswahl.length) seite.zustand.handle("weiter")
    }

    // ---------- Blatt ----------

    Blattfeld {
        id: feld
        app: seite.app
        blatt: Item {
            Repeater {
                model: ["k", "p", "h", "o"]
                Knopf {
                    required property string modelData
                    required property int index
                    objectName: "farbe-" + modelData
                    visible: seite.wuenscht
                    x: 220 * index
                    y: 12
                    width: 198
                    zeichen: modelData
                    gewaehlt: seite.farbe === modelData
                    onGetippt: seite.farbe = modelData
                }
            }
            Handfeld {
                y: 136
                karten: seite.sicht.hand
                neu: seite.sicht.neu
                waehlbar: seite.zustand.spielbar
                auswahl: seite.auswahl
                onGewaehlt: stellen => seite.waehle(stellen)
            }
        }
    }
}
