// Keeps PyFive working offline: every file it has loaded once (the app, Python, and each library the
// first time a question used it) is answered from this cache afterwards.
const CACHE = "pyfive-acf1dbd168";   // build_web.py stamps each build, so an update replaces the whole cache
const CORE = ["./", "index.html", "web.js", "worker.js", "units.json", "files.json", "manifest.webmanifest", "icon.png",
  "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js",
  "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.asm.js",
  "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.asm.wasm",
  "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/python_stdlib.zip",
  "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide-lock.json"];

self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  })));
});
