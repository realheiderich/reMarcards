import QtQuick

// Neues Spiel: wer auf welchem Platz sitzt und die Schalter des Spiels. daten: {art}
Item {
    id: seite
    property var app
    property var daten
    readonly property var zustand: app.zustand
    property var auswahl: null
    property var plaetze: []        // je Platz "mensch", eine Stufe oder "frei"
    property var regeln: ({})
    readonly property var namen: zustand.namenFuer(plaetze)
    readonly property var worte: ({ mensch: "Mensch", leicht: "Leicht", mittel: "Mittel", stark: "Stark", computer: "", frei: "" })

    Component.onCompleted: {
        const wahl = zustand.wahl(daten.art);
        auswahl = zustand.auswahl(daten.art);
        regeln = wahl.regeln;
        plaetze = wahl.plaetze;
    }

    // Mensch → Stufen → frei → Mensch. Ein Mensch muss bleiben, im Offiziersskat der untere.
    function schalte(i) {
        const folge = ["mensch"].concat(auswahl.stufen, i >= auswahl.kleinste ? "frei" : []);
        const neu = plaetze.slice();
        neu[i] = folge[(folge.indexOf(neu[i]) + 1) % folge.length];
        if (neu.indexOf("mensch") >= 0 && (daten.art !== "offizier" || i > 0)) plaetze = neu;
    }

    Kopf {
        titel: seite.zustand.name(seite.daten.art)
        onZurueck: seite.app.zurueck()
    }

    Column {
        y: 196
        Repeater {
            model: seite.plaetze.length
            Zeile {
                required property int index
                objectName: "platz-" + index
                text: seite.namen[index] || ""
                rechts: seite.worte[seite.plaetze[index]] || ""
                onGetippt: seite.schalte(index)
            }
        }
    }

    Column {
        y: 850
        Repeater {
            model: seite.auswahl ? Object.keys(seite.auswahl.schalter) : []
            Zeile {
                required property string modelData
                objectName: "schalter-" + modelData
                height: 130
                text: seite.auswahl.schalter[modelData]
                haken: seite.regeln[modelData] === true
                onGetippt: {
                    const neu = Object.assign({}, seite.regeln);
                    neu[modelData] = !neu[modelData];
                    seite.regeln = neu;
                }
            }
        }
    }

    Knopf {
        objectName: "beginnen"
        x: 48
        y: 1560
        haupt: true
        text: "Beginnen"
        onGetippt: {
            seite.zustand.beginne(seite.daten.art, seite.plaetze, seite.regeln);
            seite.app.ersetze(seite.zustand.seite());
        }
    }
}
