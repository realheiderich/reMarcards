import QtQuick
import "../logik/sprache.js" as Sprache

// Abrechnung eines Spiels Doppelkopf: Parteien, Rechnung, Punktestand, alle Stiche.
Item {
    id: seite
    property var app
    property var daten
    property var stand: null
    readonly property var ergebnis: stand ? stand.ergebnis : null
    readonly property var soli: ({ k: "Kreuz-Solo", p: "Pik-Solo", h: "Herz-Solo", o: "Karo-Solo", d: "Damensolo", b: "Bubensolo", a: "Fleischlos" })
    // Für die Sieger, ohne Sieger aus Sicht von Re
    readonly property int wert: ergebnis ? ergebnis.rechnung.reduce((s, z) => s + z[1], 0) : 0

    Component.onCompleted: stand = app.zustand.abrechnung()

    function vorzeichen(zahl) {
        return (zahl > 0 ? "+" : "") + minus(zahl);
    }

    function minus(zahl) {
        return String(zahl).replace("-", "−");
    }

    function titel() {
        if (!ergebnis) return "";
        if (ergebnis.sieger.length)
            return (ergebnis.partei[ergebnis.sieger[0]] === "re" ? "Re" : "Kontra") + " gewinnt · " + minus(wert);
        return "Niemand gewinnt · " + (wert === 0 ? "0" : (wert > 0 ? "Re +" : "Kontra +") + Math.abs(wert));
    }

    function spielart() {
        if (!ergebnis) return "";
        const s = stand.sicht, re = ergebnis.partei.indexOf("re");
        if (s.allein >= 0) return soli[s.trumpf] + " · " + stand.namen[s.allein];
        if (s.hochzeit >= 0) return "Hochzeit · " + stand.namen[s.hochzeit];
        return ergebnis.still ? "Stilles Solo · " + stand.namen[re] : "Normalspiel";
    }

    // Drei Namen in zwei Zeilen
    function namen(partei) {
        const l = stand.namen.filter((n, p) => ergebnis.partei[p] === partei);
        return l.length < 3 ? l.join(" · ") : l.slice(0, 2).join(" · ") + "\n" + l.slice(2).join(" · ");
    }

    function blaetter() {
        const s = stand.sicht;
        return stiche.stiche(s, (s.geber + 1) % 4, 2, 2, 441).map(b => {
            b.reihen.forEach(r => r.weite = 104);
            return b;
        });
    }

    Kopf {
        titel: seite.titel()
        unter: seite.spielart()
        onZurueck: seite.app.zurueck()
    }

    Repeater {
        model: seite.ergebnis ? ["re", "kontra"] : []
        Column {
            required property string modelData
            required property int index
            x: 48 + 441 * index
            y: 212
            width: 417
            Text {
                objectName: "augen-" + modelData
                text: (modelData === "re" ? "Re " : "Kontra ") + seite.ergebnis.seiten[index]
                color: "black"
                font.pixelSize: 36
                font.bold: true
            }
            Text {
                objectName: "namen-" + modelData
                width: parent.width
                text: Sprache.t(seite.namen(modelData))
                color: "black"
                font.pixelSize: 28
                lineHeight: 0.9
                elide: Text.ElideRight
            }
        }
    }

    Column {
        x: 48
        y: 330
        Repeater {
            model: seite.ergebnis ? seite.ergebnis.rechnung.concat([["Summe", seite.wert]]) : []
            Angabe {
                required property var modelData
                required property int index
                objectName: "rechnung-" + index
                fett: index === seite.ergebnis.rechnung.length
                links: modelData[0]
                rechts: seite.vorzeichen(modelData[1])
            }
        }
    }

    Rectangle { x: 48; y: 786; width: 858; height: 3; color: "black" }

    Repeater {
        model: seite.ergebnis ? 4 : 0
        Column {
            id: spalte
            required property int index
            x: 48 + 217 * index
            y: 800
            width: 207
            component Mittig: Text {
                width: 207
                color: "black"
                elide: Text.ElideRight
                horizontalAlignment: Text.AlignHCenter
            }
            Mittig { text: Sprache.t(seite.stand.namen[spalte.index]); font.pixelSize: 28 }
            Mittig {
                objectName: "punkte-" + spalte.index
                text: seite.vorzeichen(seite.ergebnis.punkte[spalte.index])
                font.pixelSize: 32
            }
            Mittig {
                objectName: "summe-" + spalte.index
                text: seite.minus(seite.stand.summen[spalte.index])
                font.pixelSize: 48
                font.bold: true
            }
        }
    }

    Blaetter {
        id: stiche
        y: 960
        reihenabstand: 220
        blaetter: seite.stand ? seite.blaetter() : []
    }

    Endeknoepfe { app: seite.app; stand: seite.stand }
}
