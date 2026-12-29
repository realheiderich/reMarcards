import QtQuick
import "../logik/skat.js" as Skat
import "../logik/sprache.js" as Sprache

// Abrechnung eines Skatspiels. Maße: spiele/skat.md, Abschnitt 7, "Ende".
Item {
    id: seite
    property var app
    property var daten
    property var stand: null
    readonly property var ergebnis: stand ? stand.ergebnis : null
    readonly property var sicht: stand ? stand.sicht : null
    readonly property int allein: ergebnis ? ergebnis.allein : -1
    readonly property var gesamt: stand ? Array.from(Skat.gesamt(stand.punkte)) : []

    Component.onCompleted: stand = app.zustand.abrechnung()

    function vorzeichen(n) {
        return (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n);
    }

    function zahl(n) {
        return String(n).replace("-", "−");
    }

    function titel() {
        if (!ergebnis) return "";
        if (allein < 0) return "Eingepasst";
        const p = ergebnis.punkte[allein];
        return stand.namen[allein] + (p > 0 ? " gewinnt · " : " verliert · ") + vorzeichen(p);
    }

    // Restkarten (nur bei vorzeitigem Ende), dann Skat und Stiche, je neun
    function blaetter() {
        if (!sicht || allein < 0) return [];
        const aus = [];
        if (sicht.gewinner.length < 10)
            aus.push({ spalten: 1, schritt: 0, reihen: [0, 1, 2].map(p => ({ karten: sicht.haende[p], weite: 84, text: stand.namen[p] })) });
        const n = sicht.gelegt.length, vorn = (sicht.geber + 1) % n;
        const alle = [{ karten: sicht.skat, text: "Skat" }].concat(sicht.gewinner.map((g, i) => {
            const von = i ? sicht.gewinner[i - 1] : vorn;
            return { karten: sicht.gelegt.map((x, j) => sicht.gelegt[(von + j) % n][i]), strich: (g - von + n) % n };
        }));
        for (let i = 0; i < alle.length; i += 9) aus.push({ spalten: 3, schritt: 315, reihen: alle.slice(i, i + 9) });
        return aus;
    }

    Kopf {
        breit: true
        titel: seite.titel()
        onZurueck: seite.app.zurueck()
    }

    Item {
        visible: seite.allein >= 0
        Angabe {
            objectName: "augen"
            x: 48
            y: 212
            links: seite.allein < 0 ? "" : "Augen " + seite.ergebnis.augen[seite.allein] + " : " + seite.ergebnis.augen.reduce((s, n, p) => p === seite.allein ? s : s + n, 0)
            rechts: seite.allein < 0 ? "" : "Stiche " + seite.sicht.stiche[seite.allein] + " : " + (seite.sicht.gewinner.length - seite.sicht.stiche[seite.allein])
        }
        Column {
            x: 48
            y: 260
            Repeater {
                model: seite.ergebnis ? seite.ergebnis.rechnung : []
                Item {
                    id: zeile
                    required property var modelData
                    required property int index
                    width: 858
                    height: 44
                    Text {
                        objectName: "rechnung-" + zeile.index
                        width: 858 - wert.width - 16
                        text: Sprache.t(zeile.modelData[0])
                        color: "black"
                        font.pixelSize: 32
                        minimumPixelSize: 20
                        fontSizeMode: Text.HorizontalFit
                        elide: Text.ElideRight
                    }
                    Text {
                        id: wert
                        anchors.right: parent.right
                        text: zeile.modelData[1] === "" ? "" : seite.zahl(zeile.modelData[1])
                        color: "black"
                        font.pixelSize: 32
                    }
                }
            }
        }
    }

    // Name, dieses Spiel, Spielpunkte, Gesamtwertung
    Column {
        x: 48
        y: 520
        visible: seite.stand !== null
        Repeater {
            model: seite.stand ? [["", "Spiel " + seite.stand.nr, "Punkte", "Wertung"]].concat(seite.stand.namen.map((n, p) =>
                [n, seite.zahl(seite.ergebnis.punkte[p]), seite.zahl(seite.stand.summen[p]), seite.zahl(seite.gesamt[p])])) : []
            Row {
                id: reihe
                required property var modelData
                required property int index
                height: 44
                Repeater {
                    model: reihe.modelData
                    Text {
                        required property string modelData
                        required property int index
                        objectName: "tafel-" + reihe.index + "-" + index
                        width: 214.5
                        text: Sprache.t(modelData)
                        color: "black"
                        font.pixelSize: 32
                        font.bold: reihe.index === 0
                        elide: Text.ElideRight
                        horizontalAlignment: index ? Text.AlignRight : Text.AlignLeft
                    }
                }
            }
        }
    }

    Blaetter {
        y: 740
        blaetter: seite.blaetter()
    }

    Endeknoepfe { app: seite.app; stand: seite.stand }
}
