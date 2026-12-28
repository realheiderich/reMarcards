"use strict";
// Tisch mit nachgemachten Spielen: Einsicht, Reizen, Ansage außer der Reihe, Listen, Computerzüge, Schluss.
const test = require("node:test");
const { deepStrictEqual, strictEqual, ok } = require("node:assert");
const { lade } = require("./lade.js");
const Spiele = lade("spiele"), Tisch = lade("tisch");

const gleich = (a, b, was) => deepStrictEqual(JSON.parse(JSON.stringify(a)), b, was);
const MENSCH = { name: "A" }, COMPUTER = { stufe: "mittel" };
const BLATT = ["kA", "kZ", "kK", "pA", "pZ", "pK"];
const grund = (n, geber, mehr) => Object.assign({ phase: "spiel", amZug: (geber + 1) % n, geber, verlauf: [], stich: [], letzter: [], gewinner: [], letzterVon: -1 }, mehr);

// Kleines Skat: Einsicht, ein Gebot, drücken und ansagen zusammen, zwei Stiche mit je drei Karten
Spiele.SPIELE.einsichtig = {
  name: "E", plaetze: [3], verdeckt: true, schluss: "stich", stichzahl: 2, mitten: ["nimm", "druecke"], regeln: {},
  phasen: { einsicht: "allein", reizen: "offen", skat: "allein", druecken: "allein", spiel: "allein" },
  blatt: () => BLATT.slice(),
  neu: (karten, geber) => grund(3, geber, { phase: "einsicht", hand: [0, 1, 2].map(p => karten.slice(p * 2, p * 2 + 2)), gesehen: [false, false, false] }),
  erlaubt(s) {
    if (s.phase === "einsicht") return s.platz >= 0 && !s.gesehen[s.platz] ? ["gesehen"] : [];
    if (s.platz !== s.amZug || s.amZug < 0) return [];
    if (s.phase === "reizen") return ["reize", "passe"];
    if (s.phase === "skat") return ["nimm"];
    if (s.phase === "druecken") return s.gedrueckt ? ["sage k"] : ["druecke"];
    return s.hand.map(k => "spiele " + k).concat("gibauf");
  },
  handle(z, p, t) {
    z.verlauf.push(p + " " + t);
    if (t === "gesehen") {
      z.gesehen[p] = true;
      const offen = [1, 2, 3].map(i => (z.geber + i) % 3).filter(q => !z.gesehen[q]);
      z.amZug = offen.length ? offen[0] : (z.geber + 1) % 3;
      if (!offen.length) z.phase = "reizen";
    } else if (t === "reize") z.phase = "skat";
    else if (t === "passe") z.amZug = (p + 1) % 3;
    else if (t === "nimm") z.phase = "druecken";
    else if (t === "druecke") z.gedrueckt = true;
    else if (t === "sage k") { z.phase = "spiel"; z.amZug = (z.geber + 1) % 3; }
    else {
      z.hand[p] = z.hand[p].filter(k => k !== t.slice(7));
      z.stich.push(t.slice(7));
      z.amZug = (p + 1) % 3;
      if (z.stich.length < 3) return;
      z.letzter = z.stich; z.stich = []; z.gewinner.push(z.amZug);
      if (z.gewinner.length === 2) { z.phase = "ende"; z.amZug = -1; }
    }
  },
  sicht: (z, p) => ({ gesehen: z.gesehen, gedrueckt: !!z.gedrueckt, stich: z.stich, letzter: z.letzter, gewinner: z.gewinner, hand: p < 0 ? [] : z.hand[p] }),
  ergebnis: z => z.phase === "ende" ? { sieger: [], punkte: [0, 0, 0], rechnung: [] } : null
};
// Zu zweit: "sage" jeder jederzeit; schluss() legt nur die Antwort
Spiele.SPIELE.rufend = {
  name: "R", plaetze: [2], verdeckt: true, schluss: "antwort", stichzahl: z => z.gewinner.length + Math.ceil((z.hand[0].length + z.hand[1].length + z.stich.length) / 2),
  mitten: ["sage"], phasen: { spiel: "allein" }, regeln: {},
  blatt: () => BLATT.slice(),
  neu: (karten, geber) => grund(2, geber, { hand: [karten.slice(0, 3), karten.slice(3)], gesagt: [false, false] }),
  erlaubt: s => s.platz < 0 || s.amZug < 0 ? [] : (s.platz === s.amZug ? s.hand.map(k => "spiele " + k) : []).concat(s.gesagt[s.platz] || !s.zahl[0] ? [] : "sage"),
  zwischenruf: s => s.phase === "spiel",
  handle(z, p, t) {
    z.verlauf.push(p + " " + t);
    if (t === "sage") { z.gesagt[p] = true; return; }
    z.hand[p] = z.hand[p].filter(k => k !== t.slice(7));
    z.stich.push(t.slice(7));
    z.amZug = 1 - p;
    if (z.stich.length < 2) return;
    z.letzter = z.stich; z.stich = []; z.gewinner.push(z.amZug = p);
    if (z.gewinner.length === 3) { z.phase = "ende"; z.amZug = -1; }
  },
  sicht: (z, p) => ({ gesagt: z.gesagt, zahl: z.hand.map(h => h.length), stich: z.stich, letzter: z.letzter, gewinner: z.gewinner, hand: p < 0 ? [] : z.hand[p] }),
  ergebnis: z => z.phase === "ende" ? { sieger: [], punkte: [0, 0], rechnung: [] } : null
};

