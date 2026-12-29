import QtQuick
import "../logik/sprache.js" as Sprache

// Wurzel der App: Zustand und Seitenstapel.
// Eine Seite ist eine Datei "Seite….qml" mit "property var app" und "property var daten"; es lebt immer nur die oberste.
Rectangle {
    id: app
    width: 954
    height: 1696
    color: "white"

    signal close
    function unloading() {}     // nie terminate(): bringt die Tablet-Oberfläche zum Absturz

    readonly property var zustand: verbindung
    property var stapel: []     // {name, daten}

    function gehe(name, daten) {
        zeige(stapel.concat([{ name: name, daten: daten }]));
    }

    function ersetze(name, daten) {
        zeige(stapel.slice(0, -1).concat([{ name: name, daten: daten }]));
    }

    function zurueck() {
        if (stapel.length > 1) zeige(stapel.slice(0, -1));
    }

    // Wie das „x“ in der Leiste von AppLoad. Erst nach dem Tippen, denn AppLoad räumt die Oberfläche sofort ab.
    function schliesse() {
        Qt.callLater(close);
    }

    // Kurz nichts annehmen, wenn unter dem Finger etwas Neues liegt: das zweite Tippen eines Doppeltippens galt noch dem Alten.
    function sperre() {
        ruhe.restart();
    }

    function zeige(neu) {
        sperre();
        stapel = neu;
        const oben = neu[neu.length - 1];
        seite.setSource(oben.name + ".qml", { app: app, daten: oben.daten === undefined ? null : oben.daten });
    }

    Zustand {
        id: verbindung
        onBereitChanged: app.gehe("SeiteStart")
    }

    Loader {
        id: seite
        anchors.fill: parent
    }

    // Fehlt eine Seite, führt der Pfeil zurück.
    Kopf {
        visible: seite.status === Loader.Error
        titel: "Seite fehlt"
        onZurueck: app.zurueck()
    }

    Warten {
        anchors.centerIn: parent
        visible: !verbindung.bereit && !verbindung.stumm
    }

    Rectangle {
        objectName: "meldung"
        visible: verbindung.meldung !== ""
        y: 10
        width: parent.width
        height: 58
        color: "black"
        Text {
            anchors.centerIn: parent
            text: Sprache.t(verbindung.meldung)
            color: "white"
            font.pixelSize: 28
        }
    }

    Timer { id: ruhe; objectName: "ruhe"; interval: 400 }
    MouseArea {
        anchors.fill: parent
        visible: ruhe.running
    }
}
