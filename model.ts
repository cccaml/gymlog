export const groups = [
  "Pecho",
  "Espalda",
  "Hombros",
  "Bíceps",
  "Tríceps",
  "Cuádriceps",
  "Femorales",
  "Glúteos",
  "Pantorrillas",
  "Abdomen",
];
export const days = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
export const date = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const local = (s: string) => new Date(s + "T12:00:00");
export const weekday = (s: string) => (local(s).getDay() + 6) % 7;
export const norm = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
export type Move = {
  alternative?: string;
  progression?: string;
  measure?: "reps" | "side" | "time";
  pair?: boolean;
  initialKg?: number;
  source?: Record<
    | "group"
    | "alternative"
    | "sets"
    | "reps"
    | "rest"
    | "weight"
    | "unit"
    | "progression",
    string
  >;
  name: string;
  g: string;
  n: number;
  min: number;
  max: number;
  sec: number;
};
export type Day = { title: string; rest: boolean; list: Move[] };
export type Row = {
  kg: number;
  r: number;
  rir: string;
  warm: boolean;
  at: number;
};
export type Item = Move & { rows: Row[]; skip: boolean };
export type Session = {
  trial?: boolean;
  cursor?: number;
  day: string;
  title: string;
  start: number;
  end: number;
  items: Item[];
};
export type Data = {
  classifications?: Record<string, string>;
  v: 1;
  plans: { from: string; week: Day[]; cycle?: Cycle }[];
  sessions: Session[];
  notes: Record<string, string>;
  timer: number;
  duration?: number;
  body: Record<string, number>;
  backup: number;
  theme?: "dark" | "light" | "system";
};
export const initial: Data = {
  v: 1,
  plans: [],
  sessions: [],
  notes: {},
  timer: 0,
  body: {},
  backup: 0,
};
export const blank = (): Day => ({ title: "", rest: false, list: [] });
export const plan = (d: Data, s: string) =>
  d.plans.filter((p) => p.from <= s).at(-1)?.week ?? days.map(blank);
