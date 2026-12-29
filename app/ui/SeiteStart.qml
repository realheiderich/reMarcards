import QtQuick

Item {
    id: seite
    property var app
    property var daten
    readonly property var zustand: app.zustand
    property bool fragt: false      // Rückfrage zu "Runde beenden"

    // Der Pfeil schließt die App, aber nicht beim zweiten Tippen auf den Pfeil der vorigen Seite.
    Timer { id: frisch; interval: 1000; running: true }
    Kopf {
        titel: "reMarcards"
        onZurueck: if (!frisch.running) seite.app.schliesse()
    }

    // "Skat · Anna", wenn sie das Tablet bekommt, sonst "Skat · Spiel 3"
    function wo() {
        const z = zustand, von = z.spielzahl();
        return z.name(z.runde.art) + " · " + (z.wartetAuf >= 0 ? z.namen[z.wartetAuf]
            : "Spiel " + (z.runde.punkte.length + 1) + (von ? " von " + von : ""));
    }

    Column {
        y: 196

        Zeile {
            objectName: "start-weiterspielen"
            visible: seite.zustand.offen
            text: "Weiterspielen"
            rechts: seite.zustand.offen ? seite.wo() : ""
            onGetippt: seite.app.gehe(seite.zustand.seite())
        }
        Zeile {
            objectName: "start-beenden"
            visible: seite.zustand.offen
            text: "Runde beenden"
            onGetippt: {
                seite.fragt = true;
                seite.app.sperre();
            }
        }
        // "Nein" liegt dort, wo eben getippt wurde.
        Row {
            visible: seite.fragt
            x: 48
            topPadding: 24
            spacing: 24
            Knopf {
                objectName: "beenden-nein"
                anteil: 2
                text: "Nein"
                onGetippt: seite.fragt = false
            }
            Knopf {
                objectName: "beenden-ja"
                anteil: 2
                text: "Beenden"
                onGetippt: {
                    seite.fragt = false;
                    seite.zustand.beende();
                    seite.app.sperre();
                }
            }
        }

        Zeile {
            objectName: "start-lernen"
            text: "Lernen"
            onGetippt: seite.app.gehe("SeiteLektionen")
        }
        Repeater {
            model: seite.zustand.offen ? [] : seite.zustand.arten
            Zeile {
                required property string modelData
                objectName: "start-" + modelData
                text: seite.zustand.name(modelData)
                onGetippt: seite.app.gehe("SeiteNeu", { art: modelData })
            }
        }

        Zeile {
            objectName: "start-sprache"
            text: seite.zustand.stand.sprache === "en" ? "Deutsch" : "English"
            onGetippt: {
                seite.zustand.wechsleSprache();
                seite.app.ersetze("SeiteStart");
            }
        }

        // Nur im Paket von "bauen.sh probe" enthalten
        Zeile {
            objectName: "start-probe"
            text: "Zudecken testen"
            visible: Qt.createComponent("SeiteProbe.qml").status === Component.Ready
            onGetippt: seite.app.gehe("SeiteProbe")
        }
    }
}
