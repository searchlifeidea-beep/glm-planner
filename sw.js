/* GLM 丈量 PWA Service Worker：離線先用快取；連線時背景更新，下次開啟即是新版 */
const V = 'glm-896a10f1972c', FILES = ["./", "index.html", "fb.js", "firebase-config.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable.png", "apple-touch-icon.png"];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('glm-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== self.location.origin) return; // Firebase 等外部請求直接走網路
  if (u.pathname.endsWith('/version.json')) return; // 版本檔永遠走網路
  const key = r.mode === 'navigate' && (u.pathname.endsWith('/') || u.pathname.endsWith('/index.html')) ? 'index.html' : r;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(r).then(res => { if (res && res.ok && res.type === 'basic') c.put(key, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('離線中，且這個檔案尚未快取', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }));
});
