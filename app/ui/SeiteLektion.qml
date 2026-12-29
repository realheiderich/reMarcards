import QtQuick
import "../daten/lektionen_alle.js" as Lektionen
import "../logik/sprache.js" as Sprache

// Eine Lektion, Schritt für Schritt: zeigen, karte, waehlen, schaetzen, ausspielen. Daten: {reiter, id, schritt?}
Item {
    id: seite
    property var app
    property var daten
    readonly property var zustand: app.zustand

    property var lektion: null
    property int nr: 0
    readonly property var schritt: lektion ? lektion.schritte[nr] : null
    readonly property string art: schritt ? schritt.art : ""

    property int stelle: 0          // Stand in schritt.folge
    property int fehler: 0
    property bool geloest: false
    property bool falsch: false     // der letzte Versuch war falsch
    property string karte: ""       // gewählte Karte
    property var vergeben: []       // schon getippte Antworten

    readonly property bool fertig: art === "zeigen" || art === "ausspielen" || geloest
    // Lage samt dem, was die Folge oder die Lösung daran ändert
    readonly property var lage: {
        if (!schritt || !schritt.lage) return null;
        const teile = [{}, schritt.lage].concat((schritt.folge || []).slice(0, stelle), geloest && schritt.danach ? [schritt.danach] : []);
        return Object.assign.apply(null, teile);
    }

    Component.onCompleted: {
        lektion = Lektionen.lektion(daten.reiter, daten.id);
        if (lektion) beginne(daten.schritt || 0);
    }

    function beginne(i) {
        app.sperre();
        stelle = 0;
        fehler = 0;
        geloest = false;
        falsch = false;
        karte = "";
        vergeben = [];
        nr = i;
        daten.schritt = i;          // nach einer Übungspartie geht es hier weiter
    }

    function weiter() {
        app.sperre();
        if (stelle < (schritt.folge || []).length) {
            stelle++;
        } else if (nr + 1 < lektion.schritte.length) {
            beginne(nr + 1);
        } else {
            zustand.erledige(daten.reiter + ":" + lektion.id);
            app.zurueck();
        }
    }

    function richtig() {
        app.sperre();
        falsch = false;
        geloest = true;
    }

    function daneben() {
        falsch = true;
        fehler++;
    }

    function waehle(k) {
        if (art !== "karte" || geloest) return;
        falsch = false;
        karte = karte === k ? "" : k;
    }

    function lege() {
        if (art !== "karte" || geloest || karte === "") return;
        const gut = schritt.gut.indexOf(karte) >= 0;
        karte = "";
        if (gut) richtig();
        else daneben();
    }

    function antworte(i) {
        if (geloest) return;
        if (art === "schaetzen" || i === schritt.richtig) {
            vergeben = [i];
            richtig();
        } else if (vergeben.indexOf(i) < 0) {
            vergeben = vergeben.concat([i]);
            daneben();
        }
    }

    function loesung() {
        if (art === "waehlen") vergeben = [schritt.richtig];
        richtig();
    }

    // Eine Übung ist eine gewöhnliche Runde und darf keine offene überschreiben.
    function spiele() {
        const plaetze = Array(zustand.auswahl(schritt.spiel).kleinste).fill(schritt.stufe);
        plaetze[0] = "mensch";
        zustand.beginne(schritt.spiel, plaetze, Object.assign({}, zustand.wahl(schritt.spiel).regeln), true);
        zustand.erledige(daten.reiter + ":" + lektion.id);
        app.gehe(zustand.seite());
    }

    Kopf {
        titel: seite.lektion ? seite.lektion.titel : ""
        unter: seite.lektion ? (seite.nr + 1) + " von " + seite.lektion.schritte.length : ""
        onZurueck: seite.app.zurueck()
    }

    Loader {
        id: tisch
        anchors.fill: parent
        source: seite.lage ? (seite.lage.ansicht || "LektionTisch") + ".qml" : ""
        onLoaded: {
            item.lage = Qt.binding(() => seite.lage || ({}));
            item.karte = Qt.binding(() => seite.karte);
        }
    }
    Connections {
        target: tisch.item
        ignoreUnknownSignals: true
        function onGewaehlt(k) { seite.waehle(k); }
        function onGelegt() { seite.lege(); }
    }

    Text {
        objectName: "text"
        x: 48
        y: 1172
        width: 858
        height: 184
        text: !seite.schritt ? "" : Sprache.t(seite.fehler > 0 && !seite.geloest && seite.art !== "schaetzen" ? seite.schritt.hinweis : seite.schritt.text)
        color: "black"
        font.pixelSize: 36
        minimumPixelSize: 28
        fontSizeMode: Text.Fit
        wrapMode: Text.Wrap
    }

    Text {
        objectName: "status"
        x: 48
        y: 1364
        width: 858
        height: 60
        color: "black"
        font.pixelSize: 36
        font.bold: true
        fontSizeMode: Text.HorizontalFit
        verticalAlignment: Text.AlignVCenter
        text: {
            const s = seite.schritt;
            if (!s) return "";
            if (seite.art === "ausspielen") return seite.zustand.offen ? Sprache.t("Erst die offene Runde beenden.") : "";
            if (seite.art === "schaetzen") return seite.geloest ? Sprache.t(s.fuss || "Von 100 Spielen gewonnen") : "";
            if (seite.geloest) return ["Richtig", s.nach && !Array.isArray(s.nach) ? s.nach : "", s.fuss || ""].filter(t => t).map(Sprache.t).join(" · ");
            return seite.falsch ? Sprache.t("Falsch") : "";
        }
    }

    Row {
        x: 48
        y: 1440
        spacing: 24
        Repeater {
            model: seite.art === "waehlen" ? seite.schritt.antworten : seite.art === "schaetzen" ? seite.schritt.wahl : []
            Knopf {
                required property var modelData
                required property int index
                readonly property bool gewaehltes: seite.vergeben.indexOf(index) >= 0
                objectName: "antwort-" + index
                anteil: seite.art === "waehlen" ? seite.schritt.antworten.length : seite.schritt.wahl.length
                text: seite.art === "schaetzen" ? modelData.text : String(modelData)
                unter: !seite.geloest ? "" : seite.art === "schaetzen" ? modelData.von100 + " von 100"
                    : Array.isArray(seite.schritt.nach) ? seite.schritt.nach[index] : ""
                gewaehlt: seite.geloest && gewaehltes
                blass: seite.geloest ? !gewaehltes && seite.art === "waehlen" : gewaehltes
                onGetippt: seite.antworte(index)
            }
        }
    }

    Row {
        id: reihe
        x: 48
        y: 1560
        spacing: 24
        readonly property bool hilft: !seite.geloest && seite.fehler >= 2 && (seite.art === "karte" || seite.art === "waehlen")
        readonly property bool spielt: seite.art === "ausspielen" && !seite.zustand.offen

        Knopf {
            objectName: "loesung"
            visible: reihe.hilft
            text: "Lösung"
            onGetippt: seite.loesung()
        }
        Knopf {
            objectName: "spielen"
            visible: reihe.spielt
            anteil: 2
            haupt: true
            text: "Spielen"
            onGetippt: seite.spiele()
        }
        Knopf {
            objectName: "weiter"
            visible: seite.fertig
            anteil: reihe.spielt ? 2 : 1
            haupt: !reihe.spielt
            text: "Weiter"
            onGetippt: seite.weiter()
        }
    }
}
