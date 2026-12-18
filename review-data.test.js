import { review } from "./review.ts";
import { initial } from "./model.ts";
import assert from "node:assert/strict";
const sample = (day, start, kg) => ({
  title: "Demo",
  start,
  end: start + 1,
  day,
  items: [
    {
      name: "Demo",
      pair: true,
      n: 1,
      min: 6,
      max: 10,
      rows: [
        { at: 1, kg: 100, r: 1, warm: true },
        { at: 2, kg, r: 10, rir: "2" },
      ],
    },
  ],
});
const d = {
  ...initial,
  notes: { demo: "private" },
  sessions: [
    sample("2026-12-26", 1, 10),
    { ...sample("2026-12-29", 3, 30), trial: true },
    sample("2027-01-03", 5, 12.5),
    { ...sample("2027-01-03", 7, 50), end: 0 },
  ],
};
const a = review(d, 8, 0, "2027-01-03");
assert.deepEqual(a.prev, { days: 1, sets: 1, kg: 200 });
assert.deepEqual(a.current, { days: 1, sets: 1, kg: 250 });
assert.equal(a.start, "2026-12-27");
assert(a.text.includes("12,5 kg c/u"));
assert(a.text.includes("Anterior: 2026-12-26"));
assert(!a.text.includes("private"));
assert(a.logs[0].moves[0].hint.includes("subida"));
d.sessions[0].items[0].pair = false;
const x = d.sessions[2].items[0];
x.rows[1].rir = "0";
const b = review(d, 8, 0, "2027-01-03");
assert.equal(b.logs[0].moves[0].previous, "Primera referencia");
assert(b.logs[0].moves[0].hint.includes("bajar"));
x.measure = "time";
assert.equal(review(d, 8, 0, "2027-01-03").current.kg, 0);
console.log("Periodos, RIR, unidades y exclusiones OK");
