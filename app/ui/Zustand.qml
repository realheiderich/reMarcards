import QtQuick
import net.asivery.AppLoad 1.0
import "../logik/spiele.js" as Spiele
import "../logik/tisch.js" as Tisch
import "../logik/runde.js" as Runde
import "../logik/gegner.js" as Gegner
import "../logik/maumau_spieler.js" as MaumauSpieler
import "../logik/sprache.js" as Sprache

// Hält die offene Runde, speichert nach jeder Handlung, lässt die Computer spielen und spricht mit dem Hintergrundprogramm.
// Seiten sehen nur "runde", "sicht", "wartetAuf" und "ergebnis"; den ganzen Zustand kennt allein der Tisch.
Item {
    id: zustand

    property bool bereit: false         // gespeicherte Runde ist geladen
    property bool stumm: false          // Hintergrundprogramm antwortet nicht
    property var ungesichert: ({})      // Name -> true, wenn das letzte Speichern scheiterte
    property bool ausgefallen: false    // das Gegnerprogramm rechnet nicht mehr
    readonly property string meldung: stumm ? "Start fehlgeschlagen. App neu öffnen."
        : ausgefallen ? "Computer ausgefallen. App neu öffnen."
        : Object.keys(ungesichert).length ? "Speichern fehlgeschlagen" : ""

    property var runde: null            // {nr, art, plaetze, punkte, …}
    property var sicht: null            // was am Tisch zu sehen ist
    property var ergebnis: null         // sobald das Spiel zu Ende ist
    property int wartetAuf: -1          // Platz, der das Tablet bekommen muss
    property var stand: ({ fassung: 1, wahl: {}, lektionen: [], sprache: vorgabe })     // letzte Wahl je Spiel, erledigte Lektionen, "de" oder "en"
    readonly property bool offen: runde !== null && runde.spiel !== null
    readonly property var arten: Object.keys(Spiele.SPIELE)
    readonly property var namen: runde ? namenFuer(runde.plaetze.map(p => p.stufe === undefined ? "mensch" : p.stufe)) : []
    readonly property var menschen: runde ? runde.plaetze.map((p, i) => i).filter(i => runde.plaetze[i].stufe === undefined) : []
    // Karten, die der mit dem offenen Blatt jetzt legen darf
    readonly property var spielbar: !sicht ? [] : sicht.erlaubt.filter(h => h.indexOf("spiele ") === 0).map(h => h.split(" ")[1])

    property int tasten: -1             // gefundene Einschalttasten und Klapphüllen; -1 = keine Antwort
    signal weggelegt(string warum)      // Einschalttaste gedrückt, Hülle bewegt

    property real tempo: 1              // unter 1 laufen alle festen Zeiten schneller, nur für Tests

    property var tisch: null
    property var wartende: ({})         // Name -> {teile, fertig: []}
    property bool verbunden: false

    function name(art) {
        return Spiele.SPIELE[art].name;
    }

    // ---------- Vor dem Spiel ----------

    // Name der Seite, auf der es weitergeht: Spielseite oder Abrechnung
    function seite() {
        const eigene = ({ sechs: "Sechs", skat: "Skat", doko: "Doko" })[runde.art];
        if (ergebnis) return eigene ? "Ende" + eigene : "SeiteEnde";
        return "Seite" + runde.art[0].toUpperCase() + runde.art.slice(1);
    }

    // Was SeiteNeu anbietet
    function auswahl(art) {
        const s = Spiele.SPIELE[art];
        return { groesste: Math.max.apply(null, s.plaetze), kleinste: Math.min.apply(null, s.plaetze), stufen: Spiele.stufen(art), schalter: s.schalter || {} };
    }

    // Letzte Wahl oder Voreinstellung: {plaetze: ["mensch" | Stufe | "frei"], regeln}
    function wahl(art) {
        const a = auswahl(art), alt = stand.wahl[art], regeln = Object.assign({}, Spiele.SPIELE[art].regeln);
        const gibt = ["mensch"].concat(a.stufen, a.kleinste < a.groesste ? "frei" : []);
        const gut = alt && Array.isArray(alt.plaetze) && alt.plaetze.length === a.groesste && alt.plaetze.indexOf("mensch") >= 0
            && alt.plaetze.every((p, i) => gibt.indexOf(p) >= 0 && (p !== "frei" || i >= a.kleinste));
        for (const r in regeln) if (gut && alt.regeln && typeof alt.regeln[r] === "boolean") regeln[r] = alt.regeln[r];
        if (gut) return { plaetze: alt.plaetze, regeln: regeln };
        const c = a.stufen[1] || a.stufen[0];
        return { regeln: regeln, plaetze: a.kleinste < a.groesste ? ["mensch", "mensch", "frei", "frei"]
            : [["mensch", "mensch"], ["mensch", "mensch", c], ["mensch", c, "mensch", c]][a.groesste - 2] };
    }

    // Menschen und Computer werden je für sich gezählt.
    function namenFuer(plaetze) {
        const wie = p => p === "mensch" || p === "frei" ? p : "computer", zahl = {}, alle = {};
        plaetze.forEach(p => alle[wie(p)] = (alle[wie(p)] || 0) + 1);
        return plaetze.map(p => {
            const w = wie(p);
            zahl[w] = (zahl[w] || 0) + 1;
            return w === "frei" ? "Frei" : w === "mensch" ? "Spieler " + zahl[w] : alle[w] > 1 ? "Computer " + zahl[w] : "Computer";
        });
    }

    // ---------- Sprache ----------
    // Beim ersten Start wie das Tablet, sonst Englisch. Offene Seiten ändern sich erst beim Neuladen.

    readonly property string vorgabe: Qt.locale().name.indexOf("de") === 0 ? "de" : "en"
    Component.onCompleted: Sprache.setze(vorgabe)

    function wechsleSprache() {
        setzeStand({ sprache: stand.sprache === "en" ? "de" : "en" });
        Sprache.setze(stand.sprache);
    }

    // ---------- Lernen ----------

    function erledigt(lektion) {
        return stand.lektionen.indexOf(lektion) >= 0;
    }

    function erledige(lektion) {
        if (!erledigt(lektion)) setzeStand({ lektionen: stand.lektionen.concat([lektion]) });
    }

    function setzeStand(neu) {
        stand = Object.assign({}, stand, neu);
        speichere("stand", JSON.stringify(stand));
    }

    // ---------- Runde ----------

    // plaetze: je Platz "mensch", eine Stufe oder "frei". Eine Übung ändert die gemerkte Wahl nicht.
    function beginne(art, plaetze, regeln, uebung) {
        const neu = {};
        neu[art] = { plaetze: plaetze, regeln: regeln };
        if (!uebung) setzeStand({ wahl: Object.assign({}, stand.wahl, neu) });
        const besetzt = plaetze.filter(p => p !== "frei"), namen = namenFuer(besetzt);
        setze(Runde.neu(runde ? runde.nr + 1 : 1, art, regeln, besetzt.map((p, i) => p === "mensch" ? { name: namen[i] } : { stufe: p }), Math.random));
    }

    // Eine Handlung oder eine Liste: alles zusammen oder nichts
    function handle(text) {
        if (!tisch || !tisch.handle(text)) return false;
        nachHandlung();
        return true;
    }

    function deckeAuf() {
        if (tisch && tisch.deckeAuf()) frische();
    }

    // Blatt zu; beendet auch jede Ruhe
    function verdecke() {
        if (!tisch) return;
        tisch.verdecke();
        frische();
    }

    // Hält die Computer an, solange jemand außer der Reihe etwas will.
    function ruhe(an) {
        if (!tisch) return;
        verfalle();
        tisch.ruhe(an);
        frische();
    }

    // Außer der Reihe ins eigene Blatt: beim Reizen nur ansehen, sonst für eine Ansage
    function rufe(platz) {
        if (!tisch) return;
        verfalle();
        tisch.ruhe(true);
        if (!tisch.zeige(platz)) tisch.rufe(platz);
        frische();
    }

    // Schreibt das fertige Spiel an und gibt das nächste; nach dem letzten ist die Runde zu.
    function weiter() {
        if (offen && ergebnis) setze(Runde.weiter(runde, ergebnis, Math.random));
    }

    function beende() {
        if (offen) setze(Runde.beendet(runde, ergebnis));
    }

    function summen() {
        return Runde.summen(runde, ergebnis);
    }

    function zuEnde() {
        return Runde.zuEnde(runde, ergebnis);
    }

    function spielzahl() {
        return Spiele.SPIELE[runde.art].runde.spiele || 0;
    }

    // Alles für eine Abrechnungsseite, festgehalten: Nach "Weiter" gehört "sicht" schon zum nächsten Spiel.
    function abrechnung() {
        return { sicht: sicht, ergebnis: ergebnis, namen: namen, punkte: Runde.alle(runde, ergebnis), summen: summen(),
            nr: runde.punkte.length + 1, von: spielzahl(), letztes: zuEnde(), beenden: Runde.beenden(runde, ergebnis) };
    }

    function setze(neu) {
        verfalle();
        runde = neu;
        zeige();
        speichere("runde", JSON.stringify(neu));
    }

    function nachHandlung() {
        runde = Object.assign({}, runde, { spiel: tisch.speicher() });
        frische();
        speichere("runde", JSON.stringify(runde));
    }

    function zeige() {
        tisch = offen ? Tisch.neu(runde.art, runde.spiel, runde.plaetze, runde.regeln) : null;
        frische();
    }

    function frische() {
        ergebnis = tisch ? tisch.ergebnis() : null;
        wartetAuf = tisch ? tisch.wartetAuf() : -1;
        sicht = tisch ? tisch.sicht() : null;       // zuletzt: Seiten rechnen in onSichtChanged mit allen dreien
        if (tisch && tisch.nurNochSchluss()) letzterStich.restart();
        else letzterStich.stop();
        beginneZug();
    }

    // Im letzten Stich hat niemand eine Wahl: beide Karten zugleich, nachdem man den vorigen gesehen hat.
    Timer {
        id: letzterStich
        interval: 1000 * zustand.tempo
        onTriggered: {
            zustand.tisch.schluss();
            zustand.nachHandlung();
        }
    }

    // ---------- Computer ----------
    // Der ganze Zug erscheint genau SPIEL.takt[Phase] (sonst 1,5 s) nach seinem Beginn, egal wie lange gerechnet wurde.

    property bool zieht: false          // ein Computerzug läuft
    property bool faellig: false        // seine Zeit ist um
    property int auftragNr: 0
    property int versuche: 0

    function beginneZug() {
        const s = tisch && !zieht ? tisch.auftrag() : null;
        if (!s) return;
        zieht = true;
        faellig = false;
        versuche = 0;
        zugzeit.interval = ((Spiele.SPIELE[runde.art].takt || {})[s.phase] || 1500) * tempo;
        zugzeit.beginn = Date.now();
        zugzeit.restart();
        frage(s);
    }

    function frage(s) {
        auftragNr++;
        if (runde.art === "maumau") return antwort(MaumauSpieler.zug(s, Math.random));
        // Springt die Uhr zurück, bleibt es bei der festen Zeit.
        const ms = Math.max(100, Math.min(0, zugzeit.beginn - Date.now()) + zugzeit.interval - 250);
        aufsicht.interval = ms + 3000;
        aufsicht.restart();
        kanal.sendMessage(1, Gegner.zeile(auftragNr, Math.round(ms), Math.floor(Math.random() * 4294967296), s));
    }

    function antwort(text) {
        aufsicht.stop();
        if (!tisch.antworte(text)) return nochmal();
        versuche = 0;
        const s = tisch.auftrag();
        if (s) frage(s);                // der Zug geht noch weiter, z. B. nach dem Ziehen
        else if (faellig) zeigeZug();
    }

    function nochmal() {
        if (versuche++ < 1) return frage(tisch.auftrag());
        aufsicht.stop();
        ausgefallen = true;
    }

    function zeigeZug() {
        zieht = false;
        if (tisch.uebernimm()) nachHandlung();
    }

    // Späte Antworten tragen eine alte Nummer.
    function verfalle() {
        zieht = false;
        auftragNr++;
        zugzeit.stop();
        aufsicht.stop();
    }

    Timer {
        id: zugzeit
        property double beginn: 0
        onTriggered: {
            zustand.faellig = true;
            if (!zustand.tisch.auftrag()) zustand.zeigeZug();
        }
    }

    Timer {
        id: aufsicht
        onTriggered: {
            if (zustand.versuche < 1) kanal.sendMessage(5, "hängt");
            zustand.nochmal();
        }
    }

    // ---------- Hintergrundprogramm ----------

    AppLoad {
        id: kanal
        applicationID: "remarcards"
        onMessageReceived: (typ, inhalt) => {
            if (typ === 100) {
                zustand.tasten = parseInt(inhalt);
                zustand.verbinde();
            } else if (typ === 101) {
                const a = Gegner.lies(inhalt);
                if (aufsicht.running && a && a.nr === zustand.auftragNr) zustand.antwort(a.handlung);
            } else if (typ === 104) {
                if (inhalt !== "neu") zustand.ausgefallen = true;
                else if (aufsicht.running) zustand.nochmal();
            } else if (typ === 102) {
                const name = inhalt.split("\n")[0], neu = Object.assign({}, zustand.ungesichert);
                delete neu[name];
                if (name !== inhalt) neu[name] = true;
                zustand.ungesichert = neu;
            } else if (typ === 103) {
                zustand.empfangeTeil(inhalt);
            } else if (typ === 105) {
                zustand.weggelegt(inhalt);
            }
        }
    }

    Timer {
        interval: 10000
        running: !zustand.bereit
        onTriggered: zustand.stumm = true
    }

    // "bereit" kann mehrfach kommen.
    function verbinde() {
        if (verbunden) return;
        verbunden = true;
        lade("stand", text => {
            const gelesen = lies(text);
            if (gelesen && gelesen.fassung === 1) stand = {
                fassung: 1,
                wahl: gelesen.wahl !== null && typeof gelesen.wahl === "object" ? gelesen.wahl : {},
                lektionen: Array.isArray(gelesen.lektionen) ? gelesen.lektionen : [],
                sprache: gelesen.sprache === "en" ? "en" : "de"      // Stände von früher sind deutsch
            };
            Sprache.setze(stand.sprache);
        });
        lade("runde", text => {
            const gelesen = Runde.gueltig(lies(text));
            if (text && !gelesen) speichere("runde-unlesbar", text);    // sonst überschreibt es das zweite Speichern
            runde = gelesen;
            zeige();
            stumm = false;
            bereit = true;
        });
    }

    function lies(text) {
        try {
            return JSON.parse(text);
        } catch (fehler) {
            return null;
        }
    }

    // fertig(text) oder fertig(null), wenn es die Datei nicht gibt oder sie unlesbar ist
    function lade(name, fertig) {
        if (wartende[name]) {
            wartende[name].fertig.push(fertig);
            return;
        }
        wartende[name] = { teile: [], fertig: [fertig] };
        kanal.sendMessage(3, name);
    }

    function empfangeTeil(inhalt) {
        const a = inhalt.indexOf("\n"), b = inhalt.indexOf("\n", a + 1), c = inhalt.indexOf("\n", b + 1);
        const name = inhalt.slice(0, a), w = wartende[name];
        const teil = Number(inhalt.slice(a + 1, b)), von = Number(inhalt.slice(b + 1, c));
        if (!w) return;
        w.teile.push(inhalt.slice(c + 1));
        if (teil < von - 1) return;
        delete wartende[name];
        w.fertig.forEach(f => f(von > 0 ? w.teile.join("") : null));
    }

    // In Teilen von höchstens 8000 Zeichen
    function speichere(name, text) {
        const von = Math.ceil(text.length / 8000) || 1;
        for (let i = 0; i < von; i++)
            kanal.sendMessage(2, name + "\n" + i + "\n" + von + "\n" + text.slice(i * 8000, (i + 1) * 8000));
    }
}
