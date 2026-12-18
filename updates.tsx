import React, { useEffect, useState } from "react";

const worker = navigator.serviceWorker;
const current = document.querySelector<HTMLScriptElement>(
  'script[type="module"][src]',
)?.src;

// Read the installed shell through the controlling worker, even without a network.
async function installedChange() {
  if (!worker?.controller || !current) return false;
  const response = await fetch("./index.html");
  if (!response.ok) throw Error();
  const page = new DOMParser().parseFromString(
    await response.text(),
    "text/html",
  );
  const path = page
    .querySelector('script[type="module"][src]')
    ?.getAttribute("src");
  if (!path) throw Error();
  return new URL(path, location.href).href !== current;
}
export function useUpdates() {
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("");
  const [checking, setChecking] = useState(false);
  useEffect(() => {
    if (!worker || !import.meta.env.PROD) return;
    let last = Date.now();
    function inspect() {
      installedChange()
        .then((changed) => {
          if (changed) setReady(true);
        })
        .catch(() => {});
    }
    function onResume() {
      if (document.visibilityState !== "visible") return;
      inspect();
      if (Date.now() - last < 60000 || !navigator.onLine) return;
      last = Date.now();
      worker
        .getRegistration()
        .then((reg) => reg?.update())
        .catch(() => {});
    }
    worker.addEventListener("controllerchange", inspect);
    document.addEventListener("visibilitychange", onResume);
    window.addEventListener("online", onResume);
    inspect();
    return () => {
      worker.removeEventListener("controllerchange", inspect);
      document.removeEventListener("visibilitychange", onResume);
      window.removeEventListener("online", onResume);
    };
  }, []);
  async function check() {
    setChecking(true);
    setStatus("Buscando actualizaciones…");
    try {
      if (await installedChange()) {
        setReady(true);
        return;
      }
      if (!navigator.onLine) {
        setStatus(
          "Sin conexión. Puedes seguir entrenando y volver a buscar más tarde.",
        );
        return;
      }
      const reg = await worker?.getRegistration();
      if (!reg) throw Error();
      await reg.update();
      if (await installedChange()) {
        setReady(true);
        return;
      }
      setStatus(
        reg.installing || reg.waiting || reg.active?.state === "activating"
          ? "Descargando la actualización…"
          : "No se encontraron versiones nuevas.",
      );
    } catch {
      setStatus(
        "No se pudo comprobar la versión. Inténtalo de nuevo con conexión.",
      );
    } finally {
      setChecking(false);
    }
  }
  return { ready, status, checking, check };
}
export function Updates({
  updates,
  busy,
  training,
}: {
  updates: ReturnType<typeof useUpdates>;
  busy: boolean;
  training: boolean;
}) {
  const { ready, status, checking, check } = updates;
  return (
    <section>
      <h2>{ready ? "Actualización lista" : "Actualizaciones"}</h2>
      <small>
        GymLog · Versión{" "}
        {current
          ?.split("/")
          .pop()
          ?.replace(/^index-|\.js$/g, "") || "local"}
      </small>
      {ready ? (
        <>
          <p>
            {training
              ? "Puedes seguir entrenando. Al recargar se conservan las series registradas, pero se descartan los valores sin registrar."
              : "La rutina y las series guardadas se conservan en este dispositivo."}
          </p>
          <button
            className="wide accent"
            disabled={busy}
            onClick={() => {
              if (
                !training ||
                confirm(
                  "¿Recargar ahora? Los valores sin registrar se perderán.",
                )
              )
                location.reload();
            }}
          >
            Aplicar actualización
          </button>
        </>
      ) : (
        <>
          <p role="status">
            {status || "Busca nuevas versiones sin desinstalar la app."}
          </p>
          <button className="wide" disabled={checking || busy} onClick={check}>
            Buscar actualizaciones
          </button>
        </>
      )}
    </section>
  );
}
