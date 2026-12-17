import { useEffect } from "react";
import { useState } from "react";
import {
  date,
  weekday,
  local,
  groups,
  plan,
  count,
  effective,
  norm,
  history,
  type Data,
  type Session,
  type Row,
} from "./model";
const fmt = (n: number) =>
  n.toLocaleString("es-CO", { maximumFractionDigits: 2 });
const vol = (rows: Row[]) => rows.reduce((v, r) => v + r.kg * r.r, 0);
const month = (delta: number) => {
  let t = new Date();
  return new Date(t.getFullYear(), t.getMonth() + delta, 1);
};
const volume = (s: Session) => vol(s.items.flatMap(effective));
export function Calendar({ d }: { d: Data }) {
  const [offset, O] = useState(0),
    [chosen, C] = useState(date());
  const start = month(offset),
    end = month(offset + 1);
  end.setDate(0);
  const prefix = date(start).slice(0, 7);
  const sessions = d.sessions.filter(
    (a) => a.day.startsWith(prefix) && count(a),
  );
  const rows = sessions.flatMap((s) =>
    s.items.flatMap((x) => effective(x).map(() => x.g)),
  );
  const dates = Array.from(
    { length: end.getDate() },
    (_, i) => prefix + "-" + String(i + 1).padStart(2, "0"),
  );
  const state = (a: string) => {
    if (sessions.some((s) => s.day === a)) return "Entrenado";
    const day = plan(d, a)[weekday(a)];
    return day.rest
      ? "Descanso"
      : day.list.length
        ? a < date()
          ? "Perdido"
          : "Pendiente"
        : "Sin plan";
  };
  const planned = dates.filter(
    (a) =>
      a <= date() &&
      plan(d, a)[weekday(a)].list.length &&
      state(a) !== "Pendiente",
  );
  const hits = planned.filter((a) => state(a) === "Entrenado").length;
  const stats = dates.map(state),
    trained = stats.filter((a) => a === "Entrenado").length,
    lost = stats.filter((a) => a === "Perdido").length;
  return (
    <>
      <div className="between">
        <button
          onClick={() => {
            O(offset - 1);
            C("");
          }}
        >
          ‹
        </button>
        <h2>
          {start.toLocaleDateString("es", { month: "long", year: "numeric" })}
        </h2>
        <button
          onClick={() => {
            O(offset + 1);
            C("");
          }}
        >
          ›
        </button>
      </div>
      <section>
        <div className="cal">
          {"LMXJVSD".split("").map((a, i) => (
            <small key={i}>{a}</small>
          ))}
          {Array.from({ length: weekday(date(start)) }, (_, i) => (
            <span key={i} />
          ))}
          {dates.map((a, i) => (
            <button
              key={a}
              aria-label={a + " " + stats[i]}
              className={stats[i] + (a === chosen ? " chosen" : "")}
              onClick={() => C(a)}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <small>● Entrenado　○ Descanso　× Perdido</small>
      </section>
      {chosen && (
        <section>
          <h2>
            {local(chosen).getDate()} · {state(chosen)}
          </h2>
          {sessions
            .filter((a) => a.day === chosen)
            .map((a) => (
              <div key={a.start}>
                <h3>{a.title}</h3>
                <p>
                  {a.end
                    ? Math.round((a.end - a.start) / 60000) + " min"
                    : "En curso"}{" "}
                  · {fmt(volume(a))} kg
                </p>
                {a.items.map((x, i) => (
                  <div className="row" key={i}>
                    {x.name}
                    <sub>
                      {x.rows
                        .filter((r) => r.at)
                        .map(
                          (r) =>
                            (r.warm ? "C " : "") +
                            r.kg +
                            " kg × " +
                            r.r +
                            (r.rir ? " RIR " + r.rir : ""),
                        )
                        .join(" · ") || "Sin series"}
                    </sub>
                  </div>
                ))}
              </div>
            ))}
        </section>
      )}
      <h2>Resumen mensual</h2>
      <p>
        {trained} días entrenados · {lost} perdidos ·{" "}
        {fmt(sessions.reduce((v, a) => v + volume(a), 0))} kg
      </p>
      <p>
        Cumplimiento ·{" "}
        {planned.length
          ? fmt((100 * hits) / planned.length) + " % de días previstos"
          : "Sin días evaluables"}
      </p>
      <section>
        <h2>Series por grupo</h2>
        <p>{rows.length} series efectivas · sin calentamientos</p>
        {groups
          .map((g) => ({ g, n: rows.filter((a) => a === g).length }))
          .sort((a, b) => b.n - a.n)
          .map(({ g, n }) => (
            <div key={g} className="row">
              <div className="between">
                {g}
                <small>
                  {n} {n === 1 ? "serie" : "series"} ·{" "}
                  {fmt((n * 100) / (rows.length || 1))} %
                </small>
              </div>
              <progress max={rows.length || 1} value={n} />
            </div>
          ))}
      </section>
    </>
  );
}
import { z } from "zod";
import { valid } from "./model";
const pos = z.number().nonnegative(),
  time = z.int().min(0),
  str = z.string();
const base = z.object({
  source: z
    .object({
      group: str,
      alternative: str,
      sets: str,
      reps: str,
      rest: str,
      weight: str,
      unit: str,
      progression: str,
    })
    .optional(),
  name: str,
  g: str,
  n: pos,
  min: pos,
  max: pos,
  sec: pos,
});
const row = z
  .object({
    kg: pos.max(9999),
    r: z.int().min(0).max(9999),
    rir: z.enum(["", "0", "1", "2", "3", "4+"]),
    at: time,
    warm: z.boolean(),
  })
  .refine((r) => !r.at || (r.r >= 1 && r.r <= 999));
const day = z
  .object({ title: str, rest: z.boolean(), list: z.array(base.refine(valid)) })
  .refine((a) => !a.rest || !a.list.length);
const session = z.object({
  title: str,
  day: z.iso.date(),
  start: time.positive(),
  end: time,
  items: z.array(
    base.extend({ skip: z.boolean(), rows: z.array(row) }).refine(valid),
  ),
});
const schema = z
  .object({
    v: z.literal(1),
    backup: time,
    theme: z.enum(["dark", "light", "system"]).optional(),
    timer: z.int(),
    duration: z.int().nonnegative().optional(),
    notes: z.record(str, str),
    body: z.record(z.iso.date(), pos.positive()),
    sessions: z.array(session),
    plans: z.array(
      z.object({ from: z.iso.date(), week: z.array(day).length(7) }),
    ),
  })
  .refine(
    (a) =>
      a.sessions.filter((s) => !s.end).length <= 1 &&
      a.sessions.every((s, i) => !i || s.start > a.sessions[i - 1].start) &&
      a.plans.every((p, i) => !i || p.from > a.plans[i - 1].from),
  );
export function Backup({ d, save }: { d: Data; save: (d?: Data) => void }) {
  const [ready, Ready] = useState(false);
  useEffect(() => {
    navigator.serviceWorker?.ready.then(() => Ready(true));
  }, []);
  const [incoming, I] = useState<Data>(),
    [msg, M] = useState("");
  function download() {
    const now = Date.now(),
      a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ ...d, backup: now })], {
        type: "application/json",
      }),
    );
    a.download = "GymLog-" + date() + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    d.backup = now;
    save();
    M("Descarga iniciada. Comprueba que el archivo esté guardado en Archivos.");
  }
  return (
    <>
      <section>
        <p className="accent">
          {ready
            ? "Lista para usar sin conexión"
            : "Abre la app con internet para preparar el modo sin conexión."}
        </p>
        <h2>Respaldo local</h2>
        <p>
          Última exportación ·{" "}
          {d.backup ? new Date(d.backup).toLocaleDateString("es-CO") : "Nunca"}
        </p>
        <p>
          Guarda una copia en Archivos o iCloud Drive. Aviso después de 14 días.
        </p>
        <button className="primary" onClick={download}>
          Exportar JSON
        </button>
        <label>
          Importar JSON
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              I(undefined);
              M("");
              if (file)
                try {
                  I(schema.parse(JSON.parse(await file.text())));
                } catch {
                  M("Archivo inválido. No se modificó ningún dato.");
                }
            }}
          />
        </label>
        <p className="accent">{msg}</p>
        {incoming && (
          <>
            <h3>Verifica tu copia</h3>
            <p>
              {incoming.plans.length} versiones · {incoming.sessions.length}{" "}
              sesiones · {incoming.sessions.reduce((v, a) => v + count(a), 0)}{" "}
              series · {incoming.sessions.flatMap((a) => a.items).length}{" "}
              ejercicios registrados
            </p>
            <button
              className="wide"
              onClick={() => {
                if (
                  confirm(
                    "Se reemplazarán todos los datos de este dispositivo. ¿Continuar?",
                  )
                )
                  save(incoming);
              }}
            >
              Restaurar y reemplazar
            </button>
          </>
        )}
      </section>
      <p>GymLog · Tinta y mandarina · v1</p>
    </>
  );
}
function Chart({ points }: { points: { day: string; y: number }[] }) {
  const [focus, F] = useState(-1);
  if (!points.length) return <p>Sin registros en este periodo.</p>;
  const max = Math.max(...points.map((a) => a.y)),
    min = Math.min(...points.map((a) => a.y)),
    last = points[focus] ?? points.at(-1)!;
  const xy = points.map(({ y }, i) => [
    points.length === 1 ? 160 : 10 + (300 * i) / (points.length - 1),
    max === min ? 65 : 120 - (105 * (y - min)) / (max - min),
  ]);
  return (
    <>
      <p>{last.day}</p>
      <strong>{fmt(last.y)} kg</strong>
      <svg
        viewBox="0 0 320 140"
        width="100%"
        role="img"
        aria-label="Evolución en kg"
        onPointerDown={(e) => {
          let box = e.currentTarget.getBoundingClientRect();
          F(
            Math.max(
              0,
              Math.min(
                points.length - 1,
                Math.round(
                  ((((e.clientX - box.left) / box.width) * 320 - 10) / 300) *
                    (points.length - 1),
                ),
              ),
            ),
          );
        }}
      >
        {[15, 50, 85, 120].map((y) => (
          <path key={y} d={"M10 " + y + "H310"} stroke="var(--line)" />
        ))}
        <polyline
          points={xy.map((a) => a.join(",")).join(" ")}
          fill="none"
          stroke="var(--ink-accent)"
          strokeWidth="3"
        />
        {xy.map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={focus === i ? 6 : 3.5}
            fill={focus === i ? "currentColor" : "var(--ink-accent)"}
          />
        ))}
      </svg>
      <div className="between">
        <small>{points[0].day}</small>
        <small>{points.at(-1)!.day}</small>
      </div>
    </>
  );
}
const maxKg = (rows: Row[]) => Math.max(0, ...rows.map((r) => r.kg));
export function Progress({ d, save }: { d: Data; save: () => void }) {
  const names = [
    ...new Set(
      d.sessions.flatMap((a) =>
        a.items.filter((x) => effective(x).length).map((x) => x.name),
      ),
    ),
  ];
  const [choice, H] = useState(names[0] ?? ""),
    [mode, B] = useState(0),
    [kg, K] = useState(""),
    [period, P] = useState(0);
  const hist = history(d, choice);
  const all = hist.flatMap((a) => a.rows);
  const series = Array.from(new Set(hist.map((a) => a.s))).map((s) => ({
    s,
    rows: hist.filter((a) => a.s === s).flatMap((a) => a.rows),
  }));
  const points = (
    mode === 2
      ? Object.entries(d.body)
          .sort()
          .map(([day, y]) => ({ day, y }))
      : series.map(({ s, rows }) => ({
          day: s.day,
          y: mode ? vol(rows) : maxKg(rows),
        }))
  ).filter((a) => !period || a.day >= date(month(1 - period)));
  const prev = month(-1);
  prev.setDate(
    Math.min(
      new Date().getDate(),
      new Date(month(0).getTime() - 86400000).getDate(),
    ),
  );
  const range = (a: string, b: string) =>
    series.filter(({ s }) => s.day >= a && s.day <= b).flatMap((a) => a.rows);
  const current = range(date(month(0)), date()),
    past = range(date(month(-1)), date(prev));
  const last = hist.at(-1),
    pr = all.toSorted((a, b) => b.kg - a.kg || b.r - a.r)[0];
  return (
    <>
      <h1>Progreso</h1>
      <div className="line">
        {["Peso máx.", "Volumen", "Corporal"].map((a, i) => (
          <button
            className={mode === i ? "on" : ""}
            key={i}
            onClick={() => B(i)}
          >
            {a}
          </button>
        ))}
      </div>
      {mode === 2 ? (
        <>
          <h2>Peso corporal</h2>
          <div className="line">
            <input
              inputMode="decimal"
              placeholder="Peso en kg"
              value={kg}
              onChange={(e) => K(e.target.value)}
            />
            <button
              onClick={() => {
                const n = Number(kg.replace(",", "."));
                if (!(n > 0 && n < 1000)) return alert("Revisa los kg");
                d.body[date()] = n;
                save();
                K("");
              }}
            >
              Guardar hoy
            </button>
          </div>
        </>
      ) : names.length ? (
        <select value={choice} onChange={(e) => H(e.target.value)}>
          {names.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      ) : (
        <p>Registra tu primera serie efectiva para consultar el progreso.</p>
      )}
      <section>
        <p>
          {
            ["Peso máximo por sesión", "Volumen por sesión", "Peso corporal"][
              mode
            ]
          }
        </p>
        <Chart points={points} key={choice + ":" + mode + ":" + period} />
        <div className="line">
          {[1, 3, 6, 12, 0].map((n) => (
            <button
              key={n}
              className={period === n ? "on" : ""}
              onClick={() => P(n)}
            >
              {n ? n + "M" : "Todo"}
            </button>
          ))}
        </div>
      </section>
      {mode !== 2 && pr && (
        <>
          <section>
            <h2>Este mes</h2>
            <p>
              Comparado con {date(month(-1))} a {date(prev)}
            </p>
            {[maxKg, vol].map((calc, i) => {
              const a = calc(current),
                b = calc(past);
              return (
                <div key={i} className="row">
                  {i ? "Volumen" : "Peso máximo"} · {fmt(a)} kg
                  <sub>
                    {b && current.length
                      ? fmt((a / b - 1) * 100) + " % vs. " + fmt(b) + " kg"
                      : "Sin referencia"}
                  </sub>
                </div>
              );
            })}
          </section>
          <section>
            <h2>Récords personales</h2>
            <p>
              Mayor carga · {pr.kg} kg × {pr.r}
            </p>
            <p>
              Volumen por sesión ·{" "}
              {fmt(Math.max(...series.map((a) => vol(a.rows))))} kg
            </p>
            <p>
              1RM estimado ·{" "}
              {fmt(
                Math.max(
                  0,
                  ...all
                    .filter((r) => r.r <= 10)
                    .map((r) => (r.r === 1 ? r.kg : r.kg * (1 + r.r / 30))),
                ),
              ) || "—"}{" "}
              kg
            </p>
            <small>
              Epley, series de 1 a 10 repeticiones. Se usa la carga registrada.
            </small>
          </section>
          {last &&
            last.s.end > 0 &&
            last.rows.length >= last.x.n &&
            last.rows.every(
              (r) => r.r >= last.x.max && r.kg === last.rows[0].kg && r.kg > 0,
            ) && (
              <section>
                <h2>Próxima sesión</h2>Completaste el rango. Si mantienes la
                técnica, considera {fmt(last.rows[0].kg + 2.5)} kg.
              </section>
            )}
        </>
      )}
    </>
  );
}
