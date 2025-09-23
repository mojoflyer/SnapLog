const CACHE_NAME = 'snaplog-cache-v17'; // Incremented version

// Only cache local, same-origin files. External scripts will be fetched from the network.
const APP_SHELL_URLS = [
  './',
  './index.html',
  './manifest.json',
  './index.css'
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
          // Don't throw error here for external resources, allow the app to install.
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
            // Only cache same-origin GET requests to avoid CORS issues.
            if(event.request.url.startsWith(self.location.origin)) {
              cache.put(event.request, networkResponse.clone());
            }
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