/* Service worker فقط برای گفتارنویس. عمداً فقط همین چند فایل را مدیریت می‌کند و به بقیهٔ سایت (و هر SW دیگر) دست نمی‌زند. */
const CACHE = 'mestr-speech-v4';
const FILES = ['speech-writer.html', 'speech-writer.webmanifest', 'speech-icon-192.png', 'speech-icon-512.png', 'speech-icon-maskable.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, {cache: 'reload'})).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mestr-speech-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const name = u.pathname.split('/').pop();
  if (!FILES.includes(name)) return;                      // هر چیز دیگر: بدون دخالت
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true})));
});