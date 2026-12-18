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
  await click("Editar ejercicio");
  const dialog = p.locator("article");
  const name = dialog.getByLabel("Nombre del ejercicio");
  await name.fill("Cancelar");
  await btn("Cerrar");
  await click("Editar ejercicio");
  assert.equal(await name.inputValue(), "Flexiones");
  await name.fill("Press de prueba");
  await dialog.getByLabel("Peso registrado").selectOption("pair");
  await dialog.getByLabel("Peso", { exact: true }).fill("7,5");
  await dialog.getByLabel("Repeticiones", { exact: true }).fill("8");
  await dialog.getByLabel("RIR").selectOption("2");
  await click("Guardar cambios");
  await saved();
  await p.reload();
  await p.locator(".work h2").getByText("Press de prueba").waitFor();
  await click("Finalizar entrenamiento");
  await saved();
  await click("Calendario");
  await has("1 día entrenado · 0 perdidos · 120 kg");
  await click("Editar ejercicio");
  await dialog.getByLabel("Peso", { exact: true }).fill("9");
  await dialog.getByLabel("Grupo muscular").selectOption("Hombros");
  await click("Guardar cambios");
  await saved();
  await p.reload();
  await click("Calendario");
  await has("1 día entrenado · 0 perdidos · 144 kg");
  await click("Editar ejercicio");
  assert.equal(await dialog.getByLabel("RIR").inputValue(), "2");
  assert.equal(
    await dialog.getByLabel("Grupo muscular").inputValue(),
    "Hombros",
  );
  await btn("Cerrar");
  await click("Hoy");
  await click("Ver plan de hoy");
  await p.locator(".launch").filter({ hasText: "Flexiones" }).waitFor();
  console.log("Corrección, cancelación, volumen y plantilla OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
