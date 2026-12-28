// Gemeinsame Hilfe für die Tests des Computergegners: übersetzt das Programm "gegner" für den Mac und befragt es.
//
//   const hilfe = require("./gegner_hilfe.js");
//   const programm = hilfe.baue(["sechs"]);              // nur diese Spiele; Schalter: hilfe.baue(["sechs"], ["-DX"])
//   const g = hilfe.starte(programm);
//   await g.zug(sicht, { ms: 1500, saat: 1 });           // → "spiele kD"; sicht.stufe wählt die Stärke
//   await g.regeln(sicht);                               // → ["spiele kD", …]
//   g.ende();
//   hilfe.alleRegeln(programm, sichten);                 // viele Stellungen auf einmal, ohne await
"use strict";
const fs = require("fs");
const path = require("path");
const readline = require("readline");
const { spawn, spawnSync, execFileSync } = require("child_process");
const { lade } = require("./lade.js");

const WURZEL = path.join(__dirname, "..");
const QUELLEN = path.join(WURZEL, "backend", "gegner");
const BAU = path.join(WURZEL, ".werkzeuge", "bau", "gegner");
const ARTEN = ["offizier", "sechs", "skat", "doko"];
const protokoll = lade("gegner");

function baue(arten, schalter = []) {
  fs.mkdirSync(BAU, { recursive: true });
  const name = ["test", ...arten, ...schalter.map(s => s.replace(/\W/g, ""))].join("-");
  const ziel = path.join(BAU, name), neu = ziel + "." + process.pid;
  execFileSync("clang", ["-std=c11", "-O2", "-Wall", "-Wextra", "-Werror", ...schalter,
    ...ARTEN.filter(a => !arten.includes(a)).map(a => "-DOHNE_" + a.toUpperCase()),
    path.join(QUELLEN, "gegner.c"), ...arten.map(a => path.join(QUELLEN, a + ".c")), "-lm", "-o", neu]);
  fs.renameSync(neu, ziel);
  return ziel;
}

const liste = text => text ? text.split(",").map(h => h.replace(/_/g, " ")) : [];

// Immer nur eine Frage zurzeit: eine neue Zeile bricht die laufende Rechnung ab.
function starte(programm) {
  const p = spawn(programm, [], { stdio: ["pipe", "pipe", "inherit"] });
  const wartende = [];
  let nr = 0, tot = null;
  readline.createInterface({ input: p.stdout }).on("line", z => { const w = wartende.shift(); if (w) w.gut(z); });
  p.on("exit", (code, signal) => {
    tot = new Error("gegner beendet: " + (signal || code));
    wartende.splice(0).forEach(w => w.schlecht(tot));
  });
  function frage(zeile) {
    return new Promise((gut, schlecht) => {
      if (tot) return schlecht(tot);
      wartende.push({ gut, schlecht });
      p.stdin.write(zeile + "\n");
    });
  }
  return {
    frage,
    async zug(sicht, { ms = 1000, saat = 1 } = {}) {
      const erwartet = ++nr, antwort = await frage(protokoll.zeile(erwartet, ms, saat, sicht));
      const z = protokoll.lies(antwort);
      if (z && z.nr !== erwartet) throw new Error("falsche Nummer: " + antwort);
      return z && z.handlung;
    },
    async regeln(sicht) {
      const antwort = await frage(protokoll.zeile(++nr, 0, 0, sicht).replace(/^zug (\d+) 0 0/, "regeln $1"));
      return liste(antwort.split(" ")[2]);
    },
    ende() { p.stdin.end(); }
  };
}

function alleRegeln(programm, sichten) {
  const ein = sichten.map((s, i) => protokoll.zeile(i, 0, 0, s).replace(/^zug (\d+) 0 0/, "regeln $1")).join("\n") + "\n";
  const lauf = spawnSync(programm, [], { input: ein, encoding: "utf8", maxBuffer: 1 << 28 });
  if (lauf.status !== 0) throw new Error("gegner beendet: " + (lauf.signal || lauf.status));
  return lauf.stdout.split("\n").slice(0, -1).map(z => liste(z.split(" ")[2]));
}

exports.baue = baue;
exports.starte = starte;
exports.alleRegeln = alleRegeln;
