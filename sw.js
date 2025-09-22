const CACHE_NAME = 'snaplog-cache-v15'; // Incremented version

// All paths are now relative to be more portable.
const APP_SHELL_URLS = [
  './',
  './index.html',
  './manifest.json',
  'https://cdn.tailwindcss.com',
  'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.3.0/exceljs.min.js',
  'https://unpkg.com/dexie@latest/dist/dexie.js',
  'https://unpkg.com/@babel/standalone/babel.min.js',
  'https://aistudiocdn.com/react@^19.1.1',
  'https://aistudiocdn.com/react-dom@^19.1.1',
  'https://aistudiocdn.com/@google/genai@^1.19.0',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async (cache) => {
        console.log('Opened cache and caching app shell');
        // Use no-cache to ensure we get the latest versions from the network upon install.
        const requests = APP_SHELL_URLS.map(url => new Request(url, { cache: 'no-cache' }));
        try {
          await cache.addAll(requests);
        } catch (error) {
          console.error('Failed to cache one or more resources during install:', error);
          throw error; // Propagate error to fail the installation
        }
      })
      .then(() => self.skipWaiting()) // Activate the new service worker immediately
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim()) // Take control of all open clients
  );
});

self.addEventListener('fetch', event => {
  // Ignore requests for Chrome extensions
  if (event.request.url.startsWith('chrome-extension://')) {
    return;
  }
  
  // For navigation requests, try network first, then fall back to the cached index.html
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // For all other requests (assets, APIs), use a cache-then-network strategy.
  event.respondWith(
    caches.open(CACHE_NAME).then(cache => {
      return cache.match(event.request).then(response => {
        const fetchPromise = fetch(event.request).then(networkResponse => {
          // If we get a valid response, update the cache
          if (networkResponse && networkResponse.status === 200 && event.request.method === 'GET') {
            cache.put(event.request, networkResponse.clone());
          }
          return networkResponse;
        });

        // Return the cached response immediately if available,
        // otherwise wait for the network response.
        return response || fetchPromise;
      });
    }).catch(() => {
        // A fallback for when the cache itself fails to open.
        return fetch(event.request);
    })
  );
});