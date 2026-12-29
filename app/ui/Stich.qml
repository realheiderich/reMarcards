import QtQuick
import "../logik/sprache.js" as Sprache

// Laufender Stich groß in Spielfolge, voriger klein oben links; liegt über der ganzen Seite.
// Ein voller Stich bleibt 1 s groß, am Ende des Spiels liegen; wählt jemand vorher eine Karte, wird er gleich klein.
Item {
    id: stich
    property var zustand
    property var sicht: zustand.sicht
    property string karte: ""               // gewählte Handkarte: Antippen des eigenen Platzes legt sie
    property Component unter                // unter jedem Namen, mittig ab y 742; "parent.platz" nennt den Platz
    property alias siegerName: sieger.visible
    signal gelegt(string karte)

    readonly property int n: sicht ? sicht.gelegt.length : 0
    property int gesehen: -1                // Stiche, die schon klein sind
    readonly property bool voll: sicht !== null && sicht.stich.length === 0 && sicht.gewinner.length > Math.max(0, gesehen)
    // Endet das Spiel mitten im Stich (Aufgeben), ist niemand dran: Ausgespielt hat der letzte Gewinner, im ersten Stich Geber + 1.
    readonly property int vorn: !sicht ? 0 : voll ? sicht.letzterVon : sicht.amZug >= 0 ? (sicht.amZug - sicht.stich.length + n) % n
        : gewinner >= 0 ? gewinner : (sicht.geber + 1) % n
    readonly property var gross: !sicht ? [] : voll ? sicht.letzter : sicht.stich
    // Der vorletzte Stich fehlt in der Sicht: Solange der letzte groß liegt, bleibt oben leer.
    readonly property var klein: !sicht || voll ? [] : sicht.letzter
    readonly property int gewinner: sicht && sicht.gewinner.length ? sicht.gewinner[sicht.gewinner.length - 1] : -1

    function raeume() {
        gesehen = sicht ? sicht.gewinner.length : 0;
    }

    onKarteChanged: if (karte !== "") raeume()
    onVollChanged: if (voll && sicht.amZug >= 0) weg.restart()
    Component.onCompleted: if (sicht && sicht.amZug >= 0) raeume()

    Timer { id: weg; interval: 1000 * stich.zustand.tempo; onTriggered: stich.raeume() }

    Repeater {
        model: stich.klein
        Image {
            required property string modelData
            required property int index
            objectName: "klein-" + index
            x: 48 + 64 * index
            y: 212
            source: "../karten/klein/" + Sprache.bild(modelData) + ".png"
        }
    }
    Rectangle {
        readonly property int stelle: (stich.gewinner - (stich.sicht ? stich.sicht.letzterVon : 0) + stich.n) % Math.max(1, stich.n)
        objectName: "klein-strich"
        visible: stich.klein.length > 0
        x: 48 + 64 * stelle
        y: 366
        width: stelle === stich.n - 1 ? 100 : 64
        height: 6
        color: "black"
    }
    Item {
        id: sieger
        x: 100 + 64 * stich.n
        y: 272
        Text {
            objectName: "klein-sieger"
            visible: stich.klein.length > 0
            text: Sprache.t(stich.zustand.namen[stich.gewinner] || "")
            color: "black"
            font.pixelSize: 32
        }
    }

    Repeater {
        model: stich.n
        Item {
            id: stelle
            required property int index
            readonly property int platz: (stich.vorn + index) % stich.n
            readonly property string liegt: stich.gross[index] || ""
            readonly property bool dran: stich.sicht.amZug === platz && !stich.voll
            x: 477 - 112 * stich.n + 12 + 224 * index

            Rectangle {
                objectName: "stich-" + stelle.index
                y: 392
                width: 200
                height: 300
                radius: 10
                color: "white"
                border.width: stelle.dran && stich.zustand.menschen.indexOf(stelle.platz) >= 0 ? 8 : 3
                border.color: "black"
                Image {
                    visible: stelle.liegt !== ""
                    source: stelle.liegt === "" ? "" : "../karten/" + Sprache.bild(stelle.liegt) + ".png"
                }
                // Am Bildschirmrand liegt beim Halten leicht ein Finger: außen 60 px ohne Tippfläche.
                MouseArea {
                    x: Math.max(0, 101 - stelle.x)
                    width: 200 - x - Math.max(0, stelle.x + 200 - 853)
                    height: 300
                    onClicked: if (stelle.dran && stich.karte !== "") stich.gelegt(stich.karte)
                }
            }
            Text {
                objectName: "stich-name-" + stelle.index
                x: -8
                y: 700
                width: 216
                text: Sprache.t(stich.zustand.namen[stelle.platz] || "")
                color: "black"
                font.pixelSize: 32
                elide: Text.ElideRight
                horizontalAlignment: Text.AlignHCenter
            }
            Loader {
                readonly property int platz: stelle.platz
                x: 100 - width / 2
                y: 742
                sourceComponent: stich.unter
            }
        }
    }
}
