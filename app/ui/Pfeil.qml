import QtQuick

// Zurück-Pfeil
Rectangle {
    id: pfeil
    signal getippt()
    objectName: "zurueck"
    width: 112
    height: 112
    color: flaeche.pressed ? "black" : "white"

    Knopf.Winkel { x: 60; y: 56; richtung: -1; farbe: flaeche.pressed ? "white" : "black" }
    MouseArea { id: flaeche; anchors.fill: parent; onClicked: pfeil.getippt() }
}
