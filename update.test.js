import { chromium, webkit } from "playwright";
import { createServer } from "node:http";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { days, weekday, date } from "./model.ts";
const script = readdirSync("dist/assets").find((n) => n.endsWith(".js"));
let root = process.env.OLD || "dist",
  next = false;
const server = createServer((req, res) => {
  let f = req.url === "/" ? "/index.html" : req.url;
  if (f.includes("..")) return res.writeHead(400).end();
  if (f === "/assets/index-simulated.js") f = "/assets/" + script;
  try {
    let data = readFileSync(root + f);
    if (next && (f === "/index.html" || f === "/sw.js"))
      data = data
        .toString()
        .replaceAll(script, "index-simulated.js")
        .replace(/gym-',key=prefix\+'\d+'/, "gym-',key=prefix+'simulated'");
    res.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Type": f.endsWith("js")
        ? "application/javascript"
        : f.endsWith("css")
          ? "text/css"
          : f.endsWith("html")
            ? "text/html"
            : "application/octet-stream",
    });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
server.listen(4299, "127.0.0.1");
const b = process.env.WEBKIT ? webkit : chromium;
const browser = await b.launch({
  executablePath: process.env.CHROME || undefined,
});
try {
  const p = await browser.newPage({
    viewport: { width: 402, height: 874 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(9000);
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  const settings = () =>
    p.getByRole("button", { name: "Ajustes", exact: true }).click();
  const saved = () => p.locator("main[aria-busy=false]").waitFor();
  await p.goto("http://127.0.0.1:4299/");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await click("Rutina");
  await click("Pegar rutina");
  await p
    .locator("textarea")
    .fill(days[weekday(date())] + " - Demo\nPress de banca 2x10");
  await click("Interpretar texto");
  await click("Guardar rutina");
  await saved();
  await click("Hoy");
  await click("Empezar entrenamiento");
  await p.getByLabel("Peso", { exact: true }).fill("15");
  await click("Registrar serie 1");
  await saved();
  if (process.env.OLD) {
    root = "dist";
    await p.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      await reg.update();
    });
    for (let i = 0; i < 100; i++) {
      if (
        await p.evaluate(
          async (script) =>
            (await caches.keys()).length === 1 &&
            (await (await caches.match("./")).text()).includes(script),
          script,
        )
      )
        break;
      await p.waitForTimeout(100);
    }
    await p.reload();
    await p.getByText("Registrar serie 2", { exact: true }).waitFor();
  }
  await settings();
  next = true;
  await click("Buscar actualizaciones");
  await p.getByText("Actualización lista", { exact: true }).waitFor();
  assert(
    !(await p.evaluate(() => document.scripts[0].src.includes("simulated"))),
  );
  p.once("dialog", (d) => d.dismiss());
  await click("Aplicar actualización");
  await p.getByText("Actualización lista", { exact: true }).waitFor();
  p.once("dialog", (d) => d.accept());
  await Promise.all([p.waitForEvent("load"), click("Aplicar actualización")]);
  await p.getByText("Registrar serie 2", { exact: true }).waitFor();
  assert(await p.evaluate(() => document.scripts[0].src.includes("simulated")));
  await p.context().setOffline(true);
  await p.reload();
  await p.getByText("Registrar serie 2", { exact: true }).waitFor();
  await p.locator(".grid").getByText("15", { exact: true }).first().waitFor();
  await click("Rutina");
  await p.locator(".pick").filter({ hasText: "Demo" }).waitFor();
  console.log(
    b.name(),
    "Actualización y recarga offline con serie y rutina OK",
  );
} finally {
  await browser.close();
  server.close();
}
