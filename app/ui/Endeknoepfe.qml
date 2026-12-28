import QtQuick

// Unterste Zeile jeder Abrechnungsseite: Weiter und, wo man aufhören darf, Beenden mit Rückfrage.
Row {
    id: zeile
    property var app
    property var stand              // aus zustand.abrechnung()
    property bool fragt: false
    readonly property bool letztes: stand ? stand.letztes : false
    readonly property bool zwei: stand ? stand.beenden && !letztes : false

    x: 48
    y: 1560
    spacing: 24

    Knopf {
        objectName: "weiter"
        visible: !zeile.fragt
        haupt: true
        anteil: zeile.zwei ? 2 : 1
        text: zeile.letztes ? "Beenden" : "Weiter"
        onGetippt: {
            const letztes = zeile.letztes, app = zeile.app;
            app.zustand.weiter();
            if (letztes) app.zurueck();
            else app.ersetze(app.zustand.seite());
        }
    }
    Knopf {
        objectName: "beenden"
        visible: zeile.zwei && !zeile.fragt
        anteil: 2
        text: "Beenden"
        onGetippt: {
            zeile.fragt = true;
            zeile.app.sperre();
        }
    }
    Knopf {
        objectName: "beenden-ja"
        visible: zeile.fragt
        anteil: 2
        text: "Runde beenden"
        onGetippt: {
            const app = zeile.app;
            app.zustand.beende();
            app.zurueck();
        }
    }
    // Liegt dort, wo eben getippt wurde.
    Knopf {
        objectName: "beenden-nein"
        visible: zeile.fragt
        anteil: 2
        text: "Nein"
        onGetippt: {
            zeile.fragt = false;
            zeile.app.sperre();
        }
    }
}
