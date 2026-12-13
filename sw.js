// Offline-Cache für die Hochzeits-App: zeigt die zuletzt geladene Version, wenn kein Netz da ist.
const CACHE = "js-wedding-v17";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"]; // Bilder werden beim ersten Ansehen gespeichert
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
// Immer zuerst das Netz fragen (damit Änderungen sofort ankommen), sonst aus dem Cache.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin || e.request.headers.has("range")) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then(m => m || caches.match("index.html"))));
});
