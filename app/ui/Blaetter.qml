import QtQuick
import "../logik/sprache.js" as Sprache

// Reihen kleiner Karten zum Blättern auf den Abrechnungsseiten, ‹ › bei y 1400.
// blaetter: [{spalten, schritt, reihen: [{karten: ["kA"], strich: Stelle oder -1, text, weite}]}]; weite = Abstand der Karten, sonst 64
Item {
    id: feld
    property var blaetter: []
    property int reihenabstand: 190
    property int blatt: 0
    readonly property var jetzt: blaetter[blatt] || { spalten: 1, schritt: 0, reihen: [] }

    x: 48

    // Alle Stiche als Blätter; "vorn" spielt den ersten Stich aus
    function stiche(sicht, vorn, spalten, zeilen, schritt) {
        const n = sicht.gelegt.length, je = spalten * zeilen, alle = sicht.gewinner.map((g, i) => {
            const von = i ? sicht.gewinner[i - 1] : vorn;
            return { karten: sicht.gelegt.map((x, j) => sicht.gelegt[(von + j) % n][i]), strich: (g - von + n) % n };
        });
        const aus = [];
        for (let i = 0; i < alle.length; i += je) aus.push({ spalten: spalten, schritt: schritt, reihen: alle.slice(i, i + je) });
        return aus;
    }

    Repeater {
        model: feld.jetzt.reihen
        Item {
            id: reihe
            required property var modelData
            required property int index
            readonly property int weite: modelData.weite || 64
            readonly property int strich: modelData.strich === undefined ? -1 : modelData.strich
            objectName: "reihe-" + index
            x: feld.jetzt.schritt * (index % feld.jetzt.spalten)
            y: feld.reihenabstand * Math.floor(index / feld.jetzt.spalten)
            Repeater {
                model: reihe.modelData.karten
                Image {
                    required property string modelData
                    required property int index
                    objectName: "karte"
                    x: reihe.weite * index
                    source: "../karten/klein/" + Sprache.bild(modelData) + ".png"
                }
            }
            Rectangle {
                visible: reihe.strich >= 0
                x: reihe.weite * reihe.strich
                y: 154
                width: reihe.strich === reihe.modelData.karten.length - 1 ? 100 : reihe.weite
                height: 6
                color: "black"
            }
            Text {
                visible: text !== ""
                y: 152
                text: Sprache.t(reihe.modelData.text || "")
                color: "black"
                font.pixelSize: 24
            }
        }
    }

    Row {
        y: 1400 - feld.y
        spacing: 24
        visible: feld.blaetter.length > 1
        Knopf { objectName: "blatt-zurueck"; anteil: 2; pfeil: -1; blass: feld.blatt === 0; onGetippt: feld.blatt-- }
        Knopf { objectName: "blatt-vor"; anteil: 2; pfeil: 1; blass: feld.blatt >= feld.blaetter.length - 1; onGetippt: feld.blatt++ }
    }
}
