// মুঠো-শেয়ার service worker: একবার অনলাইনে খুললে পরে ইন্টারনেট ছাড়াই পেজ চলে
const CACHE = "mutho-share-v1";

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", "./index.html"])).catch(() => {}));
});

self.addEventListener("activate", e => {
  e.waitUntil(self.clients.claim());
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
      // same-origin files: refresh quietly in the background for next time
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
