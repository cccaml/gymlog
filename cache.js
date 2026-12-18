import { readdirSync, writeFileSync } from "node:fs";
const files = [
  "./",
  ...readdirSync("dist", { recursive: true })
    .filter((x) => x.includes(".") && x != "sw.js")
    .map((x) => "./" + x.replaceAll("\\", "/")),
];
writeFileSync(
  "dist/sw.js",
  `
const prefix=self.registration.scope+'gym-',key=prefix+'${Date.now()}'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(files)}.map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreSearch:true,ignoreVary:true})).then(r=>r||fetch(e.request)))}
`,
);
