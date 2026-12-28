import QtQuick

// Zeile einer Abrechnung: links die Bezeichnung, rechts der Wert.
Item {
    property alias links: l.text
    property alias rechts: r.text
    property bool fett: false
    width: 858
    height: 44
    Text { id: l; color: "black"; font.pixelSize: 32; font.bold: parent.fett }
    Text { id: r; anchors.right: parent.right; color: "black"; font.pixelSize: 32; font.bold: parent.fett }
}
