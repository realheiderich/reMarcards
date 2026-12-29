import QtQuick
import net.asivery.ApploadUtils
import "../logik/sprache.js" as Sprache

// Halten statt Tippen: Beim Weiterreichen liegt leicht ein Finger auf dem Glas. Ein zweiter Finger bricht ab.
Rectangle {
    id: streifen
    property string text: ""
    property int dauer: 600
    property bool aufKarte: false   // liegt durchsichtig über einer Karte, nur das Wort hat einen Grund
    property bool gesperrt: false   // erst nach dem Loslassen aller Finger wieder frei
    signal gehalten()

    x: 277
    y: 856
    width: 400
    height: 130
    radius: 6
    color: uhr.running ? "black" : aufKarte ? "transparent" : "white"
    border.width: aufKarte && !uhr.running ? 0 : 8
    border.color: "black"

    // Verschwindet er unter dem Finger, kommt dessen Loslassen hier nicht mehr an.
    onVisibleChanged: {
        uhr.stop();
        gesperrt = false;
    }

    DisplayMethodArea { anchors.fill: parent; displayMethod: DisplayMethodArea.Fast }

    Rectangle {
        visible: streifen.aufKarte && !uhr.running
        anchors.centerIn: parent
        width: 140
        height: 60
        border.width: 3
        border.color: "black"
    }
    Text {
        anchors.centerIn: parent
        width: parent.width - 32
        text: Sprache.t(streifen.text)
        color: uhr.running ? "white" : "black"
        font.pixelSize: 36
        minimumPixelSize: 28
        fontSizeMode: Text.HorizontalFit
        elide: Text.ElideRight
        horizontalAlignment: Text.AlignHCenter
    }

    Timer {
        id: uhr
        interval: streifen.dauer
        onTriggered: {
            streifen.gesperrt = true;
            streifen.gehalten();
        }
    }

    MultiPointTouchArea {
        anchors.fill: parent
        onTouchUpdated: finger => {
            if (finger.length === 0) {
                uhr.stop();
                streifen.gesperrt = false;
            } else if (finger.length > 1 || !contains(Qt.point(finger[0].x, finger[0].y))) {
                uhr.stop();
                streifen.gesperrt = true;
            } else if (!streifen.gesperrt && !uhr.running) {
                uhr.start();
            }
        }
        onCanceled: {
            uhr.stop();
            streifen.gesperrt = false;
        }
    }
}
