// Keeps the app and face models on the phone so it opens fast and works without internet
const C = 'shiglo-att-v2';
const APP = ['./', 'index.html', 'style.css', 'core.js', 'face.js', 'ui.js', 'manifest.json', 'icon-192.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => Promise.all(APP.map(f => c.add(f).catch(() => { })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const big = u.pathname.includes('/model/') || u.pathname.endsWith('face-api.js');
  const cdn = u.hostname === 'cdn.jsdelivr.net' || u.hostname.endsWith('fonts.gstatic.com') || u.hostname === 'fonts.googleapis.com';
  if (u.origin !== location.origin && !cdn) return;            // Google Sheet calls go straight to the network
  if (big || cdn) {                                             // face models: once downloaded, always from the phone
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); }
      return res;
    })));
    return;
  }
  // app files: newest from internet when available, saved copy when offline
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); if (r.ok) caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
