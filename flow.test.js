import { preview } from "vite";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4298, strictPort: true },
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
const url = "http://127.0.0.1:4298/",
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
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text) => (window.copied = text) },
    }),
  );
  await btn("Copiar nombre de Remo");
  assert.equal(await p.evaluate(() => window.copied), "Remo");
  await click("Empezar entrenamiento");
  await click("Registrar serie 1");
  await saved();
  await click("Pausar");
  await saved();
  await click("Calendario");
  await p.evaluate(() => window.scrollTo(0, 600));
  assert.ok((await p.locator(".rest").boundingBox()).y <= 2);
  await click("Seguir");
  await saved();
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await ctx.setOffline(true);
  await p.clock.setFixedTime(new Date(2026, 11, 18, 12, 0, 20));
  await p.reload();
  await has("00:40");
  await p.clock.setFixedTime(new Date(2026, 11, 18, 12, 1, 8));
  await click("Repetir");
  await has("01:00");
  await click("Finalizar entrenamiento");
  await has("Próximos días");
  assert.equal(await p.locator(".launch").count(), 0);
  assert.equal(await p.locator(".rest").count(), 0);
  assert.deepEqual(await p.locator(".upcoming b").allTextContents(), [
    "Nuevo 2",
    "Nuevo 3",
    "Descanso",
  ]);
  await click("Nuevo 2");
  await p.locator(".upcoming .copy-name").first().waitFor();
  assert.equal(await p.locator(".work").count(), 0);
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log("Copia, descanso persistente y próximos días OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
