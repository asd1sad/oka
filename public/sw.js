// public/service-worker.js

const CACHE_NAME = 'pwa-music-cache-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/songs/garage.mp3',
  '/songs/surf.mp3',
  // agregá más canciones o archivos estáticos que quieras cachear
];

// Instalación: cacheamos los archivos
self.addEventListener('install', event => {
  console.log('SW instalado');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
  );
  self.skipWaiting();
});

// Activación: limpiamos caches viejas si existen
self.addEventListener('activate', event => {
  console.log('SW activo');
  event.waitUntil(
    caches.keys().then(keys => 
      Promise.all(
        keys.filter(key => key !== CACHE_NAME)
            .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Fetch: primero tratamos de servir desde cache, si no, fetch normal
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(cachedResponse => {
        if (cachedResponse) return cachedResponse;
        return fetch(event.request)
          .then(response => {
            return response;
          });
      })
  );
});