import QtQuick

// Deckfläche samt Streifen für alle verdeckten Spiele, liegt über der ganzen Seite.
// Folgt allein der Sicht: Ist kein Blatt mehr offen, wird gedeckt; danach steht im Streifen, wer das Tablet bekommt.
Item {
    id: feld
    property var app
    property Component blatt                // Inhalt der Deckfläche; Nullpunkt x 48, y 1008 der Seite
    readonly property var zustand: app.zustand
    readonly property bool allein: zustand.menschen.length === 1
    readonly property bool offen: deckfeld.offen                    // Blatt ist zu sehen
    readonly property int platz: zustand.sicht ? zustand.sicht.platz : -1
    property bool gerufen: false            // das Blatt ist außer der Reihe offen
    property string rufen: ""               // "", "namen" (wer will hineinsehen?) oder "halten"
    property int rufer: -1
    property string ziel: ""                // "zurueck" oder "ende": Seite wechseln, sobald gedeckt ist

    width: 954
    height: 1696

    // *Blatt* oder *Ansage* angetippt: Computer anhalten, offenes Blatt decken, Namen aller Menschen zeigen
    function frageNamen() {
        rufen = "namen";
        zustand.ruhe(true);
    }

    // *Zurück* und jeder andere Ausgang
    function decke() {
        rufen = "";
        zustand.verdecke();
    }

    // Erst decken, dann die Seite wechseln
    function zurueck() {
        if (allein) {
            zustand.ruhe(false);
            app.zurueck();
            return;
        }
        ziel = "zurueck";
        decke();
        verlasse();
    }

    function verlasse() {
        if (ziel === "" || !allein && (!deckfeld.ruht || deckfeld.offen)) return;
        if (ziel === "ende") app.ersetze(zustand.seite());
        else app.zurueck();
    }

    // Die letzten Karten bleiben kurz liegen.
    Timer {
        interval: 1500 * feld.zustand.tempo
        running: feld.zustand.ergebnis !== null
        onTriggered: {
            if (feld.ziel === "") feld.ziel = "ende";
            feld.verlasse();
        }
    }

    onPlatzChanged: {
        if (platz >= 0 || allein) return;
        gerufen = false;
        deckfeld.decke("Zug");
    }

    // Die Seite kam mit offenem Blatt: Das geht nur nach einem Wechsel mittendrin.
    Component.onCompleted: if (!allein && platz >= 0) zustand.verdecke()

    Deckfeld {
        id: deckfeld
        objectName: "deckfeld"
        zustand: feld.zustand
        immer: feld.allein
        schritt: 350 * feld.zustand.tempo
        blatt: feld.blatt
        onVerdeckt: if (feld.platz >= 0) feld.zustand.verdecke()
        onGedeckt: feld.verlasse()
    }

    Streifen {
        objectName: "streifen"
        dauer: 600 * feld.zustand.tempo
        readonly property int wer: feld.rufen === "halten" ? feld.rufer : feld.rufen === "" ? feld.zustand.wartetAuf : -1
        visible: !feld.allein && deckfeld.ruht && !deckfeld.offen && wer >= 0
        text: wer < 0 ? "" : feld.zustand.namen[wer] + " · halten"
        onGehalten: {
            if (feld.rufen === "halten") {
                feld.rufen = "";
                feld.zustand.rufe(feld.rufer);
                feld.gerufen = feld.platz >= 0 && feld.platz !== feld.zustand.sicht.amZug;
            } else {
                feld.zustand.deckeAuf();
            }
            if (feld.platz >= 0) deckfeld.oeffne();
        }
    }

    Row {
        visible: feld.rufen === "namen" && deckfeld.ruht && !deckfeld.offen
        x: (954 - width) / 2
        y: 869
        spacing: 16
        Repeater {
            model: feld.rufen === "namen" ? feld.zustand.menschen : []
            Knopf {
                required property int modelData
                objectName: "ruf-" + modelData
                width: 150
                text: feld.zustand.namen[modelData]
                onGetippt: {
                    feld.rufer = modelData;
                    feld.app.sperre();
                    feld.rufen = "halten";      // zuletzt: Damit verschwindet dieser Knopf.
                }
            }
        }
    }

    Timer {
        id: frist
        interval: deckfeld.frist
        running: feld.rufen !== ""
        onTriggered: feld.decke()
    }

    // Sieht jede Berührung der Seite, nimmt aber keine weg.
    Item {
        parent: feld.app
        anchors.fill: parent
        z: 1
        PointHandler {
            onActiveChanged: {
                deckfeld.beruehrt();
                if (frist.running) frist.restart();
            }
        }
    }
}
