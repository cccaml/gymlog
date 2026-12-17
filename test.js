import { preview } from "vite";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4174, strictPort: true },
});
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { columns, days, local, date, weekday } from "./model.ts";
const browser = await (process.env.WEBKIT ? webkit : chromium).launch({
  executablePath: process.env.CHROME || undefined,
  args: [],
});
const ctx = await browser.newContext({
  viewport: { width: 402, height: 874 },
  isMobile: true,
  hasTouch: true,
});
let p = await ctx.newPage();
p.setDefaultTimeout(3500);
p.on("pageerror", console.error);
const url = "http://127.0.0.1:4174/",
  click = (t) => p.getByText(t, { exact: true }).first().click(),
  has = (t) => p.getByText(t, { exact: true }).first().waitFor(),
  btn = (t) => p.getByRole("button", { name: t, exact: true }).first().click();
try {
  await p.goto(url);
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await btn("Ajustes");
  await click("Sistema");
  for (const colorScheme of ["dark", "light"]) {
    await p.emulateMedia({ colorScheme });
    await p.locator("html[data-theme=" + colorScheme + "]").waitFor();
  }
  await click("Oscuro");
  await click("Claro");
  await btn("Cerrar");
  await p.reload();
  await p.locator("html[data-theme=light]").waitFor();
  await click("Rutina");
  const example = [
    days[(weekday(date()) + 1) % 7],
    "Demo",
    "Core",
    "Ejemplo",
    "Variante",
    "2-3",
    "10-15",
    "45-60 s",
    "2,5",
    "kg",
    "Nota de ejemplo",
  ];
  await click("Pegar rutina");
  await p.locator("textarea").fill(example.slice(1).join("\t"));
  await click("Interpretar texto");
  assert.ok(await p.getByText("Guardar rutina", { exact: true }).isDisabled());
  await click("← Corregir texto");
  const table = columns.join("\t") + "\n" + example.join("\t");
  await p.locator("textarea").fill(table);
  await click("Interpretar texto");
  await p.locator(".original summary").click();
  await has("Alternativa · Variante");
  await btn("Cerrar");
  assert.equal(await p.locator(".pick").filter({ hasText: "Demo" }).count(), 0);
  await click("Pegar rutina");
  await p.locator("textarea").fill(table);
  await click("Interpretar texto");
  await click("Guardar rutina");
  await p.locator(".pick").filter({ hasText: "Demo" }).waitFor();
  const friday = p.locator(".pick").nth(weekday(date()));
  await friday.click();
  const rest = p.getByRole("checkbox");
  await rest.check();
  await p.locator("article section.rest-day").waitFor();
  await click("Guardar rutina");
  await p.locator(".pick.rest-day svg.lucide-moon").waitFor();
  await p.evaluate(() => document.fonts.ready.then(() => true));
  assert.equal(
    await p
      .locator(".pick small")
      .last()
      .evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          getComputedStyle(el).whiteSpace === "nowrap",
      ),
    true,
  );
  await friday.click();
  await rest.uncheck();
  await click("Guardar rutina");
  await p.locator(".pick.rest-day").waitFor({ state: "detached" });
  await click("Pegar rutina");
  const name = days[weekday(date())];
  const paste = async (s) => {
    await p.locator("textarea").fill(name + " - Empuje\n" + s);
    await click("Interpretar texto");
  };
  await paste("Press banca 3x8-10\nFondos 2x10");
  await click("Guardar rutina");
  await has(name + " · Fondos · Elige el grupo muscular.");
  await p.getByLabel("Grupo").last().selectOption("Pecho");
  await btn("Cerrar");
  assert.equal(await p.getByText("Empuje").count(), 0);
  await click("Pegar rutina");
  await paste("Press banca 3x8-10");
  await click("Guardar rutina");
  await click("Hoy");
  await click("Empezar entrenamiento");
  await p.getByLabel("Peso", { exact: true }).fill("60");
  await btn("Sumar 2,5 kg");
  await btn("Sumar 1 rep");
  assert.equal(
    await p.getByLabel("Peso", { exact: true }).inputValue(),
    "62.5",
  );
  assert.equal(
    await p.getByLabel("Repeticiones", { exact: true }).inputValue(),
    "9",
  );
  await btn("Restar 2,5 kg");
  await btn("Restar 1 rep");
  await click("Registrar serie 1");
  await has("Registrar serie 2");
  await p.locator(".session-dock .primary:enabled").waitFor();
  await p.evaluate(() => document.fonts.ready.then(() => true));
  await p.screenshot({ path: "../GymLog-UX.png" });
  await btn("Ajustes");
  await click("Oscuro");
  await btn("Cerrar");
  await p.screenshot({ path: "../GymLog-Oscuro.png" });
  await ctx.setOffline(true);
  await p.close();
  p = await ctx.newPage();
  p.setDefaultTimeout(3500);
  p.on("pageerror", console.error);
  p.on("requestfailed", (r) => console.log(r.url(), r.failure()));
  p.on("console", (m) => console.log(m.text()));
  await p.goto(url);
  await has("Registrar serie 2");
  await has("60");
  await has("Saltar");
  p.on("dialog", (a) => a.accept());
  await click("Finalizar entrenamiento");
  await click("Empezar entrenamiento");
  assert.equal(await p.getByLabel("Peso", { exact: true }).inputValue(), "60");
  await click("Finalizar entrenamiento");
  await click("Rutina");
  await click("Pegar rutina");
  await paste("Remo con barra 3x10");
  await click("Guardar rutina");
  await ctx.setOffline(false);
  console.log("Fase 1 OK");
  await click("Calendario");
  await p
    .locator(".row")
    .filter({ hasText: "Press de banca" })
    .first()
    .waitFor();
  await has("1 serie · 100 %");
  await has("60 kg × 8");
  await click("‹");
  await has("0 series efectivas · sin calentamientos");
  await click("›");
  await has("1 serie · 100 %");
  console.log("Fase 2 OK");
  await click("Progreso");
  await has("Mayor carga · 60 kg × 8");
  await has("Volumen por sesión · 480 kg");
  await click("Corporal");
  await p.getByPlaceholder("Peso en kg").fill("72,5");
  await click("Guardar hoy");
  await has("72,5 kg");
  await btn("Ajustes");
  const dl = p.waitForEvent("download");
  await click("Exportar JSON");
  const path = await (await dl).path();
  const upload = p.locator("input[type=file]");
  await upload.setInputFiles({
    name: "mal.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"v":1}'),
  });
  await has("Archivo inválido. No se modificó ningún dato.");
  const data = JSON.parse((await import("node:fs")).readFileSync(path));
  assert.equal(
    data.plans.at(-1).week[(weekday(date()) + 1) % 7].list[0].source.weight,
    "2,5",
  );
  data.body[date()] = 75;
  await upload.setInputFiles({
    name: "bien.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await Promise.all([p.waitForEvent("load"), click("Restaurar y reemplazar")]);
  await click("Progreso");
  await click("Corporal");
  await has("75 kg");
  await click("Rutina");
  await p.locator(".pick").filter({ hasText: "Demo" }).click();
  await p.locator(".original summary").click();
  await has("Progresión · Nota de ejemplo");
  await btn("Cerrar");
  console.log("Fase 3 OK");
  await click("Rutina");
  await click("Pegar rutina");
  await paste("Flexiones 3x12");
  await click("Guardar rutina");
  await click("Hoy");
  await click("Empezar entrenamiento");
  await click("Hice el ejercicio");
  await has("Confirmar 3 series");
  await click("Cancelar");
  await click("Registrar serie 1");
  await click("Hice el ejercicio");
  await p.locator("article").getByLabel("Repeticiones").last().fill("9");
  await click("Confirmar 2 series");
  await has("✓ Ejercicio completado");
  await p.reload();
  await has("✓ Ejercicio completado");
  assert.deepEqual(
    await p.locator(".grid:not(.muted) span:nth-child(3)").allTextContents(),
    ["12", "12", "9"],
  );
  console.log("Flexiones OK");
  await click("Finalizar entrenamiento");
  await p.locator(".recap").first().getByText("33", { exact: true }).waitFor();
  await click("Rutina");
  await click("Pegar rutina");
  await paste("Flexiones 3x12\nSentadilla 3x10");
  await click("Guardar rutina");
  await click("Hoy");
  await click("Empezar entrenamiento");
  await click("Dejar para después");
  await p.locator(".work h2").getByText("Sentadilla").waitFor();
  await click("Hice el ejercicio");
  await click("Confirmar 3 series");
  await has("✓ Ejercicio completado");
  await click("Siguiente · Flexiones");
  await p.locator(".work h2").getByText("Flexiones").waitFor();
  console.log("Resumen y posponer OK");
  await click("Finalizar entrenamiento");
  await click("Rutina");
  await click("Pegar rutina");
  const sample = [
    [
      name,
      "Medidas",
      "Pecho",
      "Prueba par",
      "Ejercicio auxiliar",
      "2",
      "8",
      "75 s",
      "12,5",
      "kg c/u",
      "Mantener el objetivo",
    ],
    [
      name,
      "Medidas",
      "Core",
      "Prueba tiempo",
      "",
      "1",
      "30 s",
      "45 s",
      "-",
      "peso corporal",
      "",
    ],
    [
      name,
      "Medidas",
      "Core",
      "Prueba lado",
      "",
      "1",
      "10/lado",
      "60 s",
      "5",
      "kg",
      "",
    ],
  ];
  await p.locator("textarea").fill(sample.map((a) => a.join("\t")).join("\n"));
  await click("Interpretar texto");
  await click("Guardar rutina");
  await click("Hoy");
  await click("Empezar entrenamiento");
  assert.equal(
    await p.getByLabel("Peso", { exact: true }).inputValue(),
    "12.5",
  );
  await click("Registrar serie 1");
  await has("Registrar serie 2");
  await p.locator(".rest strong").filter({ hasText: /01:1/ }).waitFor();
  for (const n of ["tiempo", "lado", "fin"]) {
    await click("Hice el ejercicio");
    await click("Confirmar 1 serie");
    await has("✓ Ejercicio completado");
    if (n !== "fin") {
      await click("Siguiente · Prueba " + n);
      await has(n === "tiempo" ? "s" : "Lado");
    }
  }
  await click("Finalizar entrenamiento");
  const recap = p.locator(".recap").first();
  await recap.getByText("500", { exact: true }).waitFor();
  await recap.getByText("36", { exact: true }).waitFor();
  await has("Tiempo bajo esfuerzo · 30 s");
  await click("Progreso");
  await p
    .locator("main select")
    .selectOption({ label: "Prueba tiempo · segundos" });
  await has("Mejor serie · 30 s");
  assert.equal(await p.getByText(/1RM estimado/).count(), 0);
  await p.locator("main select").selectOption({ label: "Prueba par · kg c/u" });
  await has("Volumen por sesión · 400 kg");
  await has("Mantener el objetivo");
  assert.equal(await p.getByText("Próxima sesión").count(), 0);
  await click("Calendario");
  await has("Series por tiempo · 30 s");
  await btn("Ajustes");
  const secondDownload = p.waitForEvent("download");
  await click("Exportar JSON");
  const secondPath = await (await secondDownload).path();
  await p.locator("input[type=file]").setInputFiles({
    name: "copy.json",
    mimeType: "application/json",
    buffer: (await import("node:fs")).readFileSync(secondPath),
  });
  await Promise.all([p.waitForEvent("load"), click("Restaurar y reemplazar")]);
  await p.locator(".recap").first().getByText("500", { exact: true }).waitFor();
  await has("Tiempo bajo esfuerzo · 30 s");
  console.log("Registro, pausa, respaldo y métricas de Excel OK");
  await click("Hoy");
  await click("Empezar entrenamiento");
  await click("Tu progresión");
  await has("Mantener el objetivo");
  await click("Cambiar a Ejercicio auxiliar");
  await btn("Cerrar");
  await has("Registrar serie 1");
  await click("Registrar serie 1");
  await has("Registrar serie 2");
  await click("Cambiar a Ejercicio auxiliar");
  assert.equal(await p.getByLabel("n", { exact: true }).inputValue(), "1");
  await p.getByLabel("Grupo", { exact: true }).selectOption("Espalda");
  await click("Confirmar");
  await p.locator(".work h2").getByText("Ejercicio auxiliar").waitFor();
  assert.equal(await p.getByLabel("Peso", { exact: true }).inputValue(), "0");
  await click("Hice el ejercicio");
  await click("Confirmar 1 serie");
  await has("✓ Ejercicio completado");
  await click("Finalizar entrenamiento");
  const latest = p.locator(".recap").first();
  await latest.locator("summary").click();
  await latest.locator(".row").filter({ hasText: "Prueba par" }).waitFor();
  await latest
    .locator(".row")
    .filter({ hasText: "Ejercicio auxiliar" })
    .waitFor();
  await latest.getByText("200", { exact: true }).waitFor();
  await p.reload();
  await click("Rutina");
  await click("Pegar rutina");
  await paste("Ejercicio auxiliar 3x8");
  assert.equal(
    await p.getByLabel("Grupo", { exact: true }).inputValue(),
    "Espalda",
  );
  await btn("Cerrar");
  await click("Hoy");
  await click("Empezar entrenamiento");
  await has("Cambiar a Ejercicio auxiliar");
  console.log(
    "Alternativa parcial, cancelación, progresión y grupo guardado OK",
  );
  const saved = () => p.locator('main[aria-busy="false"]').waitFor();
  const current = async (title) => {
    await p.locator(".work h2").getByText(title, { exact: true }).waitFor();
    await saved();
  };
  for (const theme of ["Claro", "Oscuro"]) {
    await btn("Ajustes");
    await click(theme);
    await btn("Cerrar");
    await saved();
    assert.ok(
      await p.evaluate(() => {
        const menu = document
          .querySelector(".dock-menu")
          .getBoundingClientRect();
        const action = document
          .querySelector(".session-dock .primary")
          .getBoundingClientRect();
        const top = document.querySelector("nav").getBoundingClientRect().top;
        return (
          menu.height >= 44 &&
          menu.width >= 44 &&
          menu.right < action.left &&
          action.bottom <= top &&
          action.right <= innerWidth &&
          document.body.scrollWidth <= innerWidth
        );
      }),
    );
  }
  await btn("Ver ejercicios");
  await p.locator("article button").filter({ hasText: "Prueba lado" }).click();
  await current("Prueba lado");
  await ctx.setOffline(true);
  await p.reload();
  await current("Prueba lado");
  await ctx.setOffline(false);
  await click("Rutina");
  await p.locator("nav [data-session=active]").waitFor();
  await click("Hoy");
  await current("Prueba lado");
  await btn("Ajustes");
  const exporting = p.waitForEvent("download");
  await click("Exportar JSON");
  const raw = JSON.parse(
    (await import("node:fs")).readFileSync(await (await exporting).path()),
  );
  const open = raw.sessions.at(-1);
  assert.equal(open.cursor, 2);
  const restore = async (data) => {
    await p
      .locator("input[type=file]")
      .setInputFiles({
        name: "restore.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(data)),
      });
    await Promise.all([
      p.waitForEvent("load"),
      click("Restaurar y reemplazar"),
    ]);
  };
  await restore(raw);
  await current("Prueba lado");
  await btn("Ajustes");
  const legacy = {
    v: 1,
    backup: 0,
    notes: {},
    timer: 0,
    body: {},
    plans: [],
    sessions: [
      {
        title: "Prueba",
        day: date(),
        start: Date.now(),
        end: 0,
        items: ["Uno", "Dos", "Tres"].map((name, i) => ({
          name,
          g: "Pecho",
          n: 1,
          min: 8,
          max: 10,
          sec: 30,
          skip: i === 1,
          rows: [
            { kg: 5, r: 9, rir: "", warm: false, at: i === 0 ? Date.now() : 0 },
          ],
        })),
      },
    ],
  };
  await restore(legacy);
  await current("Tres");
  await has("Registrar serie 1");
  await click("Registrar serie 1");
  await has("✓ Ejercicio completado");
  await p
    .locator(".session-dock")
    .getByText("Finalizar entrenamiento")
    .waitFor();
  await p.locator("main[aria-busy=false]").waitFor();
  await p.reload();
  await current("Tres");
  await has("✓ Ejercicio completado");
  console.log(
    "Acceso táctil, reanudación offline y restauración actual y v1 OK",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
