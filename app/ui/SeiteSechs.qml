import QtQuick
import net.asivery.ApploadUtils
import "../logik/sprache.js" as Sprache

// Sechsundsechzig für 2 Plätze. Maße: spiele/sechs.md, Abschnitt 7.
Item {
    id: seite
    property var app
    property var daten
    readonly property var zustand: app.zustand
    property var sicht: zustand.sicht
    readonly property bool amZug: feld.offen && sicht !== null && sicht.platz === sicht.amZug
    readonly property bool ausspiel: amZug && sicht.phase === "ausspiel"
    property string karte: ""           // gewählte Handkarte
    property string paar: ""            // markierte Farbe: Gebucht wird erst mit Karte, Zudecken oder Melden.
    property string frage: ""           // "", "zudecke" oder "melde"
    // Farben, die angesagt werden können, Trumpf zuerst
    readonly property var paare: !ausspiel ? [] : sicht.erlaubt.filter(h => h.indexOf("paar ") === 0).map(h => h[5])
        .sort((a, b) => (b === sicht.trumpf) - (a === sicht.trumpf))

    // Wer den laufenden Stich ausspielt oder ausgespielt hat
    readonly property int vorn: !sicht ? 0 : sicht.amZug >= 0 ? (sicht.amZug + sicht.stich.length) % 2
        : sicht.verlauf.length ? Number(sicht.verlauf[sicht.verlauf.length - 1].split(" ")[0]) : 0
    readonly property string getauscht: sicht ? sicht.tausch[0] || sicht.tausch[1] : ""

    onSichtChanged: {
        karte = "";
        paar = "";
        frage = "";
    }

    function darf(handlung) {
        return ausspiel && sicht.erlaubt.indexOf(handlung) >= 0;
    }

    // Die Ansage gilt erst zusammen mit dem, was folgt.
    function buche(handlung) {
        zustand.handle(paar === "" ? handlung : ["paar " + paar, handlung]);
    }

    function frageNach(was) {
        app.sperre();
        frage = was;
    }

    function markiere() {
        const i = paare.indexOf(paar);
        karte = "";
        paar = i + 1 < paare.length ? paare[i + 1] : "";
    }

    function stellen(karten) {
        return karten.map(k => sicht.hand.indexOf(k)).filter(i => i >= 0).sort((a, b) => a - b);
    }

    // Von beiden markierten Karten wird die angetippte gewählt, nicht abgewählt.
    function waehle(neu) {
        const vorher = feldAuswahl();
        if (karte === "" && paar !== "" && vorher.length === 2 && neu.length === 1)
            karte = sicht.hand[vorher.filter(i => neu.indexOf(i) < 0)[0]];
        else
            karte = neu.length ? sicht.hand[neu[neu.length - 1]] : "";
    }

    function feldAuswahl() {
        return !sicht ? [] : karte !== "" ? stellen([karte]) : paar !== "" ? stellen([paar + "K", paar + "D"]) : [];
    }

    // Angesagtes beim Platz im laufenden oder gerade vollen Stich: 0, 20 oder 40
    function marke(platz, voll) {
        if (!sicht) return 0;
        if (voll) return platz === sicht.letzterVon ? sicht.marken[1] : 0;
        return platz === vorn ? sicht.marken[0] : 0;
    }

    DisplayMethodArea {
        anchors.fill: parent
        displayMethod: seite.karte !== "" || seite.paar !== "" ? DisplayMethodArea.Fast : DisplayMethodArea.Content
    }

    component Marke: Rectangle {
        property int wert: 0
        property string farbe: ""
        width: marke.width + 16
        height: 36
        color: "black"
        Row {
            id: marke
            anchors.centerIn: parent
            spacing: 8
            Image {
                anchors.verticalCenter: parent.verticalCenter
                width: 28
                height: 28
                source: farbe === "" ? "" : "../karten/zeichen/" + farbe + "34-weiss.png"
            }
            Text { text: wert; color: "white"; font.pixelSize: 28; font.bold: true }
        }
    }

    // ---------- Kopf ----------

    Pfeil { x: 48; y: 76; onGetippt: feld.zurueck() }

    Text {
        objectName: "stand"
        readonly property var summen: seite.zustand.runde && seite.zustand.offen ? seite.zustand.summen() : [0, 0]
        x: 184
        y: 112
        width: 586
        text: Sprache.t((seite.zustand.namen[0] || "") + "   " + summen[0] + " : " + summen[1] + "   " + (seite.zustand.namen[1] || ""))
        color: "black"
        font.pixelSize: 36
        minimumPixelSize: 28
        fontSizeMode: Text.HorizontalFit
        elide: Text.ElideRight
        horizontalAlignment: Text.AlignHCenter
    }

    // Die Trumpffarbe steht immer hier, auch bei leerem Talon.
    Image {
        objectName: "trumpfzeichen"
        x: 802
        y: 84
        source: seite.sicht ? "../karten/zeichen/" + seite.sicht.trumpf + "96.png" : ""
    }

    // ---------- Voriger Stich, Tausch, Talon ----------

    Marke {
        objectName: "klein-marke"
        visible: stich.klein.length > 0 && wert > 0
        x: 228
        y: 312
        wert: seite.sicht ? seite.sicht.marken[1] : 0
        // Ausgespielt wurde eine Karte des Paars.
        farbe: visible ? seite.sicht.letzter[0][0] : ""
    }

    // Etwas höher als die übrigen kleinen Karten: Darunter steht der Name frei über dem Stich.
    Item {
        y: -16
        visible: seite.getauscht !== ""
        Image {
            objectName: "tausch-genommen"
            x: 400
            y: 212
            source: seite.getauscht === "" ? "" : "../karten/klein/" + Sprache.bild(seite.getauscht) + ".png"
        }
        // Pfeil in beide Richtungen; die Zeichen dafür fehlen womöglich in der Geräteschrift.
        Item {
            x: 506
            y: 284
            Rectangle { x: 2; y: -2; width: 40; height: 4; color: "black" }
            Repeater {
                model: [[0, -1], [0, 1], [44, -1], [44, 1]]
                Rectangle {
                    required property var modelData
                    x: modelData[0] === 0 ? 1 : 25
                    y: modelData[1] * 6 - 2
                    width: 18
                    height: 4
                    rotation: (modelData[0] === 0 ? 1 : -1) * modelData[1] * 40
                    color: "black"
                }
            }
        }
        Image {
            objectName: "tausch-neun"
            x: 556
            y: 212
            source: seite.getauscht === "" ? "" : "../karten/klein/" + seite.sicht.trumpf + "9.png"
        }
        Text {
            objectName: "tausch-name"
            x: 418
            y: 365
            width: 220
            text: seite.getauscht === "" ? "" : Sprache.t(seite.zustand.namen[seite.sicht.tausch[0] ? seite.vorn : seite.sicht.letzterVon] || "")
            color: "black"
            font.pixelSize: 28
            elide: Text.ElideRight
            horizontalAlignment: Text.AlignHCenter
        }
    }

    Item {
        visible: seite.sicht !== null && seite.sicht.talon > 0
        Image {
            objectName: "talon"
            x: 690
            y: 212
            source: "../karten/klein/x.png"
        }
        Image {
            objectName: "trumpfkarte"
            visible: seite.sicht !== null && seite.sicht.zu < 0
            x: 806
            y: 212
            source: seite.sicht && seite.sicht.zu < 0 && seite.sicht.trumpfkarte ? "../karten/klein/" + Sprache.bild(seite.sicht.trumpfkarte) + ".png" : ""
        }
        // Zugedeckt liegt die Trumpfkarte verdeckt quer auf dem Talon.
        Image {
            objectName: "zugedeckt"
            visible: seite.sicht !== null && seite.sicht.zu >= 0
            x: 748
            y: 212
            rotation: 90
            source: "../karten/klein/x.png"
        }
        Text {
            objectName: "talonzahl"
            x: 688
            y: 370
            width: 220
            text: !seite.sicht ? "" : seite.sicht.zu >= 0 ? Sprache.t("zu · " + seite.zustand.namen[seite.sicht.zu]) : seite.sicht.talon
            color: "black"
            font.pixelSize: 28
            elide: Text.ElideRight
            horizontalAlignment: Text.AlignHCenter
        }
    }

    // ---------- Stich ----------

    Stich {
        id: stich
        zustand: seite.zustand
        karte: seite.karte
        onGelegt: karte => seite.buche("spiele " + karte)
        unter: Item {
            id: angaben
            readonly property int platz: parent ? parent.platz : 0
            readonly property int wert: seite.marke(platz, stich.voll)
            width: 200
            Marke {
                objectName: "marke-" + angaben.platz
                visible: angaben.wert > 0
                anchors.horizontalCenter: parent.horizontalCenter
                wert: angaben.wert
                farbe: angaben.wert > 0 ? seite.sicht.paare[angaben.platz][seite.sicht.paare[angaben.platz].length - 1] : ""
            }
            Text {
                objectName: "stiche-" + angaben.platz
                readonly property int zahl: seite.sicht ? seite.sicht.stiche[angaben.platz] : 0
                y: angaben.wert > 0 ? 40 : 0
                width: parent.width
                text: Sprache.t(zahl + (zahl === 1 ? " Stich" : " Stiche"))
                color: "black"
                font.pixelSize: 28
                horizontalAlignment: Text.AlignHCenter
            }
        }
    }

    // ---------- Blatt ----------

    Blattfeld {
        id: feld
        app: seite.app
        blatt: Item {
            Item {
                visible: seite.frage === ""
                Knopf {
                    objectName: "tauschen"
                    visible: seite.darf("tausche")
                    y: 12
                    width: 198
                    text: "Tauschen"
                    onGetippt: seite.zustand.handle("tausche")
                }
                Knopf {
                    objectName: "paar"
                    visible: seite.paare.length > 0
                    x: 220
                    y: 12
                    width: 198
                    text: seite.paare.some(f => f === (seite.sicht ? seite.sicht.trumpf : ""))
                        ? seite.paare.length > 1 ? "20/40" : "40" : "20"
                    gewaehlt: seite.paar !== ""
                    onGetippt: seite.markiere()
                }
                Knopf {
                    objectName: "zudecken"
                    visible: seite.darf("zudecke")
                    x: 440
                    y: 12
                    width: 198
                    text: "Zudecken"
                    onGetippt: seite.frageNach("zudecke")
                }
                // Ab dem ersten Stich immer da, auch unter 66: Sonst verriete der Knopf den Stand.
                Knopf {
                    objectName: "melden"
                    visible: seite.darf("melde")
                    x: 660
                    y: 12
                    width: 198
                    text: "Melden"
                    onGetippt: seite.frageNach("melde")
                }
            }
            Knopf {
                objectName: "ja"
                visible: seite.frage !== ""
                y: 12
                width: 418
                text: seite.frage === "melde" ? "66 melden" : "Zudecken"
                onGetippt: seite.buche(seite.frage)
            }
            // Liegt über beiden Knöpfen, die fragen.
            Knopf {
                objectName: "nein"
                visible: seite.frage !== ""
                x: 440
                y: 12
                width: 418
                text: "Nein"
                onGetippt: seite.frageNach("")
            }
            Handfeld {
                y: 136
                karten: seite.sicht.hand
                neu: seite.sicht.neu ? [seite.sicht.neu] : []
                waehlbar: seite.paar !== "" ? [seite.paar + "K", seite.paar + "D"] : seite.zustand.spielbar
                auswahl: seite.feldAuswahl()
                onGewaehlt: stellen => seite.waehle(stellen)
            }
        }
    }
}
