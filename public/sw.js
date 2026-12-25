/* Service worker toko: hanya untuk notifikasi. Sengaja tanpa handler fetch, jadi tidak menyentuh cache atau pemuatan halaman. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch { /* isi rusak: pakai teks bawaan */ }
  var opt = { body: d.body || '', icon: '/api/favicon', data: { url: d.url || '/' } };
  if (d.tag) opt.tag = d.tag;
  if (d.image) opt.image = new URL(d.image, self.location.origin).href;
  e.waitUntil(self.registration.showNotification(d.title || 'Info dari toko', opt));
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin);
  if (url.protocol !== 'https:' && url.origin !== self.location.origin) return;
  e.waitUntil(self.clients.openWindow(url.href));
});

/* Browser mengganti langganan (jarang): daftarkan yang baru, hapus yang lama. */
self.addEventListener('pushsubscriptionchange', function (e) {
  var old = e.oldSubscription;
  if (!old) return;
  e.waitUntil((e.newSubscription ? Promise.resolve(e.newSubscription) : self.registration.pushManager.subscribe(old.options)).then(function (sub) {
    return fetch('/api/push/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON(), old_endpoint: old.endpoint }) });
  }));
});
