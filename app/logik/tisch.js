.pragma library
.import "spiele.js" as Spiele

// Kennt als Einziger den ganzen Zustand und gibt ihn nicht heraus.
// spiel: {karten: "kAhB…", geber, handlungen: ["0 trumpf k", …]}; plaetze: [{name} = Mensch | {stufe} = Computer].
function neu(art, spiel, plaetze, regeln) {
    const S = Spiele.SPIELE[art], n = plaetze.length, handlungen = [];
    const menschen = plaetze.map((p, i) => i).filter(mensch);
    const einziger = menschen.length === 1 ? menschen[0] : -1;      // sein Blatt liegt immer offen
    let z = Spiele.neu(art, spiel.karten.match(/../g), spiel.geber, regeln, n);
    let offen = -1;             // wessen Blatt zu sehen ist
    let gerufen = false;        // er sieht außer der Reihe hinein
    let ruht = false;           // die Computer warten
    let geplant = null;         // {platz, texte}: Zug des Computers, der noch nicht auf dem Tisch liegt
    let gesehen = plaetze.map(() => 0);     // je Platz: Länge des Verlaufs nach seinem letzten Zug
    let zuletzt = -1;

    function mensch(p) { return p >= 0 && plaetze[p].stufe === undefined; }
    function amTisch() { return S.phasen[z.phase] === "offen"; }
    function mitten(text) { return (S.mitten || []).indexOf(text.split(" ")[0]) >= 0; }

    // Alles oder nichts; null, wenn etwas davon nicht erlaubt ist
    function nach(von, p, texte) {
        if (!(p >= 0 && p < n)) return null;        // nur aus einer beschädigten Datei
        return texte.reduce((a, t) => a && Spiele.handle(a, p, t), von);
    }

    function tue(p, texte) {
        const neu = nach(z, p, texte);
        if (!neu || !texte.length) return false;
        z = neu;
        texte.forEach(t => handlungen.push(p + " " + t));
        if (z.amZug !== p || !mitten(texte[texte.length - 1])) gesehen[p] = z.verlauf.length;
        zuletzt = p;
        return true;
    }

    // Im letzten Stich hat niemand eine Wahl, den legt schluss().
    function nurNochSchluss() {
        if (!S.schluss || z.amZug < 0) return false;
        const alle = typeof S.stichzahl === "function" ? S.stichzahl(z) : S.stichzahl;
        return z.gewinner.length === alle - 1 && z.stich.length >= (S.schluss === "antwort" ? 1 : 0);
    }

    // Wer als Nächster handeln muss. Bei der Einsicht (Skat) laufen Menschen und Computer nebeneinander her.
    function naechster(vonMenschen) {
        if (nurNochSchluss()) return -1;
        if (z.phase !== "einsicht") return mensch(z.amZug) === vonMenschen ? z.amZug : -1;
        for (let i = 1; i <= n; i++) {
            const p = (z.geber + i) % n;
            if (mensch(p) === vonMenschen && Spiele.sicht(z, p).erlaubt.length) return p;
        }
        return -1;
    }

    function wartetAuf() {
        const p = S.verdeckt && einziger < 0 && !amTisch() ? naechster(true) : -1;
        return p === offen ? -1 : p;
    }

    function schliesse() {
        offen = einziger;
        gerufen = false;
    }

    // Zustand, in dem der Computer weiterrechnet; verfällt, wenn sein Plan nicht mehr geht
    function schatten() {
        const s = geplant && nach(z, geplant.platz, geplant.texte);
        if (geplant && !s) geplant = null;
        return s || z;
    }

    function fertigGeplant() {
        const s = schatten();
        return geplant !== null && (s.amZug !== geplant.platz || !mitten(geplant.texte[geplant.texte.length - 1]));
    }

    function auftrag() {
        const p = ruht || fertigGeplant() ? -1 : geplant ? geplant.platz : naechster(false);
        return p < 0 ? null : Object.assign(Spiele.sicht(schatten(), p), { stufe: plaetze[p].stufe });
    }

    function oeffneFuer(p) {
        offen = p;
        gerufen = true;
        ruht = true;
        geplant = null;
        return true;
    }

    // Bricht beim ersten Ungültigen ab: ein beschädigter Rest fällt weg.
    const heil = spiel.handlungen.every(h => tue(Number(h[0]), [h.slice(2)]));
    if (S.verdeckt && z.phase === "einsicht" && einziger >= 0) tue(einziger, ["gesehen"]);
    schliesse();

    return {
        heil: heil,
        nurNochSchluss: nurNochSchluss,
        wartetAuf: wartetAuf,

        sicht() {
            const s = Spiele.sicht(z, S.verdeckt ? offen : -1);
            if (nurNochSchluss()) s.erlaubt = [];
            else if (amTisch()) s.erlaubt = mensch(z.amZug) ? Spiele.sicht(z, z.amZug).erlaubt : [];
            let p = offen >= 0 ? offen : wartetAuf();
            for (let i = 0; p < 0; i++) {       // sonst für den nächsten Menschen in Platzfolge
                const q = ((z.amZug < 0 ? zuletzt + 1 : z.amZug) + i) % n;
                if (mensch(q)) p = q;
            }
            s.neuAb = Math.max(0, gesehen[p] - s.vorher);
            return s;
        },

        deckeAuf() {
            const p = wartetAuf();
            if (p < 0) return false;
            schliesse();
            offen = p;
            ruht = false;
            return true;
        },
        verdecke() {
            schliesse();
            ruht = false;
        },
        ruhe(an) {
            ruht = an;
            geplant = null;
            if (an) schliesse();
        },
        // Beim Reizen in sein Blatt sehen
        zeige(p) {
            return S.verdeckt && einziger < 0 && mensch(p) && amTisch() && oeffneFuer(p);
        },
        // Ansage außer der Reihe. Hängt nie davon ab, ob er etwas sagen darf.
        rufe(p) {
            if (einziger >= 0 || !mensch(p) || !Spiele.sicht(z, -1).zwischenruf) return false;
            oeffneFuer(p);
            if (p === z.amZug) gerufen = ruht = false;
            return true;
        },

        // text oder Liste: alles zusammen oder nichts
        handle(text) {
            const p = amTisch() ? z.amZug : offen;
            if (nurNochSchluss() || !mensch(p) || !tue(p, [].concat(text))) return false;
            const bleibt = !gerufen && !amTisch() && z.amZug === p && !nurNochSchluss();
            if (!bleibt) schliesse();
            ruht = false;
            return true;
        },

        auftrag: auftrag,
        // Merkt sich die Antwort; auf den Tisch kommt der ganze Zug erst mit uebernimm().
        antworte(text) {
            const s = auftrag();
            if (!s || s.erlaubt.indexOf(text) < 0) return false;
            if (!geplant) geplant = { platz: s.platz, texte: [] };
            geplant.texte.push(text);
            return true;
        },
        uebernimm() {
            if (!fertigGeplant()) return false;
            const g = geplant;
            geplant = null;
            return tue(g.platz, g.texte);
        },

        schluss() {
            if (!nurNochSchluss()) return;
            while (z.amZug >= 0) tue(z.amZug, [Spiele.sicht(z, z.amZug).erlaubt.filter(h => h.indexOf("spiele ") === 0)[0]]);
        },
        ergebnis() { return Spiele.ergebnis(z); },
        speicher() { return { karten: spiel.karten, geber: spiel.geber, handlungen: handlungen.slice() }; }
    };
}
