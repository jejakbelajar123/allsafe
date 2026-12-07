/* ALLSAFE HSE — Service worker: aset statis cache-dulu + segarkan di latar; navigasi jaringan-dulu
   dengan cadangan offline; API Google Apps Script TIDAK pernah di-cache. Naikkan VERSI setiap rilis. */
var VERSI = 'allsafe-1.0.1';
var ASET = ['./', './index.html', './manifest.json', './css/app.css?v=1.0.0', './js/config.js?v=1.0.1', './js/ikon.js?v=1.0.0', './js/logika/skema.js?v=1.0.0', './js/klien.js?v=1.0.0', './js/ui.js?v=1.0.0',
  './js/hal-umum.js?v=1.0.0', './js/hal-lapangan.js?v=1.0.0', './js/hal-office.js?v=1.0.0', './js/hal-admin.js?v=1.0.0', './js/app.js?v=1.0.0', './vendor/qrcode.js',
  './fonts/inter-latin-400-normal.woff2', './fonts/inter-latin-500-normal.woff2', './fonts/inter-latin-600-normal.woff2', './fonts/poppins-latin-500-normal.woff2', './fonts/poppins-latin-600-normal.woff2', './fonts/poppins-latin-700-normal.woff2',
  './img/ikon-192.png', './img/ikon-32.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).catch(function () { })); self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI; }).map(function (x) { return caches.delete(x); })); })); self.clients.claim(); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || /script\.google(usercontent)?\.com$/.test(u.hostname) || u.origin !== location.origin) return;   // API & pihak ketiga: langsung jaringan
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).then(function (r) { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put('./index.html', c); }); return r; }).catch(function () { return caches.match('./index.html'); })); return; }
  e.respondWith(caches.match(e.request).then(function (hit) {
    var jaring = fetch(e.request).then(function (r) { if (r.ok) { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put(e.request, c); }); } return r; }).catch(function () { return hit; });
    return hit || jaring;
  }));
});
