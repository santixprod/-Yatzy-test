// Service worker: кэширует оболочку игры, чтобы «Один телефон» работал без интернета.
// Запросы к Firebase не трогаем. При каждом деплое VERSION меняется (deploy.sh).
const VERSION = 'test-20261215-125828';
const CACHE = 'eccy-test-' + VERSION;
const FONTS = 'eccy-test-fonts';
const SHELL = ['./', 'index.html', 'app.js', 'scoring.js', 'ai.js', 'net.js', 'firebase-config.js', 'env.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
  'sounds/omagad.mp3', 'sounds/nice.mp3', 'sounds/ohmy.mp3', 'sounds/meow.mp3', 'sounds/prikol.mp3', 'sounds/pofig.mp3', 'sounds/fiasko.mp3', 'sounds/ez.mp3', 'sounds/borat.mp3', 'sounds/a-boom.mp3', 'sounds/a-cash.mp3', 'sounds/a-fire.mp3', 'sounds/a-king.mp3', 'sounds/a-lol.mp3', 'sounds/a-love.mp3', 'sounds/a-salute.mp3', 'sounds/a-snow.mp3', 'sounds/a-yatzy.mp3', 'sounds/a-party.mp3', 'sounds/a-ghost.mp3', 'sounds/a-clown.mp3', 'sounds/a-broken.mp3', 'sounds/a-rocket.mp3', 'sounds/a-sleep.mp3', 'sounds/a-poop.mp3', 'sounds/a-skull.mp3', 'sounds/a-storm.mp3', 'sounds/a-cup.mp3', 'sounds/r-applause.mp3', 'sounds/r-boo.mp3', 'sounds/r-crickets.mp3', 'sounds/r-ding.mp3', 'sounds/r-drums.mp3', 'sounds/r-fanfare.mp3', 'sounds/r-horn.mp3', 'sounds/r-laugh.mp3', 'sounds/r-tick.mp3', 'sounds/r-trombone.mp3', 'sounds/r-wow.mp3', 'sounds/r-wrong.mp3', 'stickers/cry.png', 'stickers/shock.png', 'stickers/kiss.png', 'stickers/sob.png', 'stickers/eyes.png', 'stickers/grin.png',
  'fonts/fonts.css', 'fonts/manrope-cyrillic-ext.woff2', 'fonts/manrope-cyrillic.woff2', 'fonts/manrope-latin-ext.woff2', 'fonts/manrope-latin.woff2', 'fonts/unbounded-cyrillic-ext.woff2', 'fonts/unbounded-cyrillic.woff2', 'fonts/unbounded-latin-ext.woff2', 'fonts/unbounded-latin.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('eccy-test') && k !== CACHE && k !== FONTS).map(k => caches.delete(k)))));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.mode === 'navigate') {
      e.respondWith(caches.match('index.html').then(r => r || fetch(req)));
    } else {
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
