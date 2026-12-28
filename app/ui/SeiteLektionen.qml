import QtQuick
import "../daten/lektionen_alle.js" as Lektionen

// Alle Lektionen, je Spiel ein Reiter.
Item {
    id: seite
    property var app
    property var daten
    readonly property var zustand: app.zustand
    property string reiter: ""
    readonly property var jetzt: Lektionen.reiter(reiter)

    // Zuerst der Reiter von vorhin, sonst der erste mit einer offenen Lektion.
    Component.onCompleted: {
        const offen = Lektionen.REITER.filter(r => r.lektionen.some(l => !zustand.erledigt(r.art + ":" + l.id)))[0];
        reiter = daten && daten.reiter || (offen || Lektionen.REITER[0]).art;
    }

    Kopf {
        titel: "Lernen"
        onZurueck: seite.app.zurueck()
    }

    Repeater {
        model: Lektionen.REITER
        Knopf {
            required property var modelData
            required property int index
            objectName: "reiter-" + modelData.art
            x: 48 + 294 * (index % 3)
            y: 196 + 128 * Math.floor(index / 3)
            anteil: 3
            text: modelData.name
            gewaehlt: seite.jetzt.art === modelData.art
            onGetippt: seite.reiter = modelData.art
        }
    }

    Column {
        y: Lektionen.REITER.length > 3 ? 448 : 320
        Repeater {
            model: seite.jetzt.lektionen
            Zeile {
                required property var modelData
                objectName: "lektion-" + modelData.id
                text: modelData.titel
                haken: seite.zustand.erledigt(seite.jetzt.art + ":" + modelData.id)
                onGetippt: {
                    // Im Seitenstapel vermerken: "Zurück" zeigt denselben Reiter.
                    seite.app.stapel[seite.app.stapel.length - 1].daten = { reiter: seite.jetzt.art };
                    seite.app.gehe("SeiteLektion", { reiter: seite.jetzt.art, id: modelData.id });
                }
            }
        }
    }
}
