// Englisch: Jeder sichtbare deutsche Text hat eine Übersetzung.
"use strict";
const test = require("node:test");
const { strictEqual, deepStrictEqual, ok } = require("node:assert");
const fs = require("node:fs"), path = require("node:path");
const { lade, ladeDaten } = require("./lade.js");
const Sprache = lade("sprache"), Spiele = lade("spiele"), WORTE = ladeDaten("englisch").WORTE;
const APP = path.join(__dirname, "..", "app");
const en = text => { Sprache.setze("en"); const t = Sprache.t(text); Sprache.setze("de"); return t; };

// Gleich in beiden Sprachen
const GLEICH = ["reMarcards", "Mau-Mau", "Mau", "Skat", "Grand", "Null", "Hand", "Ouvert", "Schneider", "Re", "Kontra", "Deutsch", "English", "Computer",
  "Anna", "Ben", "Carl", "Dora", "Re +1", "Kontra +1", "Kontra +2"];
// Anfänge zusammengesetzter Texte (siehe unten) und Namen von Seiten
const BAUSTEIN = /( · | \+|\.qml|^(Stiche|Spiel|Reiz|Augen|Ja|Re|Kontra|Spieler|Computer) )$|^(Zug|Sechs|Doko)$/;
const kennt = t => t in WORTE || GLEICH.includes(t) || !/[A-Za-zäöüß]{2}/.test(t) || en(t) !== t;

test("Alle Texte der Lektionen", () => {
  const fehlt = [];
  const pruefe = t => { if (typeof t === "string" && !kennt(t)) fehlt.push(t); };
  for (const r of ladeDaten("lektionen_alle").REITER) {
    pruefe(r.name);
    for (const l of r.lektionen) {
      pruefe(l.titel);
      for (const s of l.schritte) {
        [s.text, s.hinweis, s.fuss].concat(s.antworten || [], s.nach || [], (s.wahl || []).map(w => w.text)).forEach(pruefe);
        [s.lage, s.danach].concat(s.folge || []).filter(x => x).forEach(x => {
          (x.reihen || []).forEach(y => pruefe(y.text));
          (x.stich || []).forEach(y => pruefe(y.name));
        });
      }
    }
  }
  deepStrictEqual(fehlt, []);
});

test("Feste Texte der Seiten und Schalter", () => {
  const fehlt = [];
  for (const d of fs.readdirSync(path.join(APP, "ui")).filter(d => d.endsWith(".qml") && !["SeiteProbe.qml", "Deckfeld.qml"].includes(d)))
    for (const zeile of fs.readFileSync(path.join(APP, "ui", d), "utf8").split("\n").filter(z => !/^\s*(\/\/|import )|objectName|gehe\(|setSource/.test(z)))
      for (const m of zeile.replace(/\/\/ .*$/, "").matchAll(/"([^"]*)"/g))
        if (/^[A-ZÄÖÜ][a-zäöüß]/.test(m[1]) && !/^(Lektion|Seite|Ende)([A-Z]\w+)?$/.test(m[1]) && !kennt(m[1]) && !BAUSTEIN.test(m[1])) fehlt.push(d + ": " + m[1]);
  for (const art in Spiele.SPIELE) for (const t of Object.values(Spiele.SPIELE[art].schalter || {}).concat(Spiele.SPIELE[art].name)) if (!kennt(t)) fehlt.push(t);
  deepStrictEqual(fehlt, []);
});

test("Zusammengesetzte Texte", () => {
  for (const [de, soll] of [
    ["Spieler 1 gewinnt · 3", "Player 1 wins · 3"], ["Spieler 2 gewinnt die Partie", "Player 2 wins the match"], ["Skat · Spiel 3 von 6", "Skat · Game 3 of 6"],
    ["mit 2, Spiel 3, Schneider 4, angesagt 5", "with 2, Game 3, Schneider 4, announced 5"], ["Reiz 20: überreizt", "Bid 20: overbid"],
    ["höchstens 40, Reiz 45", "at most 40, Bid 45"], ["verloren, doppelt: 2 × 30", "lost, doubled: 2 × 30"], ["Reiz 18 · Hand · Schwarz angesagt", "Bid 18 · Hand · Schwarz announced"],
    ["Unter 90, 60, schwarz: Kontra", "Under 90, 60, schwarz: Kontra"], ["Fuchs: Re 1, Kontra 2", "Fox: Re 1, Kontra 2"], ["Abgesagt: keine 90", "Bid: no 90"],
    ["120 gegen keine 90", "120 against no 90"], ["Re und Kontra", "Re and Kontra"], ["Hochzeit · Computer 2 allein", "Marriage · Computer 2 alone"],
    ["Augen 70 : 50", "Card points 70 : 50"], ["Spieler 1   3 : 2   Computer", "Player 1   3 : 2   Computer"], ["zu · Spieler 2", "closed · Player 2"],
    ["Spieler 1 · Spieler 2\nComputer", "Player 1 · Player 2\nComputer"], ["Re, keine 60", "Re, no 60"], ["1 von 4", "1 of 4"]
  ]) strictEqual(en(de), soll);
  strictEqual(Sprache.t("Weiter"), "Weiter");
});

test("Kartenbilder", () => {
  strictEqual(Sprache.bild("kB"), "kB");
  Sprache.setze("en");
  for (const [k, soll] of [["kB", "kJ"], ["oD", "oQ"], ["hK", "hK"], ["x", "x"]]) strictEqual(Sprache.bild(k), soll);
  Sprache.setze("de");
  for (const f of "kpho") for (const w of "JQ") for (const o of ["", "klein/"]) ok(fs.existsSync(path.join(APP, "karten", o + f + w + ".png")));
});
