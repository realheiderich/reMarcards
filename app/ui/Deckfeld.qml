import QtQuick
import net.asivery.ApploadUtils

// Deckfläche: zeigt "blatt" nur nach oeffne(), sonst ein festes Muster.
// Zwischen beidem wird die Fläche schwarz und weiß, damit auf dem E-Ink nichts vom vorigen Blatt stehen bleibt.
// Deckt sich selbst zu: nach "frist", beim Verkleinern der App, bei Einschalttaste und Klapphülle und nach dem Aufwachen.
Item {
    id: feld
    property Component blatt
    property var zustand: null          // meldet Einschalttaste und Klapphülle
    property bool immer: false          // nur ein Mensch am Tablet: Blatt immer offen, nie gedeckt
    property int schritt: 350           // ms je Bild
    property int frist: 120000          // ms ohne beruehrt()
    property bool auffrischen: true     // Vollauffrischung der Tablet-Oberfläche, falls es sie gibt
    property int anzeigeart: DisplayMethodArea.UI   // AppLoad vertauscht die Namen: auf dem Tablet ist das „Content“

    readonly property bool offen: inhalt.active
    readonly property bool ruht: folge.length === 0
    readonly property bool kannAuffrischen: putzer !== null
    property string grund: ""           // warum zuletzt gedeckt wurde
    signal verdeckt()                   // das Blatt ist weg, die Reinigung beginnt
    signal gedeckt()                    // Muster steht, nichts läuft mehr

    property string bild: "muster"      // muster, schwarz, weiss, blatt
    property var folge: []
    property var putzer: null

    x: 48
    y: 1008
    width: 858
    height: 612

    function oeffne() {
        if (offen || !ruht || !visible) return;
        folge = ["schwarz", "weiss", "blatt"];
        weiter();
    }

    // Das Blatt verschwindet sofort, die Bilder danach reinigen nur noch.
    function decke(warum) {
        if (immer) return;
        inhalt.active = false;
        if (bild === "muster" || folge.indexOf("gedeckt") >= 0) return;
        grund = warum || "";
        reinige();
        verdeckt();
    }

    function reinige() {
        folge = ["schwarz", "weiss", "muster"].concat(
            auffrischen && putzer ? ["putzen", "", ""] : ["schwarz", "weiss", "muster"], "gedeckt");
        weiter();
    }

    function beruehrt() {
        if (offen) ablauf.restart();
    }

    function weiter() {
        const naechstes = folge[0];
        folge = folge.slice(1);
        if (naechstes === "gedeckt") {
            gedeckt();
        } else if (naechstes === "putzen") {
            try {
                putzer.los();
            } catch (e) {   // dann von Hand
                putzer = null;
                bild = "schwarz";
                folge = ["weiss", "muster", "gedeckt"];
            }
        } else if (naechstes !== "") {
            bild = naechstes;
            inhalt.active = naechstes === "blatt";
        }
        if (folge.length) takt.restart();
        else takt.stop();
    }

    Component.onCompleted: {
        if (immer) {
            bild = "blatt";
            inhalt.active = true;
        }
        try {
            putzer = Qt.createQmlObject("import QtQml\nimport xofm.libs.ghostbuster 1.0\n"
                + "QtObject { function los() { ghostBuster.forceClearNow('remarcards') } }", feld);
        } catch (e) {
            putzer = null;
        }
    }

    // Beim Drücken und beim Wecken. Auch ein gedecktes Feld wird gereinigt, falls die Anzeige beim Wecken ein altes Bild holt.
    Connections {
        target: feld.zustand
        function onWeggelegt(warum) {
            if (feld.immer) return;
            if (feld.bild === "muster" && feld.ruht) feld.reinige();
            else feld.decke(warum);
        }
    }

    onVisibleChanged: if (!visible) decke("Verkleinert")

    Timer { id: takt; interval: feld.schritt; onTriggered: feld.weiter() }
    Timer { id: ablauf; interval: feld.frist; running: feld.offen && !feld.immer; onTriggered: feld.decke("Zeit") }

    // Schläft das Tablet, bleibt dieser Takt stehen und die Uhr springt.
    Timer {
        property double zuletzt: 0
        interval: 1000
        repeat: true
        running: feld.offen && !feld.immer
        onRunningChanged: zuletzt = Date.now()
        onTriggered: {
            const jetzt = Date.now(), sprung = Math.abs(jetzt - zuletzt) > 4000;
            zuletzt = jetzt;
            if (sprung) feld.decke("Aufgewacht");
        }
    }

    DisplayMethodArea {
        anchors.fill: parent
        displayMethod: feld.bild === "schwarz" || feld.bild === "weiss" ? DisplayMethodArea.Fast : feld.anzeigeart
    }

    Rectangle {
        anchors.fill: parent
        color: feld.bild === "schwarz" ? "black" : "white"
    }

    Image {
        objectName: "muster"
        visible: feld.bild === "muster"
        source: "../karten/muster.png"
    }

    Loader {
        id: inhalt
        anchors.fill: parent
        active: false
        sourceComponent: feld.blatt
    }
}
