import assert from "node:assert/strict";
import {
  initial,
  parse,
  blank,
  days,
  columns,
  slots,
  scheduled,
  rotation,
  targetHint,
  item,
} from "./model.ts";
const table = [
  columns,
  ...slots.map((v, i) =>
    i % 4 === 3
      ? [v, "Descanso", ...Array(9).fill("")]
      : [
          v,
          "Prueba " + i,
          "Pecho",
          "Demo",
          "",
          "3",
          "6-10",
          "90",
          "10",
          "kg",
          "",
        ],
  ),
]
  .map((r) => r.join("\t"))
  .join("\n");
const { week, issues } = parse(table, days.map(blank));
assert.deepEqual(issues, []);
assert.equal(week.length, 8);
assert(
  parse(table.split("\n").slice(0, -1).join("\n"), days.map(blank)).issues
    .length,
);
assert.equal(parse("Lunes - Demo\nPress banca 2x10", week).week.length, 7);
const cycle = { start: "2026-12-21", phases: true, delays: [] };
const d = { ...initial, plans: [{ from: "2026-12-18", cycle, week }] };
const day = (i) =>
  new Date(Date.UTC(2026, 11, 21 + i)).toISOString().slice(0, 10);
assert.equal(scheduled(d, day(-1)).list.length, 0);
let train = 0;
for (let i = 0; i < 84; i++) {
  const a = scheduled(d, day(i));
  assert.equal(a.rest, i % 4 === 3);
  if (!a.rest) {
    train++;
    assert.equal(a.title, "Prueba " + (i % 8));
    assert.equal(a.list[0].n, i < 8 ? 2 : i >= 40 && i < 48 ? 1 : 3);
  }
}
assert.equal(train, 63);
d.plans.push({ from: day(8), week, cycle: { ...cycle, delays: [day(8)] } });
assert(scheduled(d, day(8)).rest);
assert.equal(scheduled(d, day(9)).title, "Prueba 0");
assert.equal(rotation(d.plans[1].cycle, day(12)).index, 3);
assert(scheduled(d, day(7)).rest);
const x = item(d, week[0].list[0]);
const rows = [8, 8, 7].map((r) => ({
  kg: 12,
  r,
  rir: "2",
  at: 1,
  warm: false,
}));
const last = { x, s: { end: 1 }, rows };
assert.match(targetHint(x, last, "Base"), /8 \/ 8 \/ 8/);
rows.forEach((r) => (r.r = 10));
assert.match(targetHint(x, last, "Base"), /menor aumento/);
rows[0].rir = "0";
assert.match(targetHint(x, last, "Base"), /Repite/);
assert.match(targetHint(x, last, "Descarga"), /Descarga/);
console.log("Ciclo, descansos, aplazamiento, fases y progresión OK");

for (const label of [
  '"Día 1"',
  " Día  1 ",
  "Día\u00a01",
  "Di\u0301a 1",
  "\u200bDía 1",
  "Dia1",
]) {
  const pasted = table.replace(
    /^Día ([1-8])\t/gm,
    (_, digit) => label.replace("1", digit) + "\t",
  );
  const parsed = parse(pasted, days.map(blank));
  assert.deepEqual(parsed.issues, []);
  assert.deepEqual(parsed.week, week);
}
console.log("Variantes del portapapeles OK");
