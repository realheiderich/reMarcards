import QtQuick
import "../logik/sprache.js" as Sprache

// Zeile einer Abrechnung: links die Bezeichnung, rechts der Wert.
Item {
    property string links: ""
    property string rechts: ""
    property bool fett: false
    width: 858
    height: 44
    Text { text: Sprache.t(parent.links); color: "black"; font.pixelSize: 32; font.bold: parent.fett }
    Text { text: Sprache.t(parent.rechts); anchors.right: parent.right; color: "black"; font.pixelSize: 32; font.bold: parent.fett }
}