const tisch = (art, geber, plaetze, handlungen = []) => Tisch.neu(art, { karten: BLATT.join(""), geber, handlungen }, plaetze, {});
const sieht = t => { const s = t.sicht(); return [s.platz, s.hand.length > 0]; };

test("Einsicht: Menschen nacheinander, der Computer rechnet nebenher und verfällt nicht", () => {
  const t = tisch("einsichtig", 0, [MENSCH, COMPUTER, MENSCH]);
  strictEqual(t.sicht().amZug, 1);
  strictEqual(t.wartetAuf(), 2, "nennt den nächsten Menschen, obwohl ein Computer dran ist");
  gleich([t.auftrag().platz, t.auftrag().stufe], [1, "mittel"]);
  strictEqual(t.handle("gesehen"), false, "ohne offenes Blatt nichts");
  ok(t.deckeAuf());
  gleich(sieht(t), [2, true]);
  ok(t.antworte("gesehen"));
  strictEqual(t.auftrag(), null);
  ok(t.handle("gesehen"));
  gleich(sieht(t), [-1, false], "danach zu");
  strictEqual(t.wartetAuf(), 0);
  t.deckeAuf();
  ok(t.uebernimm());
  strictEqual(t.sicht().platz, 0, "der Computer deckt kein fremdes Blatt zu");
  ok(t.handle("gesehen"));
  strictEqual(t.sicht().phase, "reizen");
});

test("Ein Mensch: Einsicht von selbst, Blatt immer offen", () => {
  const t = tisch("einsichtig", 0, [MENSCH, COMPUTER, COMPUTER]);
  gleich(t.speicher().handlungen, ["0 gesehen"]);
  for (const f of [() => {}, () => t.verdecke(), () => t.ruhe(true), () => t.ruhe(false), () => t.zeige(0)]) {
    f();
    gleich([sieht(t), t.wartetAuf()], [[0, true], -1]);
  }
  ok(tisch("einsichtig", 0, [MENSCH, COMPUTER, COMPUTER], ["0 gesehen"]).heil);
});

