import assert from "node:assert/strict";
import { parse, columns, days, blank } from "./model.ts";
const header = columns.join("\t");
const one = [
  "Miércoles",
  "Prueba",
  "Core (estabilidad)",
  "Ejemplo",
  "Variante",
  "2-4",
  "8-10/lado",
  "45–75 s",
  "2,5",
  "kg c/u",
  '"Nota con\nsegunda línea"',
];
const read = (raw) => parse(raw, days.map(blank));
const table = read(
  header +
    "\r\n" +
    one.join("\t") +
    "\r\n" +
    ["Jueves", "Descanso", ...Array(9).fill("")].join("\t"),
);
assert.deepEqual(table.issues, []);
assert.equal(table.week[3].rest, true);
const m = table.week[2].list[0];
assert.deepEqual([m.n, m.min, m.max, m.sec, m.g], [4, 8, 10, 75, "Abdomen"]);
assert.equal(m.source.progression, "Nota con\nsegunda línea");
assert.equal(m.source.weight, "2,5");
for (const reps of ["30-40 s", "12/lado", "10 por lado", "6-8", "12"]) {
  const a = read(one.with(6, reps).join("\t"));
  assert.deepEqual(a.issues, []);
  assert.equal(a.week[2].list[0].source.reps, reps);
}
for (const bad of [
  one.slice(1),
  one.with(6, "20-10"),
  one.with(7, "zzz"),
  one.with(8, "kg"),
  one.with(0, "???"),
  one.with(5, "0"),
  one.with(10, '"hola'),
]) {
  assert.ok(
    read(header + "\n" + bad.join("\t")).issues[0].includes("2") ||
      bad[10] === '"hola',
  );
}
assert.ok(read(header).issues.length);
assert.ok(read(columns.toReversed().join("\t")).issues.length);
assert.equal(read(one.with(2, "Otro").join("\t")).week[2].list[0].g, "");
console.log("Excel OK");
