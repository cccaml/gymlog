import { CopyName } from "./CopyName";
import { Updates, useUpdates } from "./updates";
import {
  units,
  resumeIndex,
  activePlan,
  rotation,
  scheduled,
  scaled,
  slots,
  targetHint,
  type Cycle,
  alternative,
  progression,
  remember,
  recall,
  applyGroups,
  replacement,
  label,
  kgLabel,
  description,
  totals,
  compatible,
} from "./model";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import Dexie from "dexie";
import {
  Settings,
  ListChecks,
  Moon,
  Sun,
  MonitorSmartphone,
  House,
  Dumbbell,
  CalendarDays,
  TrendingUp,
  History,
  Check,
  ChevronRight,
  Ellipsis,
  X,
  Plus,
  NotebookPen,
} from "lucide-react";
import {
  columns,
  blank,
  days,
  groups,
  plan,
  initial,
  date,
  local,
  weekday,
  norm,
  move,
  parse,
  item,
  valid,
  count,
  history,
  catalog,
  effective,
  type Move,
  type Day,
  type Data,
  type Row,
  type Item,
  type Session,
} from "./model";
import "./style.css";
import { Calendar, Progress, Backup } from "./reports";
const db = new Dexie("gymlog:" + location.pathname.replace(/index.html$/, ""));
db.version(1).stores({ state: "", logs: "start" });
let d: Data,
  rev = 0,
  blocked = false,
  lastMark = 0;
