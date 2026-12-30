// Newest version when online, last saved version when offline or slow.
const CACHE = 'crapped-wrapped-v1';
const FILES = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'fonts/caprasimo.woff2', 'fonts/outfit.woff2', 'icons/icon.svg', 'icons/icon-192.png', 'icons/apple-touch-icon.png', ...['app', 'shapes', 'dates', 'score', 'advice', 'links', 'importers', 'wrapped', 'store', 'toilet', 'demo'].map((f) => `js/${f}.js`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('crapped-wrapped-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), key = e.request.mode === 'navigate' ? './' : e.request;
    const net = fetch(e.request).then((r) => { if (r.ok) c.put(key, r.clone()); return r; });
    net.catch(() => {});
    const saved = await c.match(key);
    if (!saved) return net;
    return Promise.race([net.then((r) => (r.ok ? r : saved)).catch(() => saved), new Promise((ok) => setTimeout(() => ok(saved), 2500))]);
  })());
});
