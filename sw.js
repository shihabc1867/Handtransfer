// FistShare service worker: after one online visit the app opens and works without internet
const CACHE = "fistshare-v2";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-180.png", "./icon-maskable-512.png"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(CORE.map(u => c.add(u).catch(() => {})));
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (!url.protocol.startsWith("http")) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit) {
      if (url.origin === self.location.origin) {
        e.waitUntil(fetch(req).then(r => { if (r && r.ok) return cache.put(req, r.clone()); }).catch(() => {}));
      }
      return hit;
    }
    try{
      const res = await fetch(req);
      if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone());
      return res;
    }catch(err){
      if (req.mode === "navigate") {
        const fb = (await cache.match("./index.html")) || (await cache.match("./"));
        if (fb) return fb;
      }
      throw err;
    }
  })());
});
