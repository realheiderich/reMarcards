"use strict";
const test = require("node:test");
const { deepStrictEqual, ok } = require("node:assert");
const fs = require("node:fs"), path = require("node:path");
const APP = path.join(__dirname, "..", "app");
const lies = d => fs.readFileSync(path.join(APP, d), "utf8");
const ui = fs.readdirSync(path.join(APP, "ui")).filter(d => d.endsWith(".qml"));
const logik = fs.readdirSync(path.join(APP, "logik"));

test("Nur Zustand.qml kommt an den ganzen Spielzustand", () => {
  deepStrictEqual(ui.filter(d => /logik\/(tisch|spiele|runde)\.js/.test(lies("ui/" + d))), ["Zustand.qml"]);
  deepStrictEqual(ui.filter(d => d !== "Zustand.qml" && /zustand\.tisch|runde\.spiel\.(karten|handlungen)/.test(lies("ui/" + d))), []);
});

test("Regeln kennen weder Uhr noch Zufall", () => {
  for (const d of logik) {
    const t = lies("logik/" + d);
    ok(t.startsWith(".pragma library\n"), d);
    ok(!/\bDate\b|Math\.random|setTimeout|console/.test(t), d);
  }
});

test("Jede Datei liegt in genau einem Paketverzeichnis", () => {
  const drin = ["application.qrc", "probe.qrc"].flatMap(q => Array.from(lies(q).matchAll(/<file>(.*?)<\/file>/g), m => m[1])).sort();
  const alle = ["ui", "logik", "daten", "karten"].flatMap(o => fs.readdirSync(path.join(APP, o), { recursive: true }).map(d => o + "/" + d))
    .filter(d => /\.(qml|js|png)$/.test(d)).sort();
  deepStrictEqual(drin, alle);
});
