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
  await click("Progreso");
  await click("Informe de progreso");
  await has("Volumen · 400 kg");
  assert.equal(await p.locator(".review-bars b").count(), 7);
  await click("8 días");
  assert.equal(await p.locator(".review-bars b").count(), 8);
  await btn("Periodo anterior");
  assert.equal(await p.locator("#report-text").count(), 0);
  await btn("Periodo siguiente");
  const text = await p.locator("#report-text").inputValue();
  assert(text.includes("40 kg × 10 reps"));
  assert(text.includes("subir, mantener o bajar"));
  await click("Copiar informe");
  await p
    .getByText(/Informe copiado|Selecciona el texto y pulsa Copiar/)
    .first()
    .waitFor();
  await btn("Cerrar informe");
  await btn("Ajustes");
  await click("Claro");
  await btn("Cerrar");
  await ctx.setOffline(true);
  await click("Informe de progreso");
  assert(
    await p.evaluate(
      () => document.querySelector("article").scrollWidth <= innerWidth,
    ),
  );
  await p.locator("article summary").first().click();
  await p.locator("textarea").waitFor();
  console.log("Informe, copia y acceso offline OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
