
const prefix=self.registration.scope+'gym-',key=prefix+'1797623566902'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["./","./180.png","./192.png","./512.png","./Manrope-LICENSE.txt","./app.webmanifest","./index.html","./assets/index-B_OnMyI-.js","./assets/index-CO9erbbb.css"].map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreSearch:true,ignoreVary:true})).then(r=>r||fetch(e.request)))}
