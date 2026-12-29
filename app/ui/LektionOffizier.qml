import QtQuick
import "../logik/sprache.js" as Sprache

// Offiziersskat in Lektionen, klein zwischen y 212 und 1154; du sitzt unten (Platz 0).
// lage: {trumpf, oben: [[…], […]], unten: [["x" | ""], […]], stich: ["", ""] je Platz, augen?: [a, b]}
Item {
    id: tisch
    property var lage: ({})
    property string karte: ""
    signal gewaehlt(string karte)
    signal gelegt()

    Repeater {
        model: 16
        Item {
            id: stapel
            required property int index
            readonly property int platz: index >> 3
            readonly property int stelle: index & 7
            readonly property string offen: tisch.lage.oben ? tisch.lage.oben[platz][stelle] || "" : ""
            readonly property bool verdeckt: tisch.lage.unten !== undefined && tisch.lage.unten[platz][stelle] === "x"
            objectName: "stapel-" + platz + "-" + stelle
            x: 24 + 232 * (platz === 0 ? stelle & 3 : 3 - (stelle & 3))
            y: platz === 0 ? (stelle < 4 ? 846 : 1004) : (stelle < 4 ? 372 : 212)
            width: 210
            height: 150

            Image {
                visible: stapel.verdeckt
                x: stapel.offen === "" ? 55 : 65
                source: "../karten/klein/x.png"
            }
            Image {
                x: 55
                visible: stapel.offen !== ""
                source: stapel.offen === "" ? "" : "../karten/klein/" + Sprache.bild(stapel.offen) + ".png"
                Rectangle {
                    visible: stapel.platz === 0 && stapel.offen === tisch.karte
                    anchors.fill: parent
                    radius: 6
                    color: "transparent"
                    border.width: 8
                    border.color: "black"
                }
            }
            MouseArea {
                anchors.fill: parent
                enabled: stapel.platz === 0 && stapel.offen !== ""
                onClicked: tisch.gewaehlt(stapel.offen)
            }
        }
    }

    Repeater {
        model: 2
        Rectangle {
            id: ablage
            required property int index     // Platz
            readonly property string liegt: tisch.lage.stich ? tisch.lage.stich[index] : ""
            objectName: "ablage-" + index
            x: index === 0 ? 485 : 269
            y: 534
            width: 200
            height: 300
            radius: 10
            color: "white"
            border.width: index === 0 && tisch.karte !== "" ? 8 : 3
            border.color: "black"
            Image {
                visible: ablage.liegt !== ""
                source: ablage.liegt === "" ? "" : "../karten/" + Sprache.bild(ablage.liegt) + ".png"
            }
            MouseArea {
                anchors.fill: parent
                enabled: ablage.index === 0
                onClicked: tisch.gelegt()
            }
        }
    }

    Image {
        visible: (tisch.lage.trumpf || "") !== ""
        x: 757
        y: 598
        source: visible ? "../karten/zeichen/" + tisch.lage.trumpf + "112.png" : ""
    }
    Text {
        visible: (tisch.lage.trumpf || "") !== ""
        x: 713
        y: 716
        width: 200
        text: Sprache.t("Trumpf")
        color: "black"
        font.pixelSize: 28
        horizontalAlignment: Text.AlignHCenter
    }
    Column {
        visible: tisch.lage.augen !== undefined
        x: 32
        y: 632
        spacing: 12
        Repeater {
            model: tisch.lage.augen ? [["Ben", tisch.lage.augen[1]], ["Du", tisch.lage.augen[0]]] : []
            Text {
                required property var modelData
                text: Sprache.t(modelData[0]) + "  " + modelData[1]
                color: "black"
                font.pixelSize: 40
            }
        }
    }
}
