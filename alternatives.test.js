import assert from "node:assert/strict";
import {
  move,
  alternative,
  progression,
  remember,
  recall,
  applyGroups,
  replacement,
  initial,
  item,
  parse,
  days,
  blank,
  columns,
} from "./model.ts";
const d = structuredClone(initial);
const original = {
  ...move("Movimiento nuevo"),
  g: "Pecho",
  initialKg: 30,
  pair: true,
  sec: 45,
  source: {
    alternative: "Variante",
    progression: "Mantener",
    group: "Pecho",
    sets: "3",
    reps: "8",
    unit: "kg c/u",
    weight: "30",
    rest: "45",
  },
};
const x = item(d, original);
x.rows[0].at = 15;
const before = JSON.stringify(x);
assert.equal(alternative(x), "Variante");
assert.equal(progression(x), "Mantener");
assert.equal(progression({ ...x, progression: "" }), "");
assert.equal(alternative({ ...x, alternative: "-" }), "");
remember(d, { ...move("Váriante"), g: "Espalda" });
const alt = replacement(d, x);
assert.equal(alt.g, "Espalda");
assert.equal(alt.n, 2);
assert.equal(alt.sec, 45);
assert.equal(item(d, alt).rows[0].kg, 0);
assert.equal(JSON.stringify(x), before);
assert.equal(recall(d, "  VARIANTE "), "Espalda");
const row = [
  "Viernes",
  "Prueba",
  "Hombros",
  "Variante",
  "",
  "1",
  "8",
  "60",
  "0",
  "kg",
  "",
];
const sheet = parse(
  columns.join("\t") + "\n" + row.join("\t"),
  days.map(blank),
);
applyGroups(d, sheet);
assert.equal(sheet.week[4].list[0].g, "Hombros");
const raw = parse("Viernes\nVariante 2x8", days.map(blank));
applyGroups(d, raw);
assert.equal(raw.week[4].list[0].g, "Espalda");
console.log("Alternativas, prioridades y memoria OK");
