import { useState } from "react";
import { Copy, X, ChartColumn, ChevronRight, ChevronLeft } from "lucide-react";
import { date, activePlan, local, type Data } from "./model";
import { review } from "./review";
const short = (day: string) =>
  local(day).toLocaleDateString("es-CO", { day: "numeric", month: "short" });
export function ReviewPanel({ d }: { d: Data }) {
  const [open, setOpen] = useState(false);
  const [length, L] = useState(activePlan(d, date())?.cycle ? 8 : 7);
  const [offset, O] = useState(0);
  const [copied, C] = useState("");
  if (!open)
    return (
      <button
        className="wide accent"
        onClick={() => {
          setOpen(true);
          O(0);
          C("");
        }}
      >
        <ChartColumn size={20} />
        Informe de progreso
        <ChevronRight size={18} />
      </button>
    );
  const { start, end, current, prev, logs, bars, text } = review(
    d,
    length,
    offset,
  );
  const max = Math.max(1, ...bars.map((b) => b.n));
  const delta = current.sets - prev.sets;
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      C("Copiado. Pégalo en tu chat cuando quieras.");
    } catch {
      const area = document.querySelector<HTMLTextAreaElement>("#report-text")!;
      area.closest("details")!.open = true;
      area.focus();
      area.select();
      C("Selecciona el texto y pulsa Copiar.");
    }
  }
  return (
    <div className="overlay">
      <article role="dialog" aria-label="Informe de progreso">
        <header className="between">
          <h2>Informe de progreso</h2>
          <button aria-label="Cerrar informe" onClick={() => setOpen(false)}>
            <X />
          </button>
        </header>
        <div className="line">
          {[7, 8].map((n) => (
            <button
              key={n}
              className={length === n ? "on" : ""}
              aria-pressed={length === n}
              onClick={() => {
                L(n);
                O(0);
                C("");
              }}
            >
              {n} días
            </button>
          ))}
        </div>
        <div className="between">
          <button
            aria-label="Periodo anterior"
            onClick={() => {
              O(offset + 1);
              C("");
            }}
          >
            <ChevronLeft />
          </button>
          <b>
            {short(start)} – {short(end)} · {end.slice(0, 4)}
          </b>
          <button
            aria-label="Periodo siguiente"
            disabled={!offset}
            onClick={() => {
              O(offset - 1);
              C("");
            }}
          >
            <ChevronRight />
          </button>
        </div>
        <section>
          <h3>Series efectivas por día</h3>
          <div className="review-bars">
            {bars.map((b) => (
              <div key={b.day} aria-label={b.day + " · " + b.n + " series"}>
                <b>{b.n}</b>
                <i
                  style={{
                    height: Math.max(3, (75 * b.n) / max),
                    opacity: b.n ? 1 : 0.2,
                  }}
                />
                <small>{b.day.slice(-2)}</small>
              </div>
            ))}
          </div>
          <p>
            {current.days} de {length} días con registro · {current.sets} series
          </p>
          <small>
            {prev.sets
              ? (delta > 0 ? "+" : "") +
                delta +
                " series frente a los " +
                length +
                " días anteriores."
              : "Sin registros en los " + length + " días anteriores."}
          </small>
        </section>
        <small>
          Solo sesiones finalizadas. Se excluyen pruebas y calentamientos. Los
          días sin datos aparecen en cero.
        </small>
        {logs.length ? (
          <>
            <p className="accent">
              Volumen ·{" "}
              {current.kg.toLocaleString("es-CO", { maximumFractionDigits: 2 })}{" "}
              kg
            </p>
            <details>
              <summary>Ver texto para el chat</summary>
              <textarea id="report-text" readOnly value={text} rows={9} />
            </details>
            <small>
              Incluye fechas, nombres de sesiones y ejercicios, series, cargas y
              RIR. No se envía automáticamente.
            </small>
            {logs.map((log, i) => (
              <section key={i}>
                <h3>{log.title}</h3>
                {log.moves.map((m, j) => (
                  <details key={j} className="row">
                    <summary>
                      {m.name}
                      <sub>{m.hint}</sub>
                    </summary>
                    <small>Objetivo · {m.target}</small>
                    <p>{m.actual}</p>
                    <small>Anterior · {m.previous}</small>
                  </details>
                ))}
              </section>
            ))}
            <button className="primary" onClick={copy}>
              <Copy size={18} />
              {copied.startsWith("Copiado")
                ? "Informe copiado"
                : "Copiar informe"}
            </button>
            <p role="status">{copied}</p>
          </>
        ) : (
          <p>
            Cuando finalices un entrenamiento con series efectivas, aparecerá
            aquí.
          </p>
        )}
      </article>
    </div>
  );
}
