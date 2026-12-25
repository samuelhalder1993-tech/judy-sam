// Offline-Cache für die Hochzeits-App. Schnell: Bilder, Schriften & Icons kommen sofort aus dem Cache (und werden im Hintergrund aktualisiert);
// die Seite selbst kommt frisch aus dem Netz – bei schwachem Netz nach spätestens 2,5 s aus dem Cache.
// Push-Nachrichten (OneSignal) – ohne Netz einfach überspringen, der Offline-Cache läuft trotzdem
try { importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js"); } catch (e) {}
const CACHE = "js-wedding-v108";
const FILES = ["./", "index.html", "manifest.webmanifest?v=63", "icon2-192.png", "icon2-512.png", "apple-touch-icon2.png", "favicon2-32.png", "tlock.js?v=2"];
const IMGS = ["img/hero-cover4.jpg","img/hl-tag.png","img/hl-j.png","img/hl-bar.png","img/hl-s.png","img/hl-wedding.png","img/hl-date.png","img/hl-hat.png","img/hl-x.png","img/hl-pretzel.png", "img/stay-terracotta.jpg", "img/bus-dalat.jpg", "img/nye-dalat.jpg", "img/aodai-grey.jpg", "img/aodai-brown.jpg"]; // werden nach der Installation still vorgeladen
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).then(() => { c.addAll(IMGS).catch(() => {}); })));
  self.skipWaiting();
});
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
const put = (req, res) => { if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; };
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !fonts) return;
  if (url.pathname.endsWith("/speeches.json")) return; // Reden immer frisch vom Server
  const page = req.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname.endsWith("/");
  if (page) {
    // Netz zuerst (Änderungen kommen sofort an), aber nicht ewig warten
    const net = fetch(url.href, { cache: "no-cache", credentials: "same-origin" }).then(r => put(req, r)); // immer beim Server nachfragen, nie die 10-Min.-Kopie
    e.respondWith(new Promise(resolve => {
      let done = false;
      const fallback = () => caches.match(req).then(m => m || caches.match("index.html")).then(m => { if (m && !done) { done = true; resolve(m); } });
      const t = setTimeout(fallback, 2500);
      net.then(r => { clearTimeout(t); if (!done) { done = true; resolve(r); } })
         .catch(() => { clearTimeout(t); fallback().then(() => { if (!done) { done = true; resolve(Response.error()); } }); });
    }));
    e.waitUntil(net.catch(() => {}));
    return;
  }
  // Alles andere: sofort aus dem Cache, im Hintergrund auffrischen
  const net = fetch(req).then(r => put(req, r));
  e.respondWith(caches.match(req).then(m => m || net));
  e.waitUntil(net.catch(() => {}));
});
