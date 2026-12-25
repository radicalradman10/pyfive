// Keeps PyFive working offline: every file it has loaded once (the app, Python, and each library the
// first time a question used it) is answered from this cache afterwards.
const CACHE = "pyfive-a47b0d5ef3";   // build_web.py stamps each build, so an update replaces the app's own files
const CDN = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
const PYTHON = "pyfive-python-v0.26.4";   // Python and its libraries, kept when the app updates: these files never change
const CORE = ["./", "index.html", "web.js", "worker.js", "units.json", "files.json", "manifest.webmanifest", "icon.png"];
const RUNTIME = ["pyodide.js", "pyodide.asm.js", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"].map(f => CDN + f);

self.addEventListener("install", e => e.waitUntil(Promise.all([
  caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: "reload"})))),
  caches.open(PYTHON).then(c => Promise.all(RUNTIME.map(u => c.match(u).then(hit => hit || c.add(u))))),
]).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== PYTHON).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(e.request.url.startsWith(CDN) ? PYTHON : CACHE).then(c => c.put(e.request, copy)); }
    return res;
  })));
});
