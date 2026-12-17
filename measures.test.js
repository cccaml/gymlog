import assert from "node:assert/strict";
import { initial, move, item, totals, units } from "./model.ts";
const base = {
  ...move("Ejemplo"),
  g: "Pecho",
  n: 1,
  source: {
    unit: "kg c/u",
    weight: "12,5",
    reps: "8-10",
    group: "",
    alternative: "",
    sets: "1",
    rest: "90 s",
    progression: "",
  },
};
const x = item(initial, base);
x.rows[0].at = 1;
assert.equal(x.rows[0].kg, 12.5);
assert.deepEqual(totals(x), { seconds: 0, reps: 8, volume: 200 });
const side = { ...x, measure: "side" };
assert.deepEqual(totals(side), { seconds: 0, reps: 16, volume: 400 });
assert.deepEqual(totals({ ...side, pair: false }), {
  seconds: 0,
  reps: 16,
  volume: 200,
});
assert.equal(
  units({ ...base, source: { ...base.source, reps: "30-40 s" } }).measure,
  "time",
);
assert.deepEqual(totals({ ...x, measure: "time" }), {
  seconds: 8,
  reps: 0,
  volume: 0,
});
const legacy = { ...base, skip: false, rows: x.rows };
assert.deepEqual(totals(legacy), { seconds: 0, reps: 8, volume: 100 });
assert.equal(units(legacy).pair, false);
const d = { ...initial, sessions: [{ start: 1, items: [x] }] };
assert.equal(item(d, { ...base, initialKg: 2 }).rows[0].kg, 12.5);
assert.equal(item(d, { ...base, initialKg: 2, measure: "time" }).rows[0].kg, 2);
console.log("Cargas, unidades, historial y compatibilidad OK");
