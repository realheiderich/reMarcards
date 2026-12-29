import QtQuick
import "../logik/sprache.js" as Sprache

// Kopfzeile: Zurück-Pfeil und Titel, wahlweise mit zweiter Zeile.
Item {
    id: kopf
    property string titel: ""
    property string unter: ""
    property bool breit: false      // Titel bis zum rechten Rand
    signal zurueck()

    y: 76
    width: 954
    height: 112

    Pfeil { x: 48; onGetippt: kopf.zurueck() }

    Column {
        x: 184
        width: kopf.breit ? 714 : 586
        anchors.verticalCenter: parent.verticalCenter

        Text {
            objectName: "titel"
            width: parent.width
            text: Sprache.t(kopf.titel)
            color: "black"
            font.pixelSize: 48
            minimumPixelSize: 36
            fontSizeMode: Text.HorizontalFit
            elide: Text.ElideRight
            horizontalAlignment: Text.AlignHCenter
        }
        Text {
            objectName: "untertitel"
            visible: kopf.unter !== ""
            width: parent.width
            text: Sprache.t(kopf.unter)
            color: "black"
            font.pixelSize: 28
            elide: Text.ElideRight
            horizontalAlignment: Text.AlignHCenter
        }
    }
}
