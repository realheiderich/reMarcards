import QtQuick

// Abrechnung eines Spiels für Offiziersskat und Mau-Mau: Sieger, Rechnung, Punktestand, alle Stiche.
Item {
    id: seite
    property var app
    property var daten
    property var stand: null
    readonly property var ergebnis: stand ? stand.ergebnis : null
    readonly property bool stiche: stand !== null && stand.sicht.gelegt.length === 2 && stand.sicht.gewinner !== undefined

    Component.onCompleted: stand = app.zustand.abrechnung()

    // Wer am meisten hat, bei Gleichstand ""
    function sieger(liste) {
        const hoechste = Math.max.apply(null, liste), wer = liste.indexOf(hoechste);
        return liste.lastIndexOf(hoechste) === wer ? stand.namen[wer] : "";
    }

    function titel() {
        const s = ergebnis.sieger;
        if (!s.length) return stiche ? "Unentschieden" : "Niemand gewinnt";
        return stand.namen[s[0]] + " gewinnt" + (stiche ? " · " + ergebnis.punkte[s[0]] : "");
    }

    Kopf {
        titel: seite.stand ? seite.titel() : ""
        onZurueck: seite.app.zurueck()
    }

    // ---------- Mau-Mau ----------

    Column {
        visible: seite.stand !== null && !seite.stiche
        x: 48
        y: 212
        Angabe {
            objectName: "spiel"
            links: seite.stand ? "Spiel " + seite.stand.nr : ""
        }
        Repeater {
            model: seite.stand && !seite.stiche ? seite.stand.namen : []
            Angabe {
                required property string modelData
                required property int index
                objectName: "summe-" + index
                height: 60
                fett: true
                links: modelData
                rechts: seite.stand.summen[index]
            }
        }
    }

    // ---------- Offiziersskat ----------

    Item {
        visible: seite.stiche
        Column {
            x: 48
            y: 212
            Angabe {
                objectName: "augen"
                links: "Augen"
                rechts: seite.stiche ? seite.ergebnis.augen.join(" : ") : ""
            }
            Repeater {
                model: seite.stiche ? seite.ergebnis.rechnung : []
                Angabe {
                    required property var modelData
                    links: modelData[0]
                    rechts: modelData[1]
                }
            }
        }

        Rectangle { x: 48; y: 402; width: 858; height: 3; color: "black" }

        Column {
            x: 48
            y: 420
            Angabe {
                objectName: "punktestand"
                fett: true
                links: seite.stand ? "Spiel " + seite.stand.nr + " von " + seite.stand.von : ""
                rechts: seite.stand ? seite.stand.summen.join(" : ") : ""
            }
            Angabe {
                readonly property string wer: visible ? seite.sieger(seite.stand.summen) : ""
                objectName: "rundensieger"
                visible: seite.stand !== null && seite.stand.letztes
                links: wer === "" ? "Die Partie endet unentschieden" : wer + " gewinnt die Partie"
            }
        }

        Blaetter {
            y: 560
            blaetter: seite.stiche ? stiche(seite.stand.sicht, 1 - seite.stand.sicht.geber, 4, 4, 231) : []
        }
    }

    Endeknoepfe { app: seite.app; stand: seite.stand }
}
