"use strict";
// Computergegner Doppelkopf: gleiche Regeln wie doko.js, Löser und Welten gegen Aufzählung, Zeiten.
// Das Turnier der Stufen steht in doko_turnier.test.js.
const test = require("node:test");
const { deepStrictEqual, strictEqual, ok } = require("node:assert");
const { spawnSync } = require("node:child_process");
const { hilfe, Spiele, Protokoll, echt, zufallAus, gib, REGELN, tue, zieh } = require("./doko_hilfe.js");

let programm, pruefprogramm;
test.before(() => {
  programm = hilfe.baue(["doko"]);
  pruefprogramm = hilfe.baue(["doko"], ["-DDOKO_PRUEFEN"]);
});

test("C und JavaScript erlauben in 20.000 Stellungen dasselbe", () => {
  const zufall = zufallAus(1), sichten = [];
  for (let stellungen = 0, lauf = 0; stellungen < 20000; lauf++) {
    for (let z = gib(zufall, lauf % 4, REGELN(lauf)); z.phase !== "ende"; z = zieh(z, zufall), stellungen++) {
      sichten.push(Spiele.sicht(z, z.amZug), Spiele.sicht(z, (z.amZug + 1 + stellungen % 3) % 4));
      if (stellungen % 7 === 0) sichten.push(Spiele.sicht(z, -1));
    }
  }
  const antworten = hilfe.alleRegeln(programm, sichten);
  strictEqual(antworten.length, sichten.length);
  sichten.forEach((s, i) => deepStrictEqual(antworten[i].sort(), echt(s.erlaubt).sort(), JSON.stringify(s)));
});

test("Abrechnung in C gleich JavaScript", () => {
  const zufall = zufallAus(2), sichten = [], punkte = [];
  for (let lauf = 0; lauf < 3000; lauf++) {
    let z = gib(zufall, lauf % 4, REGELN(lauf));
    while (z.phase !== "ende") z = zieh(z, zufall);
    sichten.push(Spiele.sicht(z, 0));
    punkte.push(echt(Spiele.ergebnis(z).punkte).join());
  }
  const ein = sichten.map((s, i) => Protokoll.zeile(i, 60000, 1, Object.assign(echt(s), { probe: "abrechnung" }))).join("\n") + "\n";
  const lauf = spawnSync(pruefprogramm, [], { input: ein, encoding: "utf8", maxBuffer: 1 << 26 });
  const zeilen = lauf.stdout.split("\n").slice(0, -1);
  strictEqual(zeilen.length, punkte.length);
  zeilen.forEach((z, i) => strictEqual(z.split(" ")[2], punkte[i], JSON.stringify(sichten[i])));
});

async function probe(auftrag) {
  const g = hilfe.starte(pruefprogramm);
  const antwort = await g.zug(Object.assign({ art: "doko" }, auftrag), { ms: 60000, saat: 5 });
  g.ende();
  return antwort.split(" ").map(Number);
}

test("Löser im Endspiel gegen vollständige Suche, auch mit winziger Tabelle", async () => {
  for (const tabelle of [16, 2]) {
    const [fehler, mitten, solo] = await probe({ probe: "loeser", n: 20000, tabelle });
    strictEqual(fehler, 0, "Tabelle 2^" + tabelle);
    ok(mitten > 5000 && solo > 3000, `${mitten} mitten im Stich, ${solo} Soli`);
  }
});

test("Ziehen der Welten gegen vollständige Aufzählung", async () => {
  const [fehler, luecken, angesagt, verteilt, abweichung] = await probe({ probe: "welten", n: 2000 });
  strictEqual(fehler, 0);
  ok(luecken > 500 && angesagt > 200 && verteilt > 20, `${luecken} Lücken, ${angesagt} Ansagen, ${verteilt} auf Gleichverteilung geprüft`);
  ok(abweichung < 50, "Gleichverteilung: " + abweichung / 10 + " Standardabweichungen");
});

test("Handformel: das Blatt aus spiele/doko.md als Kontra", async () => {
  deepStrictEqual(await probe({ probe: "hand", blatt: "hZ,pD,pB,hB,oB,oK,oZ,kZ,k9,pK,p9,hA".split(",") }), [110.3]);
});

const STUFEN = ["leicht", "mittel", "stark"];

test("Ganze Spiele aus lauter Computern: jede Antwort erlaubt, Zeiten eingehalten", async () => {
  const g = hilfe.starte(programm), zufall = zufallAus(3), gesehen = { ansage: 0, solo: 0, hochzeit: 0 };
  let laengste = 0, vorbehalt = 0;
  for (let lauf = 0; lauf < 12; lauf++) {
    let z = gib(zufall, lauf % 4, REGELN(lauf));
    while (z.phase !== "ende") {
      const p = z.amZug, sicht = Object.assign(echt(Spiele.sicht(z, p)), { stufe: STUFEN[(p + lauf) % 3] });
      const start = Date.now();
      const h = await g.zug(sicht, { ms: 60, saat: lauf * 100 + z.verlauf.length });
      const dauer = Date.now() - start;
      if (z.phase === "vorbehalt") vorbehalt = Math.max(vorbehalt, dauer);
      else laengste = Math.max(laengste, dauer);
      gesehen.ansage += h.startsWith("sage ");
      z = tue(z, p, h);
    }
    gesehen.solo += z.allein >= 0;
    gesehen.hochzeit += z.hochzeit >= 0;
  }
  // Stark mit der wirklichen Bedenkzeit, am Anfang eines Spiels
  let z = gib(zufall, 3, {});
  for (let i = 0; i < 4; i++) z = tue(z, z.amZug, "gesund");
  for (let i = 0; i < 6; i++) {
    const start = Date.now();
    const h = await g.zug(Object.assign(echt(Spiele.sicht(z, z.amZug)), { stufe: "stark" }), { ms: 800, saat: i });
    ok(Date.now() - start < 1100, "stark braucht " + (Date.now() - start) + " ms");
    z = tue(z, z.amZug, h);
  }
  g.ende();
  ok(laengste < 400, "längster Zug bei 60 ms Bedenkzeit: " + laengste);
  ok(vorbehalt < 600, "längster Vorbehalt: " + vorbehalt);
  ok(gesehen.ansage > 0 && gesehen.hochzeit > 0, JSON.stringify(gesehen));
});

test("Gleiche Sicht und gleiche Saat: gleiche Antwort", async () => {
  const g = hilfe.starte(programm), zufall = zufallAus(4);
  let z = gib(zufall, 0, {});
  for (let i = 0; i < 4; i++) z = tue(z, z.amZug, "gesund");
  while (z.gewinner.length < 8) {
    const sicht = Object.assign(echt(Spiele.sicht(z, z.amZug)), { stufe: "stark", welten: 100 });
    const a = await g.zug(sicht, { saat: 9 }), b = await g.zug(sicht, { saat: 9 });
    strictEqual(a, b);
    z = tue(z, z.amZug, a);
  }
  g.ende();
});