export const catalog = [
  "Press de banca|Press inclinado con mancuernas|Aperturas|Press en máquina|Flexiones",
  "Dominadas|Remo con barra|Jalón al pecho|Remo en polea",
  "Press militar|Elevaciones laterales|Pájaros",
  "Curl de bíceps|Curl martillo|Curl con barra",
  "Extensión de tríceps|Press francés",
  "Sentadilla|Prensa|Extensión de cuádriceps|Zancadas",
  "Peso muerto rumano|Curl femoral",
  "Hip thrust|Puente de glúteos|Abducciones",
  "Elevación de talones|Gemelos",
  "Crunch|Elevación de piernas",
].flatMap((s, i) => s.split("|").map((name) => ({ name, g: groups[i] })));
export function move(name = ""): Move {
  if (
    [
      "press banca",
      "bench press",
      "press plano con barra",
      "press de banca plano",
    ].includes(norm(name))
  )
    name = "Press de banca";
  const match = catalog.find((x) => norm(x.name) === norm(name));
  const index = [
    /press inclinado|apertura|press de banca/,
    /remo|jalon|dominada|face pull/,
    /hombro|laterales|press militar/,
    /biceps|martillo/,
    /triceps/,
    /sentadilla|prensa|cuadriceps/,
    /femoral|rumano/,
    /gluteo|hip thrust|abduccion de cadera|zancada reversa/,
    /pantorrilla|gemelo|elevacion de talones/,
    /abdom|crunch|pallof|elevacion de piernas/,
  ].findIndex((re) => re.test(norm(name)));
  return {
    name: match?.name ?? name,
    g: match?.g ?? groups[index] ?? "",
    n: 3,
    min: 8,
    max: 12,
    sec: 90,
  };
}
export const columns = [
  "Día",
  "Sesión",
  "Grupo",
  "Ejercicio principal",
  "Alternativa",
  "Series obj.",
  "Reps obj.",
  "Descanso",
  "Peso ideal inicio",
  "Unidad",
  "Progresión sugerida",
];
function readCells(raw: string) {
  const rows: string[][] = [];
  let row: string[] = [],
    cell = "",
    quoted = false;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (raw[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === "\t" || c === "\n") {
      row.push(cell.trim());
      cell = "";
      if (c === "\n") {
        rows.push(row);
        row = [];
      }
    } else cell += c;
  }
  rows.push([...row, cell.trim()]);
  return { rows, quoted };
}
function range(value: string, limit: number, lower = 1) {
  const m = value.match(/^(\d+)(?:\s*[-–—]\s*(\d+))?$/);
  if (!m) return;
  const low = +m[1],
    high = +(m[2] ?? m[1]);
  if (low >= lower && high >= low && high <= limit) return { low, high };
}
function slotName(v: string) {
  const match = norm(v.replace(/[\u200b-\u200d\u2060\ufeff]/g, "")).match(
    /^dia\s*([1-8])$/,
  );
  return match ? slots[Number(match[1]) - 1] : v;
}
function sheet(
  { rows, quoted }: ReturnType<typeof readCells>,
  week: Day[],
  names = days,
) {
  const issues: string[] = [],
    seen = new Set<number>();
  const result = () => ({ week, issues, seen: [...seen] });
  if (quoted) {
    issues.push("Faltan comillas de cierre en la tabla.");
    return result();
  }
  const first = rows.findIndex((row) => row.some(Boolean));
  for (const [index, c] of rows.entries()) {
    if (!c.some(Boolean)) continue;
    const fail = (msg: string) =>
      issues.push("Fila " + (index + 1) + " · " + msg);
    if (c.length !== 11) {
      fail("Se esperaban 11 columnas y llegaron " + c.length + ".");
      continue;
    }
    if (index === first && norm(c[0]) === "dia") {
      const key = (s: string) => norm(s).replace(/[. ]/g, "");
      const bad = columns.findIndex((s, i) => key(c[i]) !== key(s));
      if (bad >= 0) {
        fail(
          "En la columna " + (bad + 1) + " se esperaba «" + columns[bad] + "».",
        );
        return result();
      }
      continue;
    }
    const [
      day,
      title,
      group,
      name,
      alternative,
      sets,
      reps,
      rest,
      weight,
      unit,
      progression,
    ] = c;
    const i = names.findIndex((d) => norm(d) === norm(day));
    if (i < 0) {
      fail(
        names === slots
          ? "Usa Día 1 a Día 8 en la primera columna."
          : "Escribe el día completo.",
      );
      continue;
    }
    const off = norm(title) === "descanso";
    if (seen.has(i) && (norm(week[i].title) !== norm(title) || off)) {
      fail("Hay sesiones incompatibles para " + names[i] + ".");
      continue;
    }
    if (off && c.slice(2).some(Boolean)) {
      fail("Un día de descanso debe quedar vacío.");
      continue;
    }
    if (!seen.has(i)) {
      week[i] = { title, rest: off, list: [] };
      seen.add(i);
    }
    if (off) continue;
    if (!name) {
      fail("Falta el ejercicio principal.");
      continue;
    }
    const n = range(sets, 50);
    const suffix =
      norm(reps).match(
        /(?:s|seg(?:undos?)?\.?|reps?\.?|\/\s*lado|por lado)$/,
      )?.[0] ?? "";
    const target = range(
      norm(reps)
        .slice(0, norm(reps).length - suffix.length)
        .trim(),
      999,
    );
    const pause = range(
      norm(rest).replace(/\s*(s|seg(?:undos?)?\.?)$/, ""),
      3600,
      0,
    );
    if (!n) {
      fail("Revisa las series (1–50).");
      continue;
    }
    if (!target) {
      fail("Revisa las repeticiones o segundos (1–999).");
      continue;
    }
    if (!pause) {
      fail("Revisa el descanso en segundos (0–3600).");
      continue;
    }
    const value = weight.replace(",", ".");
    if (
      value &&
      !/^[-—–]$/.test(value) &&
      (!/^\d{1,4}(\.\d{1,2})?$/.test(value) || Number(value) > 9999)
    ) {
      fail("Revisa el peso inicial.");
      continue;
    }
    const g =
      groups[
        [
          /^pecho/,
          /^espalda/,
          /^hombro/,
          /^biceps/,
          /^triceps/,
          /^cuadriceps/,
          /^(femoral|isquiotibial)/,
          /^gluteo/,
          /^pantorrilla/,
          /^(core|abdomen|abdominal)/,
        ].findIndex((re) => re.test(norm(group)))
      ] ?? "";
    week[i].list.push({
      name,
      g,
      n: n.high,
      min: target.low,
      max: target.high,
      sec: pause.high,
      source: {
        group,
        alternative,
        sets,
        reps,
        rest,
        weight,
        unit,
        progression,
      },
    });
  }
  if (!seen.size && !issues.length)
    issues.push("Incluye al menos una fila de datos.");
  return result();
}
export function parse(raw: string, week: Day[]) {
  raw = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (raw.includes("\t")) {
    const cells = readCells(raw);
    if (cells.rows.some((row) => row.length >= 3)) {
      for (const row of cells.rows) row[0] = slotName(row[0]);
      if (cells.rows.some((row) => slots.includes(row[0]))) {
        const a = sheet(cells, slots.map(blank), slots);
        if (a.seen.length !== 8)
          a.issues.push("Incluye los ocho días, también los descansos.");
        a.seen.sort((a, b) => a - b);
        return a;
      }
      return sheet(cells, week.length === 8 ? days.map(blank) : week);
    }
  }
  if (week.length === 8) week = days.map(blank);
  let i = -1;
  const seen = new Set<number>(),
    issues: string[] = [];
  for (let line of raw.split("\n")) {
    line = line.trim().replace(/^[-*•#\s]+/, "");
    if (!line) continue;
    const j = days.findIndex((x) =>
      new RegExp("^" + norm(x) + "\\b").test(norm(line)),
    );
    if (j >= 0) {
      i = j;
      if (seen.has(i)) issues.push(line);
      seen.add(i);
      const title = line.slice(days[i].length).replace(/^[\s:–—·-]+/, "");
      week[i] = {
        title,
        rest: /descanso|rest|libre/.test(norm(title)),
        list: [],
      };
      continue;
    }
    if (i < 0) {
      issues.push(line);
      continue;
    }
    if (/^descanso$/i.test(line)) {
      week[i].rest = true;
      continue;
    }
    const m = line.match(
      /^(.+?)\s*[:–-]?\s*(\d+)\s*[x×]\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*(?:reps?)?$/i,
    );
    if (!m) {
      issues.push(line);
      continue;
    }
    week[i].list.push({
      ...move(m[1].trim()),
      n: +m[2],
      min: +m[3],
      max: +(m[4] || m[3]),
    });
  }
  return { week, issues, seen: [...seen] };
}
export const effective = (x: Item) => x.rows.filter((r) => r.at && !r.warm);
export const count = (s: Session) =>
  s.items.flatMap((x) => x.rows).filter((r) => r.at).length;
export function history(d: Data, name: string, before = Infinity) {
  return d.sessions
    .filter((s) => !s.trial && s.start < before)
    .flatMap((s) =>
      s.items
        .filter((x) => norm(x.name) === norm(name) && effective(x).length)
        .map((x) => ({ s, x, rows: effective(x) })),
    );
}
// Only infer from Excel for plans. Older sessions must keep their recorded units.
export function units(m: Move) {
  const sheet = "rows" in m ? undefined : m.source;
  const target = norm(sheet?.reps ?? "");
  const measure =
    m.measure ??
    (/lado$/.test(target)
      ? "side"
      : /\d\s*s(?:eg(?:undos?)?\.?)?$/.test(target)
        ? "time"
        : "reps");
  const pair =
    m.pair ?? /c\s*\/\s*u|por mancuerna|cada una/.test(norm(sheet?.unit ?? ""));
  const weight = Number(sheet?.weight.replace(",", "."));
  const initialKg =
    m.initialKg ??
    (Number.isFinite(weight) && weight >= 0 && weight <= 9999 ? weight : 0);
  return { measure, pair, initialKg };
}
export const label = (m: Move) =>
  units(m).measure === "time"
    ? "s"
    : units(m).measure === "side"
      ? "Lado"
      : "Reps";
export const kgLabel = (m: Move) => (units(m).pair ? "kg c/u" : "kg");
export const description = (x: Item, r: Row) =>
  r.kg +
  " " +
  kgLabel(x) +
  " × " +
  r.r +
  (x.measure === "time" ? " s" : x.measure === "side" ? " por lado" : "");
export function totals(x: Item) {
  const rows = effective(x);
  const amount = rows.reduce((v, r) => v + r.r, 0);
  const factor = x.measure === "side" ? 2 : 1;
  return {
    seconds: x.measure === "time" ? amount : 0,
    reps: x.measure === "time" ? 0 : amount * factor,
    volume:
      x.measure === "time"
        ? 0
        : rows.reduce((v, r) => v + r.r * r.kg, 0) * factor * (x.pair ? 2 : 1),
  };
}
export function compatible(d: Data, m: Move, before = Infinity) {
  const u = units(m);
  return history(d, m.name, before).filter(
    ({ x }) => units(x).measure === u.measure && !!x.pair === u.pair,
  );
}
export function item(d: Data, m: Move): Item {
  const prev = compatible(d, m).at(-1)?.rows;
  const u = units(m);
  return {
    ...m,
    ...u,
    skip: false,
    rows: Array.from({ length: m.n }, (_, i) => ({
      kg: prev?.[i]?.kg ?? prev?.at(-1)?.kg ?? u.initialKg,
      r: prev?.[i]?.r ?? m.min,
      rir: "",
      warm: false,
      at: 0,
    })),
  };
}
export const valid = (m: Move) =>
  units(m).initialKg >= 0 &&
  units(m).initialKg <= 9999 &&
  !!m.name.trim() &&
  groups.includes(m.g) &&
  [m.min, m.max, m.n, m.sec].every(Number.isInteger) &&
  m.min > 0 &&
  m.max >= m.min &&
  m.max <= 999 &&
  m.n >= 1 &&
  m.n <= 50 &&
  m.sec >= 0 &&
  m.sec <= 3600;

// Manual edits override imported text, including an intentional empty field.
function hint(value?: string) {
  const text = value?.trim() ?? "";
  return /^(-|–|—|n\/a)$/i.test(text) ? "" : text;
}
export const alternative = (m: Move) =>
  hint(m.alternative ?? m.source?.alternative);
export const progression = (m: Move) =>
  hint(m.progression ?? m.source?.progression);
const groupKey = (name: string) => "_" + norm(move(name).name);
export function remember(d: Data, m: Move) {
  if (groups.includes(m.g) && m.name.trim())
    (d.classifications ??= {})[groupKey(m.name)] = m.g;
}
export function recall(d: Data, name: string) {
  const key = groupKey(name);
  const learned = d.classifications?.[key];
  if (learned && groups.includes(learned)) return learned;
  for (let i = d.plans.length - 1; i >= 0; i--) {
    for (const day of d.plans[i].week) {
      const found = day.list.find((m) => groupKey(m.name) === key);
      if (found) return found.g;
    }
  }
  return "";
}
export function applyGroups(d: Data, parsed: ReturnType<typeof parse>) {
  for (const i of parsed.seen)
    for (const m of parsed.week[i].list) {
      if (!m.source?.group.trim() || !m.g) m.g = recall(d, m.name) || m.g;
    }
}
export function replacement(d: Data, x: Item): Move {
  const alt = move(alternative(x));
  const known = d.plans
    .at(-1)
    ?.week.flatMap((a) => a.list)
    .find((m) => groupKey(m.name) === groupKey(alt.name));
  // A different movement may use a different load or measurement.
  return {
    ...(known ?? alt),
    g: recall(d, alt.name) || alt.g || x.g,
    n: x.rows.filter((r) => !r.at && !r.warm).length,
    ...(known
      ? {}
      : {
          sec: x.sec,
          ...(x.measure === "time" ? {} : { min: x.min, max: x.max }),
        }),
  };
}

// Backups created before exercise selection was persisted have no cursor.
export function resumeIndex(session?: Session) {
  if (!session) return 0;
  const index = session.cursor;
  if (
    index !== undefined &&
    Number.isInteger(index) &&
    index >= 0 &&
    index < session.items.length
  )
    return index;
  return Math.max(
    0,
    session.items.findIndex((x) => !x.skip && x.rows.some((r) => !r.at)),
  );
}

export const slots = Array.from({ length: 8 }, (_, i) => "Día " + (i + 1));
export type Cycle = { start: string; delays: string[]; phases: boolean };
export const activePlan = (d: Data, on: string) =>
  d.plans.findLast((p) => p.from <= on);
export function rotation(c: Cycle, on: string) {
  // UTC dates count calendar days, regardless of daylight-saving transitions.
  const elapsed =
    (Date.parse(on) - Date.parse(c.start)) / 86400000 -
    c.delays.filter((a) => a < on).length;
  const paused = c.delays.includes(on);
  const index = Math.max(0, elapsed) % 8;
  const round = 1 + Math.floor(Math.max(0, elapsed) / 8);
  const phase = !c.phases
    ? "Libre"
    : round === 1
      ? "Inicio"
      : round === 6
        ? "Descarga"
        : "Base";
  return { elapsed, index, paused, round, phase };
}
export function scaled(a: Day, phase: string) {
  if (phase !== "Inicio" && phase !== "Descarga") return a;
  return {
    ...a,
    list: a.list.map((m) => ({
      ...m,
      n:
        phase === "Inicio"
          ? Math.min(2, m.n)
          : Math.max(1, Math.floor(m.n / 2)),
    })),
  };
}
export function scheduled(d: Data, on: string) {
  const p = activePlan(d, on);
  if (!p) return blank();
  if (!p.cycle) return p.week[weekday(on)];
  const t = rotation(p.cycle, on);
  return t.elapsed < 0
    ? blank()
    : t.paused
      ? { ...blank(), rest: true }
      : scaled(p.week[t.index], t.phase);
}
export function targetHint(
  x: Item,
  last: ReturnType<typeof history>[number] | undefined,
  phase: string,
) {
  if (phase === "Descarga")
    return "Descarga · Deja 4 o más en reserva. Reduce la carga si lo necesitas.";
  if (phase === "Inicio")
    return "Inicio · Ajusta la carga con margen de 3 repeticiones.";
  if (/manten(im(iento)?)?\b/.test(norm(progression(x))))
    return "Mantenimiento · Conserva el esfuerzo indicado.";
  if (
    !last ||
    !last.s.end ||
    last.x.skip ||
    last.rows.length !== x.n ||
    last.x.min !== x.min ||
    last.x.max !== x.max
  )
    return "Establece una referencia con buena técnica.";
  const rows = last.rows;
  const time = x.measure === "time";
  if (
    rows.some(
      (r) =>
        r.kg !== rows[0].kg ||
        r.r < x.min ||
        (!time && (!r.rir || r.rir === "0")),
    )
  )
    return "Repite con control antes de subir. Registra el RIR de cada serie.";
  const low = Math.min(...rows.map((r) => r.r));
  if (low >= x.max)
    return time || !rows[0].kg
      ? "Rango completo · Mantén la postura o mejora el recorrido."
      : "Si mantienes la técnica, prueba el menor aumento disponible y vuelve a " +
          x.min +
          (x.measure === "side" ? " por lado." : " repeticiones.");
  const reps = rows.map((r) => r.r);
  reps[reps.indexOf(low)] = Math.min(x.max, low + (time ? 5 : 1));
  return (
    "Meta orientativa · " +
    reps.join(" / ") +
    (time ? " s" : x.measure === "side" ? " por lado" : " reps") +
    " · Misma carga si mantienes la técnica."
  );
}
