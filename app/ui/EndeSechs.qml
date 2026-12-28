import QtQuick

// Abrechnung Sechsundsechzig: Rechnung, Punktestand, Resthände samt Talon, alle Stiche.
Item {
    id: seite
    property var app
    property var daten
    property var stand: null
    readonly property var ergebnis: stand ? stand.ergebnis : null

    Component.onCompleted: stand = app.zustand.abrechnung()

    function titel() {
        const s = ergebnis.sieger;
        return s.length ? stand.namen[s[0]] + " gewinnt · " + ergebnis.punkte[s[0]] : "Unentschieden";
    }

    function blaetter() {
        const s = stand.sicht, weite = 68;
        const rest = s.haende.map((karten, p) => ({ karten: karten, text: stand.namen[p], weite: weite }))
            .concat([{ karten: s.talonKarten, text: "Talon", weite: weite }]).filter(r => r.karten.length);
        return (rest.length ? [{ spalten: 1, schritt: 0, reihen: rest }] : []).concat(blaettern.stiche(s, 1 - s.geber, 4, 3, 231));
    }

    Kopf {
        titel: seite.stand ? seite.titel() : ""
        onZurueck: seite.app.zurueck()
    }

    Column {
        x: 48
        y: 212
        Repeater {
            model: seite.stand ? seite.ergebnis.rechnung : []
            Angabe {
                required property var modelData
                required property int index
                objectName: "rechnung-" + index
                links: modelData[0]
                rechts: modelData[1]
            }
        }
    }

    Rectangle { x: 48; y: 448; width: 858; height: 3; color: "black" }

    Column {
        x: 48
        y: 462
        Angabe {
            objectName: "punktestand"
            fett: true
            links: seite.stand ? seite.stand.namen.join(" : ") : ""
            rechts: seite.stand ? seite.stand.summen.join(" : ") : ""
        }
        Angabe {
            objectName: "rundensieger"
            visible: seite.stand !== null && seite.stand.letztes
            links: visible ? seite.stand.namen[seite.stand.summen[0] > seite.stand.summen[1] ? 0 : 1] + " gewinnt die Partie" : ""
        }
    }

    Blaetter {
        id: blaettern
        y: 560
        blaetter: seite.stand ? seite.blaetter() : []
    }

    Endeknoepfe { app: seite.app; stand: seite.stand }
}
