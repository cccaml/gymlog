import {
  activePlan,
  compatible,
  date,
  effective,
  local,
  rotation,
  totals,
  kgLabel,
  progression,
  norm,
  type Data,
  type Item,
  type Row,
} from "./model.ts";

const shift = (day: string, n: number) => {
  const t = local(day);
  t.setDate(t.getDate() + n);
  return date(t);
};
const fmt = (n: number) =>
  n.toLocaleString("es-CO", { maximumFractionDigits: 2 });
const unit = (x: Item) =>
  x.measure === "time" ? "s" : x.measure === "side" ? "reps por lado" : "reps";
const sets = (x: Item, rows: Row[]) =>
  rows
    .map(
      (r) =>
        (r.kg ? fmt(r.kg) + " " + kgLabel(x) + " × " : "") +
        r.r +
        " " +
        unit(x) +
        (r.rir
          ? " (RIR " + r.rir + ")"
          : x.measure === "time"
            ? ""
            : " (sin RIR)"),
    )
    .join(" · ");

function guidance(x: Item, rows: Row[], phase: string) {
  if (x.skip || rows.length < x.n)
    return "Incompleto · Revisa las series pendientes.";
  if (phase === "Descarga" || phase === "Inicio")
    return phase + " · No fuerces aumentos.";
  if (x.measure === "time") return "Compara segundos con la misma postura.";
  if (/mantenimiento/.test(norm(progression(x))))
    return "Mantener · Prioriza el control.";
  if (rows.some((r) => r.r < x.min || r.rir === "0"))
    return "Revisar · Considera bajar si perdiste técnica o te faltó margen.";
  if (rows.some((r) => !r.rir))
    return "Falta RIR · Registra el esfuerzo antes de decidir.";
  if (rows.some((r) => r.kg !== rows[0].kg))
    return "Cargas distintas · Compara serie por serie.";
  if (rows.every((r) => r.r >= x.max && parseInt(r.rir) >= 2))
    return rows[0].kg
      ? "Posible subida · Solo si mantuviste técnica y margen."
      : "Rango completo · Revisa el recorrido.";
  return "Mantener · Suma una repetición si conservas el margen.";
}
export function review(d: Data, length: number, offset = 0, today = date()) {
  const end = shift(today, -length * offset),
    start = shift(end, 1 - length);
  const dates = Array.from({ length }, (_, i) => shift(start, i));
  const sessions = d.sessions.filter(
    (s) =>
      !s.trial &&
      s.end &&
      s.day <= end &&
      s.day >= shift(start, -length) &&
      s.items.some((x) => effective(x).length),
  );
  const summary = (from: string, to: string) => {
    const logs = sessions.filter((s) => s.day >= from && s.day <= to);
    const items = logs.flatMap((s) => s.items);
    return {
      days: new Set(logs.map((s) => s.day)).size,
      sets: items.reduce((a, x) => a + effective(x).length, 0),
      kg: items.reduce((a, x) => a + totals(x).volume, 0),
    };
  };
  const current = summary(start, end),
    prev = summary(shift(start, -length), shift(start, -1));
  const bars = dates.map((day) => ({ day, n: summary(day, day).sets }));
  const logs = sessions
    .filter((s) => s.day >= start)
    .reverse()
    .map((s) => {
      const cycle = activePlan(d, s.day)?.cycle;
      const t = cycle && rotation(cycle, s.day);
      const phase = t && t.elapsed >= 0 && !t.paused ? t.phase : "";
      const title = s.day + " · " + s.title + (phase ? " · " + phase : "");
      const moves = s.items.flatMap((x) => {
        const rows = effective(x);
        if (!rows.length) return [];
        const prior = compatible(d, x, s.start).findLast((a) => !!a.s.end);
        const target =
          x.n +
          " × " +
          x.min +
          (x.max === x.min ? "" : "–" + x.max) +
          " " +
          unit(x);
        const previous = prior
          ? prior.s.day + " · " + sets(prior.x, prior.rows)
          : "Primera referencia";
        return [
          {
            name: x.name,
            target,
            actual: sets(x, rows),
            previous,
            hint: guidance(x, rows, phase),
          },
        ];
      });
      return { title, moves };
    });
  const describe = (v: typeof current) =>
    v.days + " días · " + v.sets + " series · " + fmt(v.kg) + " kg de volumen";
  const text = [
    "GymLog · " + start + " a " + end,
    describe(current),
    "Periodo anterior (" +
      shift(start, -length) +
      " a " +
      shift(start, -1) +
      ") · " +
      (prev.sets ? describe(prev) : "sin registros"),
    "Solo sesiones finalizadas y series efectivas. Cada comparación usa la sesión anterior del mismo ejercicio y unidad, incluso fuera del periodo. RIR = repeticiones en reserva.",
    ...logs.flatMap((l) => [
      "",
      l.title,
      ...l.moves.map(
        (m) =>
          m.name +
          " · Objetivo " +
          m.target +
          "\nRegistro: " +
          m.actual +
          "\nAnterior: " +
          m.previous,
      ),
    ]),
    "",
    "Para la próxima sesión, ¿qué ejercicios recomiendas subir, mantener o bajar y por qué? Propón peso y repeticiones por serie respetando la unidad, la fase y el RIR. Distingue más series de más rendimiento. Si faltan datos de técnica, dolor o incrementos disponibles, pregúntame antes de recomendar aumentos.",
  ].join("\n");
  return { start, end, bars, current, prev, logs, text };
}
