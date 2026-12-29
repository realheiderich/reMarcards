import QtQuick
import net.asivery.ApploadUtils
import "../logik/sprache.js" as Sprache

// Offiziersskat: Das Tablet liegt in der Mitte, Platz 0 sitzt unten, Platz 1 gegenüber. Maße: spiele/offizier.md, Abschnitt 7.
Item {
    id: seite
    property var app
    property var daten
    readonly property var zustand: app.zustand
    property var sicht: zustand.sicht
    readonly property int oben: zustand.menschen.length > 1 ? 180 : 0       // der Computer sitzt niemandem gegenüber
    readonly property int dran: sicht ? sicht.amZug : -1
    readonly property bool ansage: sicht !== null && sicht.phase === "trumpf"
    property int auswahl: -1            // Stelle der angetippten Karte dessen, der dran ist
    property string farbe: ""           // gewählter Trumpf, noch nicht angesagt
    property bool geraeumt: false       // der volle Stich ist schon klein

    // Der volle Stich bleibt groß, bis der Gewinner eine Karte antippt.
    readonly property bool voll: sicht !== null && sicht.stich.length === 0 && sicht.letzter.length > 0 && !geraeumt
    readonly property var gross: !sicht ? [] : voll ? sicht.letzter : sicht.stich
    readonly property int grossVon: !sicht ? -1 : voll ? sicht.letzterVon : 1 - dran
    readonly property var klein: !sicht || voll ? [] : sicht.letzter

    onSichtChanged: {
        auswahl = -1;
        farbe = "";
        geraeumt = false;
    }

    function waehle(platz, stelle) {
        if (platz !== dran || sicht.erlaubt.indexOf("spiele " + sicht.oben[platz][stelle]) < 0) return;
        auswahl = auswahl === stelle ? -1 : stelle;
        geraeumt = true;
    }

    // Karte des Platzes im großen Stich oder ""
    function imStich(platz) {
        return gross[platz === grossVon ? 0 : 1] || "";
    }

    Timer {
        interval: 1500
        running: seite.zustand.ergebnis !== null
        onTriggered: seite.app.ersetze(seite.zustand.seite())
    }

    DisplayMethodArea {
        anchors.fill: parent
        displayMethod: seite.auswahl >= 0 || seite.farbe !== "" ? DisplayMethodArea.Fast : DisplayMethodArea.Content
    }

    // ---------- Auslagen ----------

    Repeater {
        model: 16
        Item {
            id: stapel
            required property int index
            readonly property int platz: index >> 3
            readonly property int stelle: index & 7
            readonly property string karte: seite.sicht ? seite.sicht.oben[platz][stelle] : ""
            readonly property bool verdeckt: seite.sicht !== null && seite.sicht.unten[platz][stelle] !== ""
            objectName: "stapel-" + platz + "-" + stelle
            x: 24 + 232 * (platz === 0 ? stelle & 3 : 3 - (stelle & 3))
            y: platz === 0 ? (stelle < 4 ? 1008 : 1320) : (stelle < 4 ? 388 : 76)
            width: 210
            height: 300
            rotation: platz === 0 ? 0 : seite.oben

            Image {
                visible: stapel.verdeckt
                x: stapel.karte === "" ? 0 : 10
                source: "../karten/x.png"
            }
            Image {
                visible: stapel.karte !== ""
                source: stapel.karte === "" ? "" : "../karten/" + Sprache.bild(stapel.karte) + ".png"
                Rectangle {
                    visible: stapel.platz === seite.dran && stapel.stelle === seite.auswahl
                    anchors.fill: parent
                    radius: 10
                    color: "transparent"
                    border.width: 8
                    border.color: "black"
                }
            }
            MouseArea { anchors.fill: parent; onPressed: seite.waehle(stapel.platz, stapel.stelle) }
        }
    }

    // Balken beim Spieler, der dran ist
    Rectangle {
        objectName: "balken-" + seite.dran
        visible: seite.dran >= 0 && seite.sicht.erlaubt.length > 0
        x: 24
        y: seite.dran === 0 ? 998 : 690
        width: 906
        height: 8
        color: "black"
    }

    // ---------- Mitte ----------

    Repeater {
        model: seite.klein
        Image {
            required property string modelData
            required property int index
            objectName: "klein-" + index
            x: 24 + 64 * index
            y: 773
            source: "../karten/klein/" + Sprache.bild(modelData) + ".png"
        }
    }

    Repeater {
        model: seite.ansage ? 0 : 2
        Rectangle {
            id: ablage
            required property int index     // Platz
            readonly property string karte: seite.imStich(index)
            objectName: "ablage-" + index
            x: index === 0 ? 485 : 269
            y: 698
            width: 200
            height: 300
            radius: 10
            rotation: index === 0 ? 0 : seite.oben
            color: "white"
            border.width: index === seite.dran && seite.sicht.erlaubt.length > 0 ? 8 : 3
            border.color: "black"
            Image {
                visible: ablage.karte !== ""
                source: ablage.karte === "" ? "" : "../karten/" + Sprache.bild(ablage.karte) + ".png"
            }
            // Niedriger als der Platz: Die Kartenreihe beginnt gleich darunter.
            MouseArea {
                y: 60
                width: 200
                height: 180
                onClicked: {
                    if (ablage.index === seite.dran && seite.auswahl >= 0)
                        seite.zustand.handle("spiele " + seite.sicht.oben[seite.dran][seite.auswahl]);
                }
            }
        }
    }

    Item {
        visible: !seite.ansage
        x: 706
        y: 792
        width: 112
        height: 112
        Image {
            visible: seite.sicht !== null && seite.sicht.trumpf !== "" && seite.sicht.trumpf !== "g"
            source: visible ? "../karten/zeichen/" + seite.sicht.trumpf + "112.png" : ""
        }
        Text {
            objectName: "grand"
            visible: seite.sicht !== null && seite.sicht.trumpf === "g"
            anchors.centerIn: parent
            text: "G"
            color: "black"
            font.pixelSize: 96
            font.bold: true
        }
    }

    Pfeil {
        x: 830
        y: 792
        onGetippt: seite.app.zurueck()
    }

    // ---------- Trumpf ansagen, zum Ansager gedreht ----------

    Item {
        visible: seite.ansage && seite.sicht.erlaubt.length > 0
        y: 690
        width: 954
        height: 316
        rotation: seite.dran === 0 ? 0 : seite.oben

        Repeater {
            model: ["k", "p", "h", "o", "g"]
            Knopf {
                required property string modelData
                required property int index
                objectName: "trumpf-" + modelData
                x: 142 + 137 * index
                y: 34
                width: 122
                zeichen: modelData === "g" ? "" : modelData
                text: modelData === "g" ? "Grand" : ""
                gewaehlt: seite.farbe === modelData
                onGetippt: seite.farbe = seite.farbe === modelData ? "" : modelData
            }
        }
        Knopf {
            objectName: "ansagen"
            x: 277
            y: 178
            width: 400
            text: "Ansagen"
            blass: seite.farbe === ""
            onGetippt: seite.zustand.handle("trumpf " + seite.farbe)
        }
    }
}
