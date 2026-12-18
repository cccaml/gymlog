import { preview } from "vite";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4199, strictPort: true },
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
const url = "http://127.0.0.1:4199/",
  click = (t) => p.getByText(t, { exact: true }).first().click(),
  has = (t) => p.getByText(t, { exact: true }).first().waitFor(),
  btn = (t) => p.getByRole("button", { name: t, exact: true }).first().click();
try {
  await p.clock.setFixedTime(new Date(2026, 11, 18, 12));
  await p.goto(url);
  p.on("dialog", (d) => d.accept());
  const saved = () => p.locator("main[aria-busy=false]").waitFor();
  const loadPlan = async (raw) => {
    await click("Rutina");
    await click("Pegar rutina");
    await p.locator("textarea").fill(raw);
    await click("Interpretar texto");
    await click("Guardar rutina");
    await p.locator("article").waitFor({ state: "hidden" });
    await saved();
    await click("Hoy");
  };
  await loadPlan("Viernes - Anterior\nFlexiones 2x10");
  await click("Empezar entrenamiento");
  await p.getByLabel("Peso", { exact: true }).fill("40");
  await click("Registrar serie 1");
  await saved();
  await click("Finalizar entrenamiento");
  await saved();
  const raw = [
    columns,
    ...Array.from({ length: 8 }, (_, i) =>
      i % 4 === 3
        ? ["Día " + (i + 1), "Descanso", ...Array(9).fill("")]
        : [
            "Día " + (i + 1),
            "Nuevo " + (i + 1),
            "Espalda",
            "Remo",
            "",
            "3",
            "8-12",
            "60",
            "10",
            "kg",
            "",
          ],
    ),
  ]
    .map((r) => r.join("\t"))
    .join("\n");
  await loadPlan(raw);
  await has("Nuevo 1");
  await has("Otros entrenamientos guardados hoy");
  assert.equal(await p.locator(".recap").isVisible(), false);
  await click("Calendario");
  await has("1 día entrenado · 0 perdidos · 400 kg");
  await click("Marcar como prueba");
  await saved();
  await has("0 días entrenados · 0 perdidos · 0 kg");
  await has("0 series efectivas · sin calentamientos");
  await has("Cumplimiento · Sin días evaluables");
  await p.reload();
  await has("Empezar entrenamiento");
  assert.equal(await p.locator(".recap").count(), 0);
  await click("Calendario");
  await click("Volver a contar sesión");
  await saved();
  await has("1 día entrenado · 0 perdidos · 400 kg");
  await click("Rutina");
  await click("Cambiar fecha de inicio");
  await p.locator("input[type=date]").fill("2026-12-21");
  await click("Guardar fecha");
  await saved();
  await p.reload();
  await has("Ciclo programado");
  await has("Nuevo 1");
  await click("Calendario");
  await has("Registro del día");
  await has("Anterior");
  await btn("2026-12-21 Pendiente");
  await has("Nuevo 1");
  await btn("2026-12-24 Descanso");
  await btn("2026-12-28 Descanso");
  await p.clock.setFixedTime(new Date(2026, 11, 21, 12));
  await p.reload();
  await has("Nuevo 1");
  await has("Empezar entrenamiento");
  console.log("Cambio de fecha sin perder la sesión anterior OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
