import QtQuick
import net.asivery.ApploadUtils

// Nachbildprobe (Etappe 1a): Bleibt nach dem Zudecken etwas vom vorigen Blatt zu sehen?
// Nur im Paket von "bauen.sh probe", nicht Teil der fertigen App.
Item {
    id: seite
    property var app
    property var daten

    property var blatt: []          // zuletzt aufgedeckt
    property var voriges: []        // das davor: danach wird gesucht
    property bool aufgeloest: false
    property int geprueft: 0
    property int erkannt: 0
    property bool geht: false

    // Tippen schaltet weiter; der erste Wert gilt zu Beginn.
    property var werte: [
        { name: "Karten", liste: [10, 12, 6, 8], stelle: 0 },
        { name: "Bildwechsel", liste: [350, 500, 800, 200], stelle: 0, einheit: " ms" },
        { name: "Halten", liste: [600, 900, 400], stelle: 0, einheit: " ms" },
        { name: "Offen", liste: [90, 30, 10], stelle: 0, einheit: " s" },
        { name: "Anzeigeart", liste: ["Content", "UI", "Animation", "Mono"], stelle: 0 },
        { name: "Auffrischen", liste: ["an", "aus"], stelle: 0 }
    ]

    function wert(name) {
        const w = werte.filter(e => e.name === name)[0];
        return w.liste[w.stelle];
    }

    function schalte(nr) {
        werte = werte.map((w, i) => i === nr ? Object.assign({}, w, { stelle: (w.stelle + 1) % w.liste.length }) : w);
        feld.beruehrt();
    }

    function gib() {
        const alle = [];
        for (const f of "kpho") for (const w of "AZKDB987") alle.push(f + w);
        for (let i = alle.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1)), k = alle[i];
            alle[i] = alle[j];
            alle[j] = k;
        }
        voriges = blatt;
        blatt = alle.slice(0, wert("Karten")).sort((a, b) =>
            "kpho".indexOf(a[0]) - "kpho".indexOf(b[0]) || "AZKDB987".indexOf(a[1]) - "AZKDB987".indexOf(b[1]));
        aufgeloest = false;
    }

    function zaehle(gefunden) {
        geprueft++;
        if (gefunden) erkannt++;
        voriges = [];
        aufgeloest = false;
        feld.beruehrt();
    }

    Kopf {
        titel: "Zudecken testen"
        onZurueck: {
            seite.geht = true;
            if (feld.ruht && !feld.offen) seite.app.zurueck();
            else feld.decke("Zurück");
        }
    }

    Grid {
        x: 48
        y: 196
        columns: 3
        spacing: 24
        Repeater {
            model: seite.werte
            Knopf {
                required property var modelData
                required property int index
                readonly property bool fehlt: modelData.name === "Auffrischen" && !feld.kannAuffrischen
                objectName: "wert-" + modelData.name
                anteil: 3
                text: fehlt ? "fehlt" : modelData.liste[modelData.stelle] + (modelData.einheit || "")
                unter: modelData.name
                blass: fehlt
                onGetippt: seite.schalte(index)
            }
        }
    }

    Text {
        objectName: "stand"
        x: 48
        y: 450
        width: 858
        text: seite.app.zustand.tasten < 1 ? "Einschalttaste nicht gefunden"
            : (seite.geprueft ? seite.erkannt + " von " + seite.geprueft + " erkannt · " : "") + "Zugedeckt: " + (feld.grund || "–")
        color: "black"
        font.pixelSize: 36
        horizontalAlignment: Text.AlignHCenter
    }

    Knopf {
        objectName: "aufloesen"
        visible: feld.offen && seite.voriges.length > 0 && !seite.aufgeloest
        x: 48
        y: 524
        text: "Voriges Blatt zeigen"
        onGetippt: {
            seite.aufgeloest = true;
            feld.beruehrt();
            seite.app.sperre();
        }
    }

    Item {
        visible: seite.aufgeloest
        x: 48
        y: 524
        Repeater {
            model: seite.aufgeloest ? seite.voriges : []
            Image {
                required property string modelData
                required property int index
                x: index * 68
                source: "../karten/klein/" + modelData + ".png"
            }
        }
        Row {
            y: 174
            spacing: 24
            Knopf { objectName: "nicht-erkannt"; anteil: 2; text: "Nichts erkannt"; onGetippt: seite.zaehle(false) }
            Knopf { objectName: "erkannt"; anteil: 2; text: "Erkannt"; onGetippt: seite.zaehle(true) }
        }
    }

    Streifen {
        objectName: "streifen"
        visible: feld.ruht && !feld.offen
        text: "halten"
        dauer: seite.wert("Halten")
        onGehalten: {
            seite.gib();
            feld.oeffne();
        }
    }

    Knopf {
        objectName: "fertig"
        visible: feld.offen
        x: 277
        y: 869
        width: 400
        text: "Fertig"
        onGetippt: feld.decke("Fertig")
    }

    Deckfeld {
        id: feld
        objectName: "deckfeld"
        zustand: seite.app.zustand
        schritt: seite.wert("Bildwechsel")
        frist: seite.wert("Offen") * 1000
        auffrischen: seite.wert("Auffrischen") === "an"
        anzeigeart: ({ Content: DisplayMethodArea.UI, UI: DisplayMethodArea.Content,
                       Animation: DisplayMethodArea.Animate, Mono: DisplayMethodArea.Fast })[seite.wert("Anzeigeart")]
        onGedeckt: if (seite.geht) seite.app.zurueck()
        blatt: Handfeld {
            y: 136
            karten: seite.blatt
            onGewaehlt: stellen => {
                auswahl = stellen;
                feld.beruehrt();
            }
        }
    }
}