const root = createRoot(document.querySelector("#root")!);
async function boot() {
  const state = await db.table("state").get("main");
  rev = state?.rev ?? 0;
  d = {
    ...(state?.data ?? initial),
    sessions: await db.table("logs").toArray(),
  };
  const system = matchMedia("(prefers-color-scheme: light)");
  const apply = () => {
    const light =
      d.theme === "light" || (d.theme === "system" && system.matches);
    document.documentElement.dataset.theme = light ? "light" : "dark";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", light ? "#f5f6f8" : "#090f18");
  };
  apply();
  system.addEventListener("change", apply);
  root.render(<App apply={apply} />);
}
boot().catch(() =>
  alert("No se pudo abrir IndexedDB. Revisa el almacenamiento y recarga."),
);
if (import.meta.env.PROD && navigator.serviceWorker)
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .catch(() => {});
function Num({
  value,
  set,
  label,
  decimal = false,
}: {
  value: number;
  set: (n: number) => void;
  label: string;
  decimal?: boolean;
}) {
  const [v, V] = useState(String(value));
  React.useLayoutEffect(() => {
    if (Number.isFinite(value) && +v !== value) V(String(value));
  }, [value]);
  return (
    <input
      aria-label={label}
      inputMode={decimal ? "decimal" : "numeric"}
      value={v}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const a = e.target.value.replace(",", ".");
        if ((decimal ? /^\d{0,4}(\.\d{0,2})?$/ : /^\d{0,4}$/).test(a)) {
          V(a);
          set(+a);
        }
      }}
      onBlur={() => {
        if (!v) {
          set(0);
          V("0");
        } else V(String(+v));
      }}
    />
  );
}
function message(m: Move) {
  if (!m.name.trim()) return "Escribe el nombre del ejercicio.";
  if (!groups.includes(m.g)) return "Elige el grupo muscular.";
  if (!Number.isInteger(m.n) || m.n < 1 || m.n > 50)
    return "Usa entre 1 y 50 series.";
  if (!Number.isInteger(m.sec) || m.sec < 0 || m.sec > 3600)
    return "La pausa debe estar entre 0 y 3600 segundos.";
  return "Revisa las repeticiones. Usa 1 a 999 y un máximo igual o mayor al mínimo.";
}
function Editor({ m, refresh }: { m: Move; refresh: () => void }) {
  return (
    <>
      <input
        aria-label="Ejercicio"
        placeholder="Nombre del ejercicio"
        list="catalog"
        value={m.name}
        onChange={(e) => {
          const t = move(e.target.value);
          m.name = e.target.value;
          m.g = recall(d, t.name) || t.g;
          refresh();
        }}
        onBlur={() => {
          m.name = move(m.name.trim()).name;
          refresh();
        }}
      />
      <select
        aria-label="Grupo"
        value={m.g}
        onChange={(e) => {
          m.g = e.target.value;
          refresh();
        }}
      >
        <option value="">Elige el grupo principal</option>
        {groups.map((g) => (
          <option key={g}>{g}</option>
        ))}
      </select>
      <div className="line">
        {(["n", "min", "max", "sec"] as const).map((k, i) => (
          <label key={k}>
            {["Series", "Mín.", "Máx.", "Pausa s"][i]}
            <Num
              label={k}
              value={m[k]}
              set={(n) => {
                m[k] = n;
                refresh();
              }}
            />
          </label>
        ))}
      </div>
      <details>
        <summary>
          {kgLabel(m)} ·{" "}
          {units(m).measure === "time"
            ? "Segundos"
            : units(m).measure === "side"
              ? "Reps por lado"
              : "Repeticiones"}{" "}
          · {units(m).initialKg} kg iniciales
        </summary>
        <label>
          Medición
          <select
            value={units(m).measure}
            onChange={(e) => {
              m.measure = e.target.value as Move["measure"];
              refresh();
            }}
          >
            <option value="reps">Repeticiones</option>
            <option value="side">Repeticiones por lado</option>
            <option value="time">Segundos</option>
          </select>
        </label>
        <label>
          Carga
          <select
            value={units(m).pair ? "pair" : "total"}
            onChange={(e) => {
              m.pair = e.target.value === "pair";
              refresh();
            }}
          >
            <option value="total">kg totales o lastre</option>
            <option value="pair">kg por mancuerna (2)</option>
          </select>
        </label>
        <label>
          Peso inicial ({kgLabel(m)})
          <Num
            decimal
            label="Peso inicial"
            value={units(m).initialKg}
            set={(v) => {
              m.initialKg = v;
              refresh();
            }}
          />
        </label>
        <small>
          Se usa si no hay series anteriores con las mismas unidades. Para peso
          corporal sin lastre, usa 0.
        </small>
      </details>
      <details className="guidance">
        <summary>
          Alternativa y progresión
          {alternative(m) || progression(m) ? " · Configurada" : ""}
        </summary>
        <label>
          Ejercicio alternativo
          <input
            list="catalog"
            placeholder="Ejercicio de reemplazo"
            value={m.alternative ?? m.source?.alternative ?? ""}
            onChange={(e) => {
              m.alternative = e.target.value;
              refresh();
            }}
          />
        </label>
        <label>
          Nota de progresión
          <textarea
            rows={2}
            placeholder="Cuándo subir el peso o las repeticiones"
            value={m.progression ?? m.source?.progression ?? ""}
            onChange={(e) => {
              m.progression = e.target.value;
              refresh();
            }}
          />
        </label>
        <small>Tu nota sustituye la sugerencia automática en Progreso.</small>
      </details>
    </>
  );
}
function Timer({ refresh }: { refresh: () => void }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 500);
    const sync = () => tick(Date.now());
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  const seconds =
    d.timer < 0
      ? -d.timer
      : Math.max(0, Math.ceil((d.timer - Date.now()) / 1000));
  if (!d.timer) return null;
  const change = (n: number) => {
    d.timer = n;
    refresh();
  };
  return (
    <section className="rest">
      <div className="between">
        <small>Descanso</small>
        <strong>
          <i
            style={{
              background:
                "conic-gradient(var(--accent) " +
                Math.min(1, seconds / (d.duration || 90)) +
                "turn,var(--line) 0)",
            }}
          />
          {[Math.floor(seconds / 60), seconds % 60]
            .map((x) => String(x).padStart(2, "0"))
            .join(":")}
        </strong>
        <button
          onClick={() =>
            change(
              !seconds
                ? Date.now() + (d.duration || 90) * 1000
                : d.timer < 0
                  ? Date.now() + seconds * 1000
                  : -seconds,
            )
          }
        >
          {seconds ? (d.timer < 0 ? "Seguir" : "Pausar") : "Repetir"}
        </button>
      </div>
      <div className="line">
        <button onClick={() => change(0)}>
          {seconds ? "Saltar" : "Cerrar"}
        </button>
        {[-15, 15].map((n) => (
          <button
            key={n}
            onClick={() =>
              change(
                d.timer < 0 && seconds + n > 0
                  ? -Math.max(0, seconds + n)
                  : Date.now() + Math.max(0, seconds + n) * 1000,
              )
            }
          >
            {n > 0 ? "+" : ""}
            {n} s
          </button>
        ))}
      </div>
    </section>
  );
}
function Recap({ session }: { session: Session }) {
  const rows = session.items.flatMap(effective);
  const stats = session.items.map(totals);
  const volume = stats.reduce((v, r) => v + r.volume, 0);
  const seconds = stats.reduce((v, r) => v + r.seconds, 0);
  const reps = stats.reduce((v, r) => v + r.reps, 0);
  return (
    <section className="recap">
      <small>
        ✓ Sesión guardada · {Math.round((session.end - session.start) / 60000)}{" "}
        min
      </small>
      <h2>{session.title}</h2>
      <div className="line">
        {[
          ["Series", rows.length],
          ["Reps", reps],
          [
            "kg totales",
            volume.toLocaleString("es-CO", { maximumFractionDigits: 2 }),
          ],
        ].map(([label, value]) => (
          <div key={label}>
            <b>{value}</b>
            <small>{label}</small>
          </div>
        ))}
      </div>
      {seconds > 0 && <p>Tiempo bajo esfuerzo · {seconds} s</p>}
      <details>
        <summary>Ver ejercicios</summary>
        {session.items.map((y, i) => (
          <div className="row" key={i}>
            <div className="between">
              {y.name}
              <CopyName name={y.name} />
            </div>
            <sub>
              {effective(y)
                .map((r) => description(y, r))
                .join(" · ") || (y.skip ? "Saltado" : "Sin series efectivas")}
            </sub>
          </div>
        ))}
        <small>
          Totales sin calentamientos. Para peso corporal solo se suma el lastre.
        </small>
      </details>
    </section>
  );
}
function App({ apply }: { apply: () => void }) {
  const [, render] = useState(0),
    refresh = () => render((v) => v + 1);
  const updates = useUpdates();
  const [tab, T] = useState(0),
    [modal, M] = useState(""),
    [week, W] = useState<Day[]>([]),
    [ix, I] = useState(0),
    [idx, A] = useState(() => resumeIndex(d.sessions.findLast((a) => !a.end))),
    [raw, R] = useState(""),
    [edit, E] = useState(move()),
    [note, N] = useState(""),
    [draft, F] = useState<Row | null>(null),
    [busy, B] = useState(false),
    [issues, U] = useState<string[]>([]),
    [newStart, setNewStart] = useState(""),
    [draftCycle, setCycle] = useState<Cycle>(),
    [seen, S] = useState<number[]>([]);
  const today = date(),
    cycle = activePlan(d, today)?.cycle,
    turn = cycle && rotation(cycle, today),
    wd = turn?.index ?? weekday(today),
    names = cycle ? slots : days,
    editNames = week.length === 8 ? slots : days,
    schedule = plan(d, today),
    day = scheduled(d, today),
    s = d.sessions.findLast((q) => !q.end),
    x = s?.items[idx],
    next = x?.rows.find((r) => !r.at),
    current = draft ?? next,
    savedToday = d.sessions
      .filter((a) => !a.trial && a.day === today && a.end && count(a))
      .reverse();
  const prettyDate = (v: string) =>
    local(v).toLocaleDateString("es-CO", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  function editStart() {
    setNewStart(cycle && cycle.start >= today ? cycle.start : today);
    M("Cambiar fecha de inicio");
  }
  useEffect(() => {
    const t = setInterval(refresh, 15000);
    return () => clearInterval(t);
  }, []);
  function select(i: number, session: Session | undefined = s) {
    if (session && !session.end) {
      save(session, undefined, i);
    }
    A(i);
    F(null);
    M("");
    window.scrollTo(0, 0);
  }
  function go(i: number) {
    T(i);
    M("");
    window.scrollTo(0, 0);
  }
  async function save(log?: Session, replace?: Data, position = idx) {
    if (log && !log.end) log.cursor = position;
    if (blocked) return;
    B(true);
    const { sessions, ...data } = replace ?? d;
    const meta = structuredClone(data),
      record = log && structuredClone(log);
    try {
      await db.transaction(
        "rw",
        db.table("state"),
        db.table("logs"),
        async () => {
          const table = db.table("state");
          if (((await table.get("main"))?.rev ?? 0) !== rev) throw Error();
          if (replace) {
            await db.table("logs").clear();
            await db.table("logs").bulkPut(sessions);
          } else if (record) await db.table("logs").put(record);
          await table.put({ rev: rev + 1, data: meta }, "main");
        },
      );
      rev++;
      if (replace) {
        d = replace;
        location.reload();
      }
    } catch {
      blocked = true;
      alert(
        "No se pudo guardar. Puede haber otra pestaña abierta o faltar espacio. Se recargarán los últimos datos guardados.",
      );
      location.reload();
    } finally {
      B(false);
    }
  }
  const open = (i: number) => {
    setCycle(cycle);
    W(structuredClone(schedule));
    I(i);
    S([i]);
    U([]);
    M("Editar día");
  };
  function jump() {
    const el = document.querySelector<HTMLElement>("article .invalid");
    if (!el) return;
    const box = el.closest("details");
    if (box) box.open = true;
    el.scrollIntoView({ block: "center" });
  }
  function commit() {
    if (document.querySelector("article .invalid")) return jump();
    if (!seen.length || issues.length)
      return alert("Revisa las líneas indicadas antes de guardar.");
    for (const i of seen) for (const m of week[i].list) remember(d, m);
    if (
      draftCycle &&
      modal === "Revisar rutina" &&
      (!draftCycle.start || draftCycle.start < today)
    )
      return alert("Elige hoy o una fecha futura.");
    d.plans = d.plans.filter((p) => p.from !== today);
    d.plans.push({ from: today, week, cycle: draftCycle });
    save();
    M("");
  }
  function start(a: Day, title: string, from = 0) {
    const log = {
      title: a.title || title,
      day: today,
      start: Date.now(),
      end: 0,
      items: a.list.map((m) => item(d, m)),
    };
    d.sessions.push(log);
    select(from, log);
    navigator.storage?.persist?.().catch(() => {});
  }
  const add = (change = false) => {
    E(move());
    M(change ? "Cambiar ejercicio" : "Agregar ejercicio");
  };
  const [correction, setCorrection] = useState<{
    log: Session;
    position: number;
    entry: Item;
  }>();
  function editRecorded(log: Session, position: number) {
    if (busy) return;
    setCorrection({
      log,
      position,
      entry: structuredClone(log.items[position]),
    });
    M("Editar ejercicio");
  }
  function saveCorrection() {
    if (!correction || busy) return;
    const { log, position, entry } = correction;
    const original = log.items[position];
    entry.name = entry.name.trim();
    if (!entry.name || !groups.includes(entry.g))
      return alert("Revisa el nombre y el grupo.");
    if (
      entry.rows.some(
        (r) =>
          r.at &&
          (!Number.isFinite(r.kg) ||
            r.kg < 0 ||
            r.kg > 9999 ||
            !Number.isInteger(r.r) ||
            r.r < 1 ||
            r.r > 999),
      )
    )
      return alert("Revisa los kilos y las repeticiones o segundos.");
    if (norm(original.name) !== norm(entry.name)) {
      delete entry.source;
      delete entry.progression;
      delete entry.alternative;
    }
    log.items[position] = entry;
    save(log);
    setCorrection(undefined);
    M("");
  }
  const [batch, setBatch] = useState<Row[]>([]);
  function finishExercise() {
    if (!s || !x || busy || x.skip || !batch.length) return;
    const remaining = x.rows.filter((r) => !r.at && !r.warm);
    if (remaining.length !== batch.length) return;
    if (
      batch.some(
        (r) =>
          !Number.isFinite(r.kg) ||
          r.kg < 0 ||
          r.kg > 9999 ||
          !Number.isInteger(r.r) ||
          r.r < 1 ||
          r.r > 999,
      )
    )
      return alert("Revisa el peso y las repeticiones de cada serie.");
    const now = Date.now();
    remaining.forEach((r, i) => Object.assign(r, batch[i], { at: now + i }));
    x.rows = x.rows.filter((r) => r.at || !r.warm);
    d.timer = 0;
    setBatch([]);
    M("");
    save(s);
  }
  function mark() {
    if (!s || !x || !current || busy) return;
    const { kg, r } = current;
    if (
      !Number.isFinite(kg) ||
      kg < 0 ||
      kg > 9999 ||
      !Number.isInteger(r) ||
      r < 1 ||
      r > 999
    )
      return alert("Revisa el peso y las repeticiones.");
    if (!draft && Date.now() - lastMark < 600) return;
    lastMark = Date.now();
    if (draft) {
      Object.assign(
        x.rows.find((a) => a.at === draft.at)!,
        draft,
      );
      F(null);
      M("");
    } else {
      current.at = Date.now();
      if (!current.warm && !previous.length)
        for (const r of x.rows)
          if (!r.at && !r.warm && !r.kg) r.kg = current.kg;
      d.duration = x.sec;
      d.timer = x.sec ? Date.now() + x.sec * 1000 : 0;
    }
    save(s);
  }
  const title = (a: Day) =>
    a.rest ? "Descanso" : a.title || a.list[0]?.name || "Sin programar";
  const [shownPlan, showPlan] = useState<number>();
  const matchesToday = (a: Session) =>
    day.list.length > 0 && a.title === (day.title || names[wd]);
  const finishedAt = savedToday.find(matchesToday)?.end;
  const doneToday = !!finishedAt;
  const pick = (a: Day, i: number) => (
    <button
      key={i}
      className={a.rest ? "pick rest-day" : "pick"}
      onClick={() =>
        tab === 1 ? open(i) : start(scaled(a, turn?.phase ?? ""), names[i])
      }
    >
      <small>
        {cycle ? "D" + (i + 1) : names[i].slice(0, 3).toUpperCase()}
      </small>
      <div>
        {a.rest && <Moon size={18} aria-hidden="true" />}
        {title(a)}
        {!!a.list.length && <sub>{a.list.length} ejercicios</sub>}
      </div>
      <ChevronRight size={18} />
    </button>
  );
  const pending =
    s?.items.findIndex((y) => !y.skip && y.rows.some((r) => !r.at)) ?? -1;
  const problems = week.length
    ? seen.reduce(
        (v, i) =>
          v +
          week[i].list.filter((m) => !valid(m)).length +
          Number(week[i].rest && week[i].list.length > 0),
        0,
      )
    : 0;
  const previous = x ? compatible(d, x, s?.start).slice(-3).reverse() : [];
  const noteKey = "_" + norm(x?.name ?? "");
  const finish = () => {
    if (!s || busy) return;
    const left = s.items.filter(
      (y) => !y.skip && y.rows.some((r) => !r.at && !r.warm),
    );
    const message = count(s)
      ? "¿Finalizar con " +
        count(s) +
        " series registradas?" +
        (left.length
          ? " Quedan pendientes: " +
            left.map((y) => y.name).join(", ") +
            ". Se conservará solo lo realizado."
          : "")
      : "¿Cerrar esta sesión vacía? No contará como entrenamiento.";
    if (!confirm(message)) return;
    s.end = Date.now();
    d.timer = 0;
    save(s);
    select(0);
  };
  const fields = (r: Row, movement = x) => (
    <>
      <Num label="Peso" decimal value={r.kg} set={(v) => (r.kg = v)} />
      <Num
        label={
          movement?.measure === "time"
            ? "Segundos"
            : movement?.measure === "side"
              ? "Repeticiones por lado"
              : "Repeticiones"
        }
        value={r.r}
        set={(v) => (r.r = v)}
      />
      <select
        aria-label="RIR"
        value={r.rir}
        onChange={(e) => {
          r.rir = e.target.value;
          refresh();
        }}
      >
        {["", "0", "1", "2", "3", "4+"].map((a) => (
          <option key={a} value={a}>
            {a || "–"}
          </option>
        ))}
      </select>
    </>
  );
  return (
    <main aria-busy={busy}>
      <datalist id="catalog">
        {[
          ...new Set([
            ...catalog.map((m) => m.name),
            ...schedule.flatMap((a) => a.list.map((m) => m.name)),
            ...d.sessions.flatMap((a) => a.items.map((m) => m.name)),
          ]),
        ].map((a) => (
          <option key={a}>{a}</option>
        ))}
      </datalist>
      <header className="between">
        <span>
          {local(today)
            .toLocaleDateString("es-CO", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })
            .toUpperCase()}
        </span>
        <button aria-label="Ajustes" onClick={() => M("Ajustes")}>
          <Settings />
        </button>
      </header>
      {s && !!d.timer && <Timer refresh={() => save(s)} />}
      {tab === 0 &&
        !s &&
        Date.now() -
          (d.backup ||
            Math.min(
              d.sessions[0]?.start ?? Infinity,
              d.plans[0] ? local(d.plans[0].from).getTime() : Infinity,
              Object.keys(d.body).length
                ? local(Object.keys(d.body).sort()[0]).getTime()
                : Infinity,
            )) >
          14 * 86400000 && (
          <button className="wide accent" onClick={() => M("Ajustes")}>
            Han pasado 14 días · Exportar respaldo
          </button>
        )}
      {updates.ready && !s && !modal && tab === 0 && (
        <button className="wide accent" onClick={() => M("Ajustes")}>
          Actualización lista · Ver en Ajustes
        </button>
      )}
      {tab === 0 && (
        <>
          {cycle && turn && !s && (
            <p className="accent">
              {turn.elapsed < 0
                ? "Inicio · " + prettyDate(cycle.start)
                : turn.paused
                  ? "Aplazado · Mañana toca " + title(schedule[wd])
                  : "Día " +
                    (wd + 1) +
                    " de 8 · Vuelta " +
                    turn.round +
                    " · " +
                    turn.phase}
            </p>
          )}
          <h1>
            {s?.title ??
              (turn && turn.elapsed < 0 ? "Ciclo programado" : title(day))}
          </h1>
          {!s ? (
            <>
              {cycle && turn && turn.elapsed < 0 && (
                <section>
                  <small>Primera sesión · {prettyDate(cycle.start)}</small>
                  <h2>{title(schedule[0])}</h2>
                  <p>
                    {schedule[0].list.length} ejercicios ·{" "}
                    {scaled(schedule[0], turn.phase).list.reduce(
                      (v, m) => v + m.n,
                      0,
                    )}{" "}
                    series
                  </p>
                  <button className="wide" onClick={editStart}>
                    Cambiar fecha de inicio
                  </button>
                </section>
              )}
              {savedToday
                .filter((a) => !cycle || matchesToday(a))
                .map((a) => (
                  <Recap key={a.start} session={a} />
                ))}
              {!!day.list.length && (
                <>
                  {doneToday ? (
                    <section className="upcoming">
                      <h2>Próximos días</h2>
                      {[1, 2, 3].map((n) => {
                        const t = local(today);
                        t.setDate(t.getDate() + n);
                        const future = scheduled(d, date(t));
                        const heading = (
                          <>
                            <small>
                              {n === 1 ? "Mañana · " : ""}
                              {t.toLocaleDateString("es-CO", {
                                weekday: "short",
                                day: "numeric",
                                month: "short",
                              })}
                            </small>
                            <b>{title(future)}</b>
                          </>
                        );
                        return future.list.length ? (
                          <details key={n} className="row">
                            <summary>{heading}</summary>
                            {future.list.map((m, i) => (
                              <div key={i} className="between row">
                                <div>
                                  {m.name}
                                  <sub>
                                    {m.n} × {m.min}
                                    {m.max !== m.min ? "–" + m.max : ""}{" "}
                                    {label(m)}
                                  </sub>
                                </div>
                                <CopyName name={m.name} />
                              </div>
                            ))}
                          </details>
                        ) : (
                          <div className="row upcoming-off" key={n}>
                            {heading}
                          </div>
                        );
                      })}
                    </section>
                  ) : null}
                  {doneToday && (
                    <button
                      className="wide"
                      aria-expanded={shownPlan === finishedAt}
                      onClick={() =>
                        showPlan(
                          shownPlan === finishedAt ? undefined : finishedAt,
                        )
                      }
                    >
                      {shownPlan === finishedAt
                        ? "Ocultar plan de hoy"
                        : "Ver plan de hoy"}
                    </button>
                  )}
                  {(!doneToday || shownPlan === finishedAt) && (
                    <>
                      <p>
                        {day.list.length} ejercicios ·{" "}
                        {day.list.reduce((v, m) => v + m.n, 0)} series
                      </p>
                      <section>
                        {day.list.map((m, i) => (
                          <div key={i} className="between row launch-row">
                            <button
                              className="between launch"
                              onClick={() => {
                                if (
                                  confirm(
                                    "¿Empezar la sesión por " + m.name + "?",
                                  )
                                )
                                  start(day, names[wd], i);
                              }}
                            >
                              {m.name}
                              <small>
                                {m.n} × {m.min}
                                {m.max !== m.min ? "–" + m.max : ""} {label(m)}
                              </small>
                            </button>
                            <CopyName name={m.name} />
                          </div>
                        ))}
                      </section>
                    </>
                  )}
                  <button
                    className={doneToday ? "wide" : "primary"}
                    onClick={() => {
                      if (
                        !doneToday ||
                        confirm(
                          "Ya guardaste esta sesión. ¿Iniciar otra sin modificar la anterior?",
                        )
                      )
                        start(day, names[wd]);
                    }}
                  >
                    Empezar entrenamiento
                  </button>
                </>
              )}
              {cycle &&
                turn &&
                turn.elapsed >= 0 &&
                (turn.paused || day.list.length > 0) &&
                !d.sessions.some(
                  (log) => !log.trial && log.day === today && count(log),
                ) && (
                  <button
                    className="wide"
                    disabled={busy}
                    onClick={() => {
                      if (
                        !confirm(
                          turn.paused
                            ? "¿Recuperar la sesión de hoy?"
                            : "¿Mover la sesión de hoy y el resto del ciclo un día?",
                        )
                      )
                        return;
                      const delays = turn.paused
                        ? cycle.delays.filter((a) => a !== today)
                        : [...cycle.delays, today];
                      d.plans = d.plans.filter((p) => p.from !== today);
                      d.plans.push({
                        from: today,
                        week: schedule,
                        cycle: { ...cycle, delays },
                      });
                      save();
                    }}
                  >
                    {turn.paused ? "Deshacer aplazamiento" : "Aplazar a mañana"}
                  </button>
                )}
              {!day.list.length && (!turn || turn.elapsed >= 0) && (
                <section>
                  <Dumbbell size={32} />
                  <h2>{day.rest ? "Día de descanso" : "Prepara tu semana"}</h2>
                  <p>
                    {day.rest
                      ? "Puedes elegir otra rutina si hoy quieres entrenar."
                      : "Pega tu rutina o elige los ejercicios para cada día."}
                  </p>
                  <button className="primary" onClick={() => go(1)}>
                    Mi rutina
                  </button>
                </section>
              )}
              {schedule.some((a) => a.list.length > 0) && (
                <button className="wide" onClick={() => M("Entrenar otro día")}>
                  Entrenar otro día
                </button>
              )}
              <button
                className="wide"
                onClick={() => start(blank(), "Entrenamiento libre")}
              >
                Entrenamiento libre
              </button>
              {cycle && savedToday.some((a) => !matchesToday(a)) && (
                <details className="guidance">
                  <summary>Otros entrenamientos guardados hoy</summary>
                  {savedToday
                    .filter((a) => !matchesToday(a))
                    .map((a) => (
                      <Recap key={a.start} session={a} />
                    ))}
                </details>
              )}
            </>
          ) : (
            <>
              {s.day !== today && <p>Sesión abierta del {s.day}</p>}
              {x && (
                <>
                  <button
                    className="between step"
                    onClick={() => M("Ejercicios")}
                  >
                    Ejercicio {idx + 1} de {s.items.length}{" "}
                    <small>
                      {count(s)} de {s.items.flatMap((y) => y.rows).length}{" "}
                      series
                    </small>
                    <Ellipsis />
                  </button>
                  <progress
                    value={count(s)}
                    max={s.items.flatMap((y) => y.rows).length || 1}
                  />
                  <section className="work">
                    <div className="between">
                      <h2>{x.name}</h2>
                      <CopyName name={x.name} />
                      <button
                        aria-label="Historial y notas"
                        onClick={() => {
                          N(d.notes[noteKey] ?? "");
                          M("Historial y notas");
                        }}
                      >
                        <History size={21} />
                      </button>
                    </div>
                    <p>
                      {x.g} · {x.n} × {x.min}
                      {x.max !== x.min ? "–" + x.max : ""} {label(x)} · Pausa{" "}
                      {x.sec} s
                    </p>
                    {(x.pair ||
                      x.measure === "side" ||
                      x.measure === "time") && (
                      <p className="accent">
                        {[
                          x.pair ? "Peso por unidad (2)" : "",
                          x.measure === "side"
                            ? "Reps por lado (ambos lados)"
                            : x.measure === "time"
                              ? "Segundos sin volumen en kg"
                              : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                    {previous[0] && (
                      <sub>
                        Anterior ·{" "}
                        {previous[0].rows
                          .map((r) => description(x, r))
                          .join(" / ")}
                      </sub>
                    )}
                    {s && activePlan(d, s.day)?.cycle && (
                      <p className="accent">
                        {targetHint(
                          x,
                          previous[0],
                          rotation(activePlan(d, s.day)!.cycle!, s.day).phase,
                        )}
                      </p>
                    )}
                    {progression(x) && (
                      <details className="guidance">
                        <summary>Tu progresión</summary>
                        <p>{progression(x)}</p>
                      </details>
                    )}
                    {alternative(x) &&
                      !x.skip &&
                      x.rows.some((r) => !r.at && !r.warm) && (
                        <button
                          className="wide swap"
                          disabled={busy}
                          onClick={() => {
                            E(replacement(d, x));
                            M("Usar alternativa");
                          }}
                        >
                          Cambiar a {alternative(x)}
                        </button>
                      )}
                    {d.notes[noteKey] && <p>{d.notes[noteKey]}</p>}
                    {!x.skip && x.rows.some((r) => !r.at && !r.warm) ? (
                      <button
                        className="wide complete-action"
                        disabled={busy}
                        onClick={() => {
                          setBatch(
                            x.rows
                              .filter((r) => !r.at && !r.warm)
                              .map((r) => ({ ...r })),
                          );
                          M("Completar ejercicio");
                        }}
                      >
                        <Check size={19} /> Hice el ejercicio
                      </button>
                    ) : (
                      !next &&
                      !x.skip &&
                      effective(x).length > 0 && (
                        <p className="accent" role="status">
                          {busy ? "Guardando…" : "✓ Ejercicio completado"}
                        </p>
                      )
                    )}
                    <div className="grid muted">
                      <span>Serie</span>
                      <span>{kgLabel(x)}</span>
                      <span>{label(x)}</span>
                      <span>RIR</span>
                      <Check size={17} />
                    </div>
                    {x.rows.map((r, i) => (
                      <div
                        className={"grid " + (r === next ? "active" : "")}
                        key={i + ":" + r.at + ":" + idx}
                      >
                        <span>
                          {r.warm
                            ? "C"
                            : x.rows.slice(0, i + 1).filter((z) => !z.warm)
                                .length}
                        </span>
                        {r === next ? (
                          fields(r)
                        ) : (
                          <>
                            <span>{r.kg}</span>
                            <span>{r.r}</span>
                            <span>{r.rir || "–"}</span>
                          </>
                        )}
                        <button
                          aria-label={"Serie " + (i + 1)}
                          disabled={(x.skip || r !== next) && !r.at}
                          onClick={() => {
                            if (r.at) {
                              F({ ...r });
                              M("Corregir serie");
                            } else mark();
                          }}
                        >
                          {r.at ? <Check color="var(--ink-accent)" /> : "○"}
                        </button>
                      </div>
                    ))}
                    {x.rows.some((r) => r.at) && (
                      <button
                        className="wide"
                        disabled={busy}
                        onClick={() => editRecorded(s, idx)}
                      >
                        Editar ejercicio
                      </button>
                    )}
                    {next && !x.skip && (
                      <div
                        className="quick"
                        role="group"
                        aria-label="Ajustar la serie actual"
                      >
                        {(["kg", "r"] as const).map((k) => {
                          const step = k === "kg" ? 2.5 : 1;
                          const label =
                            k === "kg"
                              ? "2,5 kg"
                              : x.measure === "time"
                                ? "1 s"
                                : "1 rep";
                          const change = (delta: number) => {
                            next[k] = Math.max(
                              k === "kg" ? 0 : 1,
                              Math.min(
                                k === "kg" ? 9999 : 999,
                                Math.round((next[k] + delta) * 100) / 100,
                              ),
                            );
                            refresh();
                          };
                          return (
                            <div key={k}>
                              <button
                                aria-label={"Restar " + label}
                                onClick={() => change(-step)}
                              >
                                −
                              </button>
                              <span>{label}</span>
                              <button
                                aria-label={"Sumar " + label}
                                onClick={() => change(step)}
                              >
                                +
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <div className="line">
                      {["Serie", "Calentar"].map((a, i) => (
                        <button
                          key={a}
                          onClick={() => {
                            const row = {
                              kg: next?.kg ?? x.rows.at(-1)?.kg ?? 0,
                              r: x.min,
                              rir: "",
                              warm: !!i,
                              at: 0,
                            };
                            x.rows.splice(
                              i && next ? x.rows.indexOf(next) : x.rows.length,
                              0,
                              row,
                            );
                            save(s);
                          }}
                        >
                          <Plus size={16} />
                          {a}
                        </button>
                      ))}
                    </div>
                  </section>
                </>
              )}

              {x && (
                <div className="session-dock">
                  <button
                    className="dock-menu"
                    aria-label="Ver ejercicios"
                    onClick={() => M("Ejercicios")}
                  >
                    <ListChecks size={24} />
                  </button>
                  {x && next && !x.skip ? (
                    <button className="primary" disabled={busy} onClick={mark}>
                      Registrar{" "}
                      {next.warm
                        ? "calentamiento"
                        : "serie " + (effective(x).length + 1)}
                    </button>
                  ) : pending >= 0 ? (
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => select(pending)}
                    >
                      <span>Siguiente · {s.items[pending].name}</span>
                    </button>
                  ) : (
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={finish}
                    >
                      Finalizar entrenamiento
                    </button>
                  )}
                </div>
              )}
              {x &&
                next &&
                !x.skip &&
                s.items.some(
                  (y) => y !== x && !y.skip && y.rows.some((r) => !r.at),
                ) && (
                  <button
                    className="wide"
                    disabled={busy}
                    onClick={() => {
                      s.items.splice(idx, 1);
                      s.items.push(x);
                      select(
                        s.items.findIndex(
                          (y) => !y.skip && y.rows.some((r) => !r.at),
                        ),
                      );
                    }}
                  >
                    Dejar para después
                  </button>
                )}
              <button className="wide" onClick={() => add()}>
                + Agregar ejercicio
              </button>
              {x && (
                <button className="wide" onClick={() => M("Ejercicios")}>
                  Cambiar, saltar u ordenar
                </button>
              )}
              {(!x || pending >= 0) && (
                <button className="wide" disabled={busy} onClick={finish}>
                  Finalizar entrenamiento
                </button>
              )}
            </>
          )}
        </>
      )}
      {tab === 1 && (
        <>
          <h1>Mi rutina</h1>
          <p>
            {schedule.some((a) => a.rest || a.list.length)
              ? [
                  schedule.filter((a) => a.list.length).length +
                    " días de entrenamiento",
                  schedule.reduce(
                    (n, a) => n + a.list.reduce((v, m) => v + m.n, 0),
                    0,
                  ) + " series",
                ].join(" · ")
              : "Semana habitual"}
          </p>
          {cycle && turn && (
            <p>
              Ciclo de 8 días · Desde el {prettyDate(cycle.start)} · Series base
              {cycle.phases ? " · Inicio y descarga automáticos" : ""}
            </p>
          )}
          {cycle && (
            <button className="wide" disabled={busy} onClick={editStart}>
              Cambiar fecha de inicio
            </button>
          )}
          {schedule.map(pick)}
          <button className="primary" onClick={() => M("Pegar rutina")}>
            Pegar rutina
          </button>
        </>
      )}
      {tab === 2 && (
        <Calendar
          editRecorded={editRecorded}
          d={d}
          busy={busy}
          toggleTrial={(log) => {
            if (busy || !log.end) return;
            log.trial = !log.trial;
            save(log);
          }}
        />
      )}
      {tab === 3 && <Progress d={d} save={() => save()} />}
      <nav>
        {[House, Dumbbell, CalendarDays, TrendingUp].map((Icon, i) => (
          <button
            key={i}
            data-session={i === 0 && s && tab !== 0 ? "active" : undefined}
            aria-current={tab === i ? "page" : undefined}
            className={tab === i ? "on" : ""}
            onClick={() => go(i)}
          >
            <Icon size={21} />
            {["Hoy", "Rutina", "Calendario", "Progreso"][i]}
          </button>
        ))}
      </nav>
      {modal && (
        <div className="overlay">
          <article>
            <header className="between">
              <h2>{modal}</h2>
              <button
                aria-label="Cerrar"
                onClick={() => {
                  M("");
                  F(null);
                }}
              >
                <X />
              </button>
            </header>
            {modal === "Cambiar fecha de inicio" && cycle && (
              <>
                <p>El día 1 actual es el {prettyDate(cycle.start)}.</p>
                <label>
                  Nueva fecha del día 1
                  <input
                    type="date"
                    min={today}
                    value={newStart}
                    onChange={(e) => setNewStart(e.target.value)}
                  />
                </label>
                {newStart && newStart >= today && (
                  <section>
                    <small>{prettyDate(newStart)} · Día 1</small>
                    <h3>{title(schedule[0])}</h3>
                    <p>
                      Los entrenamientos registrados se conservan. El ciclo
                      vuelve a la primera vuelta y se reinician los
                      aplazamientos.
                    </p>
                    {newStart > today && (
                      <p>Hasta esa fecha no habrá sesiones programadas.</p>
                    )}
                  </section>
                )}
                {s && <p>Tu sesión abierta seguirá en curso.</p>}
                <button
                  className="primary"
                  disabled={
                    busy ||
                    !newStart ||
                    newStart < today ||
                    newStart === cycle.start
                  }
                  onClick={() => {
                    d.plans = d.plans.filter((p) => p.from !== today);
                    d.plans.push({
                      from: today,
                      week: schedule,
                      cycle: { ...cycle, start: newStart, delays: [] },
                    });
                    save();
                    go(0);
                  }}
                >
                  Guardar fecha
                </button>
              </>
            )}
            {modal === "Completar ejercicio" && x && (
              <>
                <h3>{x.name}</h3>
                <p>
                  Confirma las series pendientes. Puedes ajustar cada una. Para
                  peso corporal sin lastre, deja 0 kg.
                </p>
                {effective(x).length > 0 && (
                  <p>Las series ya guardadas se conservan.</p>
                )}
                {x.rows.some((r) => r.warm && !r.at) && (
                  <p>Se omitirán los calentamientos pendientes.</p>
                )}
                <div className="batch">
                  <small>Serie</small>
                  <small>{kgLabel(x)}</small>
                  <small>{label(x)}</small>
                  <small>RIR</small>
                </div>
                {batch.map((r, i) => (
                  <div className="batch" key={i}>
                    <span>{effective(x).length + i + 1}</span>
                    {fields(r)}
                  </div>
                ))}
                <button
                  className="primary"
                  disabled={busy}
                  onClick={finishExercise}
                >
                  Confirmar {batch.length}{" "}
                  {batch.length === 1 ? "serie" : "series"}
                </button>
                <button className="wide" onClick={() => M("")}>
                  Cancelar
                </button>
              </>
            )}
            {modal === "Entrenar otro día" &&
              schedule.map((a, i) => (a.list.length ? pick(a, i) : null))}
            {modal === "Pegar rutina" && (
              <>
                <details>
                  <summary>Formato de Excel</summary>
                  <p>{columns.join(" · ")}</p>
                  <p>
                    Copia las celdas en ese orden, con o sin encabezados.
                    Conserva las columnas vacías.
                  </p>
                </details>
                <input
                  type="file"
                  hidden
                  id="routine-file"
                  accept=".txt,.tsv,text/plain,text/tab-separated-values"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    try {
                      R(await file.text());
                    } catch {
                      alert("No se pudo leer el archivo. Prueba con un TXT.");
                    }
                  }}
                />
                <button
                  className="wide"
                  onClick={() =>
                    document.getElementById("routine-file")?.click()
                  }
                >
                  Abrir rutina TXT
                </button>
                <textarea
                  rows={8}
                  placeholder={
                    "Lunes - Empuje\nPress banca 4x8\nFondos 3x10\nMartes - Descanso"
                  }
                  value={raw}
                  onChange={(e) => R(e.target.value)}
                />
                <p>
                  Pega texto simple o copia las 11 columnas desde Excel. Solo se
                  reemplazan los días incluidos en el mismo formato. Para un
                  ciclo usa la tabla con Día 1 hasta Día 8 en la primera
                  columna. Cambiar de formato sustituye el plan completo.
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    const a = parse(raw, structuredClone(schedule));
                    setCycle(
                      a.week.length === 8
                        ? { start: today, delays: [], phases: true }
                        : undefined,
                    );
                    applyGroups(d, a);
                    U(a.issues);
                    S(a.seen);
                    W(a.week);
                    M("Revisar rutina");
                  }}
                >
                  Interpretar texto
                </button>
              </>
            )}
            {["Editar día", "Revisar rutina"].includes(modal) && (
              <>
                {modal === "Revisar rutina" && (
                  <button onClick={() => M("Pegar rutina")}>
                    ← Corregir texto
                  </button>
                )}
                {modal === "Revisar rutina" && draftCycle && (
                  <section>
                    <h3>Ciclo de 8 días</h3>
                    {draftCycle.start && (
                      <p className="accent">
                        Día 1 · {prettyDate(draftCycle.start)}
                        {draftCycle.start === today ? " (hoy)" : ""}
                      </p>
                    )}
                    <label>
                      Fecha del día 1
                      <input
                        type="date"
                        min={today}
                        value={draftCycle.start}
                        onChange={(e) =>
                          setCycle({ ...draftCycle, start: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={draftCycle.phases}
                        onChange={(e) =>
                          setCycle({ ...draftCycle, phases: e.target.checked })
                        }
                      />{" "}
                      Ajustar series automáticamente
                    </label>
                    <p>
                      Primera vuelta con máximo dos series por ejercicio. Sexta
                      vuelta con la mitad, redondeada hacia abajo. Mínimo una.
                      Las demás usan las series base.
                    </p>
                    <p>
                      Al guardar se sustituye el plan desde hoy. El historial se
                      conserva.
                    </p>
                  </section>
                )}
                {(!seen.length || issues.length > 0) && (
                  <div role="alert">
                    <p>Revisa el texto antes de guardar.</p>
                    {issues.map((msg, i) => (
                      <p className="invalid" key={i}>
                        {msg}
                      </p>
                    ))}
                  </div>
                )}
                {seen.some((i) => week[i].list.some((m) => m.source)) && (
                  <p>
                    Excel · Se usa el máximo de los rangos de series y descanso.
                    Revisa la medida y el peso inicial de cada ejercicio. El
                    historial compatible tiene prioridad. «kg c/u» supone dos
                    mancuernas.
                  </p>
                )}
                {problems > 0 ? (
                  <button className="wide accent" onClick={jump}>
                    Por revisar · {problems}
                  </button>
                ) : (
                  seen.length > 1 && (
                    <p>
                      {seen.reduce((v, i) => v + week[i].list.length, 0)}{" "}
                      ejercicios · Toca un día para editarlo
                    </p>
                  )
                )}
                {seen.map((i) => {
                  const a = week[i];
                  return (
                    <section
                      key={i}
                      className={a.rest ? "rest-day" : undefined}
                    >
                      <details
                        open={
                          seen.length === 1 || a.list.some((m) => !valid(m))
                        }
                      >
                        <summary>
                          {editNames[i]} ·{" "}
                          {a.rest ? "Descanso" : a.list.length + " ejercicios"}{" "}
                          {a.list.some((m) => !valid(m)) ? "⚠" : ""}
                        </summary>
                        {a.rest && !!a.list.length && (
                          <p className="invalid">
                            Desmarca descanso o quita los ejercicios.
                          </p>
                        )}
                        <input
                          placeholder="Nombre del día"
                          value={a.title}
                          onChange={(e) => {
                            a.title = e.target.value;
                            refresh();
                          }}
                        />
                        <label>
                          <input
                            type="checkbox"
                            checked={a.rest}
                            onChange={() => {
                              if (
                                !a.rest &&
                                a.list.length &&
                                !confirm("¿Quitar los ejercicios de este día?")
                              )
                                return;
                              a.rest = !a.rest;
                              if (a.rest) a.list = [];
                              else if (a.title === "Descanso") a.title = "";
                              refresh();
                            }}
                          />{" "}
                          Descanso
                        </label>
                        {a.list.map((m, j) => (
                          <div
                            className={valid(m) ? "block" : "block invalid"}
                            key={j}
                          >
                            {!valid(m) && (
                              <p>
                                {editNames[i]} ·{" "}
                                {m.name || "Ejercicio " + (j + 1)} ·{" "}
                                {message(m)}
                              </p>
                            )}
                            <Editor m={m} refresh={refresh} />
                            {m.source && (
                              <details className="original">
                                <summary>
                                  Datos de Excel · {m.source.reps}
                                </summary>
                                <p>
                                  {m.source.group} · {m.source.sets} series ·{" "}
                                  {m.source.rest} de pausa
                                </p>
                                <p>
                                  Peso inicial · {m.source.weight}{" "}
                                  {m.source.unit}
                                </p>
                                {m.source.alternative && (
                                  <p>Alternativa · {m.source.alternative}</p>
                                )}
                                {m.source.progression && (
                                  <p>Progresión · {m.source.progression}</p>
                                )}
                              </details>
                            )}
                            <div className="line">
                              <button
                                disabled={!j}
                                onClick={() => {
                                  a.list.splice(
                                    j - 1,
                                    0,
                                    ...a.list.splice(j, 1),
                                  );
                                  refresh();
                                }}
                              >
                                Subir
                              </button>
                              <button
                                onClick={() => {
                                  a.list.splice(j, 1);
                                  refresh();
                                }}
                              >
                                Quitar
                              </button>
                            </div>
                          </div>
                        ))}
                        {!a.rest && (
                          <button
                            className="wide"
                            onClick={() => {
                              a.list.push(move());
                              refresh();
                            }}
                          >
                            + Ejercicio
                          </button>
                        )}
                      </details>
                    </section>
                  );
                })}
                <button
                  className={!seen.length || issues.length ? "wide" : "primary"}
                  disabled={!seen.length || !!issues.length}
                  onClick={commit}
                >
                  Guardar rutina
                </button>
              </>
            )}
            {s && modal === "Ejercicios" && (
              <>
                {s.items.map((y, i) => (
                  <button
                    key={i}
                    className="wide"
                    aria-current={i === idx ? "step" : undefined}
                    onClick={() => select(i)}
                  >
                    {y.name} ·{" "}
                    {y.skip
                      ? "Saltado"
                      : y.rows.length && y.rows.every((r) => r.at)
                        ? "✓ Hecho"
                        : y.rows.some((r) => r.at)
                          ? effective(y).length + " series hechas"
                          : "Pendiente"}
                  </button>
                ))}
                {x && (
                  <>
                    <h3>{x.name}</h3>
                    <button
                      className="wide"
                      onClick={() => {
                        x.skip = !x.skip;
                        select(
                          x.skip
                            ? s.items.findIndex(
                                (y) => !y.skip && y.rows.some((r) => !r.at),
                              ) < 0
                              ? idx
                              : s.items.findIndex(
                                  (y) => !y.skip && y.rows.some((r) => !r.at),
                                )
                            : idx,
                        );
                      }}
                    >
                      {x.skip ? "Retomar" : "Saltar"}
                    </button>
                    {next && (
                      <button
                        className="wide"
                        onClick={() => {
                          x.rows.splice(x.rows.indexOf(next), 1);
                          save(s);
                          M("");
                        }}
                      >
                        Quitar serie pendiente
                      </button>
                    )}
                    <button className="wide" onClick={() => add(true)}>
                      Cambiar ejercicio
                    </button>
                    <button
                      className="wide"
                      disabled={!idx}
                      onClick={() => {
                        s.items.splice(idx - 1, 0, ...s.items.splice(idx, 1));
                        select(idx - 1);
                      }}
                    >
                      Subir posición
                    </button>
                  </>
                )}
              </>
            )}
            {s &&
              [
                "Agregar ejercicio",
                "Cambiar ejercicio",
                "Usar alternativa",
              ].includes(modal) && (
                <>
                  {modal === "Usar alternativa" && (
                    <p>
                      Solo esta sesión. Conservas lo registrado y pasas las
                      series pendientes al nuevo ejercicio. Verifica el peso, la
                      medida y la pausa.
                    </p>
                  )}
                  <Editor m={edit} refresh={refresh} />
                  <button
                    className="primary"
                    onClick={() => {
                      if (!valid(edit))
                        return alert(
                          "Revisa el nombre, grupo, series, repeticiones y descanso.",
                        );
                      let i = s.items.length;
                      if (modal !== "Agregar ejercicio" && x) {
                        if (
                          modal === "Usar alternativa" &&
                          norm(edit.name) === norm(x.name)
                        )
                          return alert("Selecciona un ejercicio diferente.");
                        i = idx;
                        if (x.rows.some((r) => r.at)) {
                          if (modal === "Usar alternativa") {
                            x.rows = x.rows.filter((r) => r.at);
                          } else x.skip = true;
                          i++;
                        } else s.items.splice(i, 1);
                      }
                      remember(d, edit);
                      s.items.splice(i, 0, item(d, edit));
                      select(i);
                    }}
                  >
                    Confirmar
                  </button>
                </>
              )}
            {x && modal === "Historial y notas" && (
              <>
                <h3>{x.name}</h3>
                {previous.map(({ s, rows }, i) => (
                  <p key={i}>
                    {s.day} · {rows.map((r) => description(x, r)).join(", ")}
                  </p>
                ))}
                <textarea
                  placeholder="Mi nota"
                  value={note}
                  onChange={(e) => N(e.target.value)}
                />
                <button
                  className="primary"
                  onClick={() => {
                    d.notes[noteKey] = note;
                    save();
                    M("");
                  }}
                >
                  Guardar nota
                </button>
              </>
            )}
            {modal === "Editar ejercicio" &&
              correction &&
              (() => {
                const { entry, log, position } = correction;
                const original = log.items[position];
                return (
                  <>
                    <p>
                      Solo cambia este registro del {prettyDate(log.day)}. La
                      rutina queda igual.
                    </p>
                    <label>
                      Nombre
                      <input
                        aria-label="Nombre del ejercicio"
                        list="catalog"
                        value={entry.name}
                        onChange={(e) => {
                          entry.name = e.target.value;
                          refresh();
                        }}
                      />
                    </label>
                    <label>
                      Grupo muscular
                      <select
                        value={entry.g}
                        onChange={(e) => {
                          entry.g = e.target.value;
                          refresh();
                        }}
                      >
                        {groups.map((g) => (
                          <option key={g}>{g}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Peso registrado
                      <select
                        aria-label="Peso registrado"
                        value={entry.pair ? "pair" : "total"}
                        onChange={(e) => {
                          entry.pair = e.target.value === "pair";
                          refresh();
                        }}
                      >
                        <option value="total">kg totales</option>
                        <option value="pair">
                          kg por unidad (dos mancuernas)
                        </option>
                      </select>
                    </label>
                    {Boolean(original.pair) !== Boolean(entry.pair) && (
                      <p className="accent">
                        Revisa cada peso. Los números no se convierten
                        automáticamente.
                      </p>
                    )}
                    <div className="line">
                      <small>Serie</small>
                      <small>{kgLabel(entry)}</small>
                      <small>{label(entry)}</small>
                      <small>RIR</small>
                    </div>
                    {entry.rows.map((r, i) =>
                      r.at ? (
                        <div className="line" key={i}>
                          <b>
                            {r.warm
                              ? "C"
                              : entry.rows
                                  .slice(0, i + 1)
                                  .filter((a) => !a.warm).length}
                          </b>
                          {fields(r, entry)}
                        </div>
                      ) : null,
                    )}
                    {entry.rows.some((r) => !r.at) && (
                      <p>
                        Revisa el peso de las series pendientes antes de
                        registrarlas.
                      </p>
                    )}
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={saveCorrection}
                    >
                      Guardar cambios
                    </button>
                  </>
                );
              })()}
            {draft && x && s && (
              <>
                <p>
                  {kgLabel(x)} · {label(x)} · RIR
                </p>
                <div className="line">{fields(draft)}</div>
                <button className="primary" onClick={mark}>
                  Guardar cambios
                </button>
                <button
                  onClick={() => {
                    if (confirm("¿Quitar esta serie?")) {
                      x.rows = x.rows.filter((r) => r.at !== draft.at);
                      save(s);
                      F(null);
                      M("");
                    }
                  }}
                >
                  Eliminar serie
                </button>
              </>
            )}
            {modal === "Ajustes" && (
              <>
                <section>
                  <h2>Apariencia</h2>
                  <div
                    className="theme-options"
                    role="group"
                    aria-label="Apariencia"
                  >
                    {(["light", "dark", "system"] as const).map((theme, i) => {
                      const Icon = [Sun, Moon, MonitorSmartphone][i];
                      return (
                        <button
                          key={theme}
                          aria-pressed={(d.theme ?? "dark") === theme}
                          onClick={() => {
                            d.theme = theme;
                            apply();
                            save();
                          }}
                        >
                          <Icon size={21} />
                          {["Claro", "Oscuro", "Sistema"][i]}
                        </button>
                      );
                    })}
                  </div>
                  <small>
                    {d.theme === "system"
                      ? "Cambia con el tema de tu dispositivo."
                      : "Elige Sistema para seguir el tema del iPhone."}
                  </small>
                </section>
                <Updates updates={updates} busy={busy} training={!!s} />
                <Backup d={d} save={(a) => save(undefined, a)} />
              </>
            )}
          </article>
        </div>
      )}
    </main>
  );
}
