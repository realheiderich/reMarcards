import QtQuick
import "../logik/sprache.js" as Sprache

// Handkarten in einer oder zwei Reihen, ab 17 Karten klein in vier. Gehört in ein Deckfeld.
// Antippen wählt, noch einmal hebt auf; gemeldet wird die neue Auswahl, behalten muss sie die Seite.
Item {
    id: hand
    property var karten: []         // ["kA", "hZ"]
    property var waehlbar: null     // Karten, die einen Rahmen annehmen; null = alle
    property var auswahl: []        // Stellen
    property int hoechstens: 1      // bei 1 ersetzt die neue Wahl die alte, sonst nimmt eine zu viel keinen Rahmen an
    property var neu: []            // Karten mit Punkt
    signal gewaehlt(var stellen)

    // Über Text: Eine gleiche Hand baut die Karten nicht neu auf.
    readonly property string folge: karten.join(" ")
    readonly property var liste: folge === "" ? [] : folge.split(" ")
    readonly property bool klein: liste.length > 16
    readonly property int oben: klein ? 8 : liste.length > 6 ? Math.ceil(liste.length / 2) : liste.length
    readonly property int schritt: klein ? 94 : oben > 1 ? Math.min(200, Math.floor(658 / (oben - 1))) : 200
    readonly property int abstand: klein ? 108 : 170

    width: 858
    height: (klein ? 150 : 300) + abstand * (Math.ceil(liste.length / Math.max(1, oben)) - 1)

    function tippe(stelle) {
        if (waehlbar !== null && waehlbar.indexOf(liste[stelle]) < 0) return;
        if (auswahl.indexOf(stelle) >= 0) gewaehlt(auswahl.filter(s => s !== stelle));
        else if (hoechstens === 1) gewaehlt([stelle]);
        else if (auswahl.length < hoechstens) gewaehlt(auswahl.concat([stelle]).sort((a, b) => a - b));
    }

    Repeater {
        model: hand.liste
        Image {
            id: karte
            required property string modelData
            required property int index
            objectName: "hand-" + index
            x: index % hand.oben * hand.schritt
            y: Math.floor(index / hand.oben) * hand.abstand
            source: "../karten/" + (hand.klein ? "klein/" : "") + Sprache.bild(modelData) + ".png"

            Rectangle {
                visible: hand.auswahl.indexOf(karte.index) >= 0
                anchors.fill: parent
                radius: hand.klein ? 6 : 10
                color: "transparent"
                border.width: 8
                border.color: "black"
            }
            Rectangle {
                objectName: "punkt-" + karte.index
                visible: hand.neu.indexOf(karte.modelData) >= 0
                x: hand.klein ? 17 : 27
                y: hand.klein ? 84 : 130
                width: 20
                height: 20
                radius: 10
                color: "black"
            }
            // Nur der sichtbare Teil: Die Reihen und Nachbarn überdecken sich.
            MouseArea { anchors.fill: parent; onPressed: hand.tippe(karte.index) }
        }
    }
}
