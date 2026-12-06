// Service worker: stranica radi i bez mreže (osim AI pretrage i vanjskih izvora).
const CACHE = "libriq-v15";
const SHELL = ["./", "index.html", "fonts.css", "fonts/newsreader-latin.woff2", "fonts/public-sans-latin.woff2", "manifest.webmanifest", "icon-192.png", "logo.svg", "mark.svg", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return; // AI, fontovi, izvori: ravno na mrežu
  if (req.mode === "navigate") {
    // Prvo mreža (da se nove verzije odmah vide), predmemorija ako nema veze.
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("index.html", copy));
          return res;
        })
        .catch(() => caches.match("index.html")),
    );
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
