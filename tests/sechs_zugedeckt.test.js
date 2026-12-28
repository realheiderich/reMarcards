"use strict";
const test = require("node:test");
const hilfe = require("./gegner_hilfe.js");
const loeser = require("./sechs_loeser.js");

test("Löser gegen vollständige Suche bei zugedecktem Talon", () => loeser.pruefe(hilfe.baue(["sechs"]), true));
