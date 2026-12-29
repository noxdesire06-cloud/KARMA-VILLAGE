const CACHE = "karma-village-v4";
const ASSETS = ["./","index.html","styles.css?v=4","app.js?v=4","config.js?v=4","manifest.webmanifest","icon.svg"];
const urls = new Set(ASSETS.map(a=>new URL(a,self.registration.scope).href));
self.addEventListener("install", e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate", e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>/^karma-village-v[123]$/.test(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET"||!urls.has(e.request.url))return;
  e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));
});
