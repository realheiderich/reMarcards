import QtQuick
import "../logik/sprache.js" as Sprache

// Tisch einer Lektion zwischen y 196 und 1148.
// lage: {reihen?: [{text, karten}], stich?: [{name, karte}], hand?: [Karte], trumpf?}
Item {
    id: tisch
    property var lage: ({})
    property string karte: ""           // gewählte Handkarte
    signal gewaehlt(string karte)
    signal gelegt()                     // ein leerer Platz wurde angetippt
    readonly property bool zweiReihen: (lage.hand || []).length > 6
    readonly property int mitte: zweiReihen ? 330 : 400     // Höhe des Stichs

    Repeater {
        model: tisch.lage.reihen || []
        Item {
            id: reihe
            required property var modelData
            required property int index
            x: 48
            y: 196 + 190 * index
            Text {
                text: Sprache.t(reihe.modelData.text || "")
                color: "black"
                font.pixelSize: 28
            }
            Repeater {
                model: reihe.modelData.karten
                Image {
                    required property string modelData
                    required property int index
                    x: index * Math.min(110, 758 / Math.max(1, reihe.modelData.karten.length - 1))
                    y: 36
                    source: "../karten/klein/" + Sprache.bild(modelData) + ".png"
                }
            }
        }
    }

    Repeater {
        model: tisch.lage.stich || []
        Item {
            id: platz
            required property var modelData
            required property int index
            x: 477 - 112 * tisch.lage.stich.length + 12 + 224 * index
            y: tisch.mitte
            Rectangle {
                objectName: "stich-" + platz.index
                width: 200
                height: 300
                radius: 10
                color: "white"
                border.width: platz.modelData.karte === "" && tisch.karte !== "" ? 8 : 3
                border.color: "black"
                Image {
                    visible: platz.modelData.karte !== ""
                    source: platz.modelData.karte === "" ? "" : "../karten/" + Sprache.bild(platz.modelData.karte) + ".png"
                }
                MouseArea {
                    anchors.fill: parent
                    enabled: platz.modelData.karte === ""
                    onClicked: tisch.gelegt()
                }
            }
            Text {
                y: 306
                width: 200
                text: Sprache.t(platz.modelData.name || "")
                color: "black"
                font.pixelSize: 32
                horizontalAlignment: Text.AlignHCenter
            }
        }
    }

    Image {
        visible: (tisch.lage.trumpf || "") !== ""
        x: 794
        y: tisch.mitte + 94
        source: visible ? "../karten/zeichen/" + tisch.lage.trumpf + "112.png" : ""
    }
    Text {
        visible: (tisch.lage.trumpf || "") !== ""
        x: 794
        y: tisch.mitte + 214
        width: 112
        text: Sprache.t("Trumpf")
        color: "black"
        font.pixelSize: 28
        horizontalAlignment: Text.AlignHCenter
    }

    Handfeld {
        x: 48
        y: tisch.zweiReihen ? 678 : 848
        karten: tisch.lage.hand || []
        auswahl: tisch.karte === "" ? [] : [(tisch.lage.hand || []).indexOf(tisch.karte)]
        onGewaehlt: stellen => tisch.gewaehlt(stellen.length ? tisch.lage.hand[stellen[0]] : tisch.karte)
    }
}
