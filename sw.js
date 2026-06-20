const CACHE_NAME = 'emergency-app-v2';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png'
];

// ===== INSTALL =====
self.addEventListener('install', function(e) {
  e.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

// ===== ACTIVATE =====
self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE_NAME; })
            .map(function(k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

// ===== FETCH (Offline First) =====
self.addEventListener('fetch', function(e) {
  e.respondWith(
    caches.match(e.request).then(function(cached) {
      if (cached) return cached;
      return fetch(e.request).then(function(response) {
        var clone = response.clone();
        caches.open(CACHE_NAME).then(function(cache) {
          cache.put(e.request, clone);
        });
        return response;
      }).catch(function() {
        return caches.match('/index.html');
      });
    })
  );
});

// ===== PUSH NOTIFICATIONS =====
self.addEventListener('push', function(e) {
  var data = {};
  try { data = e.data.json(); } catch(err) { data = { title: 'طوارئ', body: e.data ? e.data.text() : 'بلاغ جديد!' }; }
  var options = {
    body: data.body || 'يوجد بلاغ طوارئ جديد',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-96.png',
    vibrate: [300, 100, 300, 100, 300],
    dir: 'rtl',
    lang: 'ar',
    requireInteraction: true,
    actions: [
      { action: 'accept', title: '✔ قبول' },
      { action: 'view',   title: '👁 عرض' }
    ],
    data: { url: '/' }
  };
  e.waitUntil(self.registration.showNotification(data.title || 'نظام الطوارئ', options));
});

// ===== NOTIFICATION CLICK =====
self.addEventListener('notificationclick', function(e) {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: 'window' }).then(function(list) {
      for (var c of list) {
        if (c.url === '/' && 'focus' in c) return c.focus();
      }
      if (clients.openWindow) return clients.openWindow('/');
    })
  );
});