test("Reizen am Tisch, Blick ins Blatt, danach Aufnehmen, Drücken und Ansagen", () => {
  const t = tisch("einsichtig", 0, [MENSCH, MENSCH, COMPUTER], ["0 gesehen", "1 gesehen", "2 gesehen"]);
  gleich([t.sicht().phase, t.wartetAuf(), sieht(t), Array.from(t.sicht().erlaubt)], ["reizen", -1, [-1, false], ["reize", "passe"]]);
  strictEqual(t.zeige(2), false, "kein Computerblatt");
  t.ruhe(true);
  ok(t.zeige(0));
  gleich([sieht(t), Array.from(t.sicht().erlaubt)], [[0, true], ["reize", "passe"]]);
  t.verdecke();
  gleich(sieht(t), [-1, false]);
  ok(t.handle("passe"));
  gleich([t.auftrag().platz, Array.from(t.sicht().erlaubt)], [2, []], "Gebote des Computers stehen nicht auf dem Tisch");
  strictEqual(t.handle("passe"), false, "nie für einen Computer");
  // Der Computer spielt allein: aufnehmen, drücken, ansagen sind ein Zug.
  ok(t.antworte("reize") && t.uebernimm());
  for (const h of ["nimm", "druecke"]) { ok(t.antworte(h)); strictEqual(t.uebernimm(), false); }
  strictEqual(t.sicht().phase, "skat", "noch liegt nichts auf dem Tisch");
  strictEqual(t.speicher().handlungen.length, 5);
  strictEqual(t.antworte("sage p"), false);
  ok(t.antworte("sage k") && !t.auftrag() && t.uebernimm());
  strictEqual(t.sicht().phase, "spiel");
  strictEqual(t.wartetAuf(), 1);
});

test("Listen: alles oder nichts; der Alleinspieler behält das Tablet, wenn er ausspielt", () => {
  const t = tisch("einsichtig", 0, [MENSCH, MENSCH, MENSCH], ["1 gesehen", "2 gesehen", "0 gesehen", "1 reize"]);
  t.deckeAuf();
  ok(t.handle("nimm"));
  strictEqual(t.sicht().platz, 1, "offen: er ist gleich wieder dran");
  strictEqual(t.handle(["druecke", "sage p"]), false);
  strictEqual(t.speicher().handlungen.length, 5);
  strictEqual(t.sicht().gedrueckt, false);
  ok(t.handle(["druecke", "sage k"]));
  gleich(t.speicher().handlungen.slice(-2), ["1 druecke", "1 sage k"]);
  strictEqual(t.sicht().platz, 1);
  ok(t.handle("spiele pZ") === false && t.handle("spiele kK"));
  gleich([t.sicht().platz, t.wartetAuf()], [-1, 2]);
});

test("Letzter Stich: niemand wartet, schluss() spielt nur Karten; auch halb gespeichert", () => {
  const bis = ["1 gesehen", "2 gesehen", "0 gesehen", "1 reize", "1 nimm", "1 druecke", "1 sage k", "1 spiele kK", "2 spiele pZ", "0 spiele kA"];
  for (const mehr of [[], ["1 spiele pA"]]) {
    const t = tisch("einsichtig", 0, [MENSCH, MENSCH, COMPUTER], bis.concat(mehr));
    ok(t.heil && t.nurNochSchluss());
    gleich([t.wartetAuf(), t.auftrag(), Array.from(t.sicht().erlaubt), t.deckeAuf(), t.handle("spiele pA")], [-1, null, [], false, false]);
    t.schluss();
    ok(t.ergebnis());
    strictEqual(t.speicher().handlungen.length, 13);
  }
});

test("Ansage außer der Reihe", () => {
  const t = tisch("rufend", 0, [MENSCH, MENSCH]);
  strictEqual(t.wartetAuf(), 1);
  t.deckeAuf();
  t.ruhe(true);
  gleich([sieht(t), t.wartetAuf()], [[-1, false], 1], "erst decken");
  ok(t.rufe(0));
  gleich([sieht(t), t.wartetAuf(), Array.from(t.sicht().erlaubt)], [[0, true], 1, ["sage"]]);
  strictEqual(t.handle("spiele kA"), false);
  ok(t.handle("sage"));
  gleich([sieht(t), t.wartetAuf()], [[-1, false], 1]);
  ok(t.rufe(0), "auch wer nichts mehr sagen darf, darf nachsehen");
  t.verdecke();
  ok(t.rufe(1));
  ok(t.handle("sage"));
  strictEqual(t.sicht().platz, 1, "er ist selbst dran: bleibt offen");
  ok(t.handle("spiele pA"));
  gleich([sieht(t), t.wartetAuf()], [[-1, false], 0]);
});

