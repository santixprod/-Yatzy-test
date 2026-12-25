// Service worker: кэширует оболочку игры, чтобы «Один телефон» работал без интернета.
// Запросы к Firebase не трогаем. При каждом деплое VERSION меняется (deploy.sh).
const VERSION = 'test-20261225-135304';
const CACHE = 'eccy-test-' + VERSION;
const FONTS = 'eccy-test-fonts';
const MEDIA = 'eccy-test-media'; // модели, звуки, стикеры: обновление игры их не стирает
const SHELL = ['./', 'index.html', 'app.js', 'scoring.js', 'ai.js', 'net.js', 'firebase-config.js', 'env.js', 'uisnd.js', 'hap.js', 'fx.js', 'fx3d.js', 'dragon3d.js', 'pet3d.js', 'pet-anim.js', 'pets-list.js', 'media-ver.js', 'dice-tex.js', 'pet-props.js', 'react3d.js', 'scene.js', 'kit.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
  'fonts/fonts.css', 'fonts/manrope-cyrillic-ext.woff2', 'fonts/manrope-cyrillic.woff2', 'fonts/manrope-latin-ext.woff2', 'fonts/manrope-latin.woff2', 'fonts/unbounded-cyrillic-ext.woff2', 'fonts/unbounded-cyrillic.woff2', 'fonts/unbounded-latin-ext.woff2', 'fonts/unbounded-latin.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('eccy-test') && k !== CACHE && k !== FONTS && k !== MEDIA).map(k => caches.delete(k)))));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

// большие файлы кладём в кэш, когда впервые понадобились. С отпечатком (?v=) — навсегда; без него — отдаём сразу и раз за запуск сверяем с сервером
const seen = new Set();
async function media(e, req, url) {
  const c = await caches.open(MEDIA), hit = await c.match(req);
  const load = async o => { const r = await fetch(req, o); if (r.status === 200) { const cp = r.clone(); e.waitUntil(c.delete(req, { ignoreSearch: true }).then(() => c.put(req, cp)).catch(() => {})); } return r; };
  if (hit) { if (!url.search && !seen.has(url.pathname)) { seen.add(url.pathname); e.waitUntil(load({ cache: 'no-cache' }).catch(() => {})); } return hit; }
  seen.add(url.pathname);
  try { return await load(); } catch (x) { const old = await c.match(req, { ignoreSearch: true }); if (old) return old; throw x; }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (/\/(pets|lab)\//.test(url.pathname)) return; // тестеры животных и косметики — отдельные приложения, своим SW
    if (/\/(haptic|sounds)\.html$/.test(url.pathname)) return; // страница-тестер отдачи — всегда из сети
    if (req.mode === 'navigate') {
      e.respondWith(caches.match('index.html').then(r => r || fetch(req)));
    } else {
      if (/\/(sounds|stickers|ae)\//.test(url.pathname) || /(lottie\.min|three-lite)\.js$/.test(url.pathname)) return e.respondWith(media(e, req, url));
      e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
    }
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
  }
  // остальное (Firebase, gstatic SDK) — напрямую в сеть, без кэша
});

// Уведомления (Web Push): приглашение друга, «твой ход», реванш
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'ЕЦЦЫ', body: e.data && e.data.text() }; }
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    // игра открыта на экране — там и так видно
    if (cs.some(c => c.visibilityState === 'visible' && c.focused)) return;
    return self.registration.showNotification(d.title || 'ЕЦЦЫ', { body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: d.tag || 'eccy', renotify: true, data: { url: d.url || './' } });
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => 'focus' in x);
    if (c) { c.postMessage({ open: url }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
