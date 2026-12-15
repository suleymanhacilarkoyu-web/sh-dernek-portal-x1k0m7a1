// Uygulama kabuğunu önbelleğe alır; veri ASLA önbelleğe alınmaz (veri yalnızca Google Drive'dan gelir).
const V = 'dernek-web-20261215191333';
const DOSYALAR = ['./', 'index.html', 'app.css', 'web.css', 'app.js', 'moduller.js', 'drive.js', 'web.js', 'config.js', 'logo.png', 'favicon.ico', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => Promise.all(DOSYALAR.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => 0)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return; // Google / Drive istekleri dokunulmadan geçer
  e.respondWith(fetch(r).then(res => { if (res.ok) { const k = res.clone(); caches.open(V).then(c => c.put(r, k)); } return res; }).catch(() => caches.match(r, { ignoreSearch: true })));
});