test("Ruhe hält den Computer an, sein Plan verfällt", () => {
  const t = tisch("rufend", 0, [MENSCH, COMPUTER]);
  ok(t.antworte("sage"));
  gleich([t.auftrag().gesagt, t.sicht().gesagt], [[false, true], [false, false]]);
  t.ruhe(true);
  strictEqual(t.auftrag(), null);
  strictEqual(t.antworte("spiele pA"), false);
  strictEqual(t.uebernimm(), false);
  ok(t.handle("sage"));
  gleich(t.auftrag().gesagt, [true, false], "die Ansage beendet die Ruhe, neu gerechnet wird mit ihr");
  ok(t.antworte("sage") && t.antworte("spiele pA") && t.uebernimm());
  gleich(t.speicher().handlungen, ["0 sage", "1 sage", "1 spiele pA"]);
});

test("Nur die Antwort im letzten Stich spielt der Tisch", () => {
  const t = tisch("rufend", 0, [MENSCH, MENSCH], ["1 spiele pA", "0 spiele kA", "0 spiele kZ", "1 spiele pZ"]);
  ok(!t.nurNochSchluss());
  strictEqual(t.wartetAuf(), 1, "wer ausspielt, wählt noch");
  t.deckeAuf();
  ok(t.handle("spiele pK"));
  ok(t.nurNochSchluss());
  t.schluss();
  ok(t.ergebnis());
});

test("neuAb: seit dem letzten eigenen Zug, gedeckt für den Nächsten", () => {
  const t = tisch("rufend", 0, [MENSCH, MENSCH]);
  strictEqual(t.sicht().neuAb, 0);
  t.deckeAuf();
  t.handle("sage");
  strictEqual(t.sicht().neuAb, 0, "der Zug ist noch nicht vorbei");
  t.handle("spiele pA");
  strictEqual(t.sicht().neuAb, 0, "gedeckt für Platz 0, der alles noch nicht kennt");
  t.deckeAuf();
  t.handle("spiele kA");      // macht den Stich und ist gleich wieder dran
  strictEqual(t.sicht().neuAb, 3);
  t.handle("spiele kZ");
  strictEqual(t.sicht().neuAb, 2, "jetzt für Platz 1");
  // Ist ein Computer dran, zählt der nächste Mensch in Platzfolge.
  const c = tisch("einsichtig", 0, [MENSCH, MENSCH, COMPUTER], ["1 gesehen", "2 gesehen", "0 gesehen", "1 passe"]);
  strictEqual(c.sicht().amZug, 2);
  strictEqual(c.sicht().neuAb, 3);
});

test("Beschädigte Datei mit einem Platz, den es nicht gibt: Der Rest fällt weg, statt den Start zu verhindern", () => {
  const karten = Array.from(Spiele.SPIELE.maumau.blatt()).join("");
  for (const h of ["7 weiter", "2 ziehe", "-1 weiter", "", "x"]) {
    const t = Tisch.neu("maumau", { karten, geber: 1, handlungen: ["0 ziehe", h, "0 weiter"] }, [MENSCH, MENSCH], { siebenWeiter: true, bubeAufBube: false });
    ok(!t.heil);
    gleich([t.speicher().handlungen, t.wartetAuf()], [["0 ziehe"], 0]);
  }
});

test("Mau-Mau zu viert, zwei Computer: sofort gedeckt, Neustart gedeckt", () => {
  const R = { siebenWeiter: true, bubeAufBube: false }, plaetze = [MENSCH, { stufe: "computer" }, MENSCH, { stufe: "computer" }];
  let t = Tisch.neu("maumau", { karten: Array.from(Spiele.SPIELE.maumau.blatt()).join(""), geber: 3, handlungen: [] }, plaetze, R);
  t.deckeAuf();
  ok(t.handle("ziehe"));
  strictEqual(t.sicht().platz, 0);
  t = Tisch.neu("maumau", t.speicher(), plaetze, R);
  gleich([t.sicht().platz, t.sicht().hand.length, t.sicht().neu.length, t.wartetAuf()], [-1, 0, 0, 0]);
  t.deckeAuf();
  ok(t.handle("weiter"));
  gleich([t.sicht().platz, t.sicht().amZug, t.wartetAuf()], [-1, 1, -1]);
  ok(t.antworte("ziehe") && t.auftrag().phase === "gezogen" && t.antworte("weiter") && t.uebernimm());
  strictEqual(t.wartetAuf(), 2);
});
