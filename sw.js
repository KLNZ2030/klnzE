/* Service Worker لتطبيق كشف العهدة — v5:
   صفحة index.html تُجلب من الشبكة أولاً دائماً، فأي نسخة جديدة تظهر فوراً
   بدون متصفح خفي. الأيقونات والملفات الثابتة فقط هي المخزّنة،
   وطلبات السيرفر (Apps Script) لا تُخزَّن أبداً. */
const CACHE = 'custody-pwa-v5';
const ASSETS = ['./manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); })
  );
});
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  var url = new URL(event.request.url);
  if (url.origin !== location.origin) return;
  var isPage = event.request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html');
  if (isPage) {
    // الصفحة: الشبكة أولاً، والكاش احتياط فقط عند انقطاع النت
    event.respondWith(
      fetch(event.request).catch(function () { return caches.match('./index.html'); })
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      return cached || fetch(event.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(event.request, copy); });
        return res;
      });
    })
  );
});
