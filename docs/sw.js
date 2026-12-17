
const prefix=self.registration.scope+'gym-',key=prefix+'1797482296663'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["./","./180.png","./192.png","./512.png","./app.webmanifest","./index.html","./assets/index-CAw-De-v.css","./assets/index-CNIbwdx9.js"])))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreSearch:true,ignoreVary:true})).then(r=>r||fetch(e.request)))}
