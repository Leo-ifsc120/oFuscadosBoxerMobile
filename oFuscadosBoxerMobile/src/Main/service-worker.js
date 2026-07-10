// Service Worker for OFuscadosBoxer PWA
// Handles caching, offline support, and app updates

const CACHE_NAME = 'ofuscados-boxer-v1';
const STATIC_ASSETS = [
  '/src/Main/PHP/Tables/tabelas.html',
  '/src/Main/CSS/tablesStyle.css',
  '/src/Main/CSS/styleTabelas.css',
  '/src/Main/JavaScript/tablesManager.js',
  '/src/Main/JavaScript/Node.js',
  '/src/Main/img/Imagens/oFuscadosLogo.jpg'
];

const API_CACHE = 'ofuscados-api-cache-v1';
const JSON_FILES = [
  '/src/Main/JSON/Clientes.json',
  '/src/Main/JSON/Servicos.json',
  '/src/Main/JSON/Veiculos.json'
];

const NETWORK_TIMEOUT = 5000; // 5 seconds

// Install event - cache essential assets
self.addEventListener('install', event => {
  console.log('[Service Worker] Installing...');
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('[Service Worker] Caching static assets');
      return cache.addAll(STATIC_ASSETS).catch(err => {
        console.warn('[Service Worker] Some assets failed to cache:', err);
      });
    }).then(() => {
      console.log('[Service Worker] Pre-caching JSON files');
      return caches.open(API_CACHE).then(cache => {
        return Promise.all(
          JSON_FILES.map(file => 
            cache.add(file).catch(err => {
              console.warn(`[Service Worker] Failed to cache ${file}:`, err);
            })
          )
        );
      });
    }).then(() => {
      console.log('[Service Worker] Skipping waiting - activate immediately');
      return self.skipWaiting();
    })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  console.log('[Service Worker] Activating...');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME && name !== API_CACHE)
          .map(name => {
            console.log('[Service Worker] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
    }).then(() => {
      console.log('[Service Worker] Claiming clients');
      return self.clients.claim();
    })
  );
});

// Fetch event - intercept network requests
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip cross-origin requests
  if (url.origin !== location.origin) {
    return;
  }

  // Handle JSON file requests (API cache)
  if (url.pathname.includes('/JSON/')) {
    event.respondWith(networkFirstStrategy(request, API_CACHE));
    return;
  }

  // Handle PHP files (network first, fallback to cache)
  if (request.method === 'GET') {
    if (url.pathname.endsWith('.php')) {
      event.respondWith(networkFirstStrategy(request, CACHE_NAME));
      return;
    }
  }

  // Handle CSS and JS (cache first)
  if (url.pathname.endsWith('.css') || url.pathname.endsWith('.js')) {
    event.respondWith(cacheFirstStrategy(request, CACHE_NAME));
    return;
  }

  // Handle images (cache first)
  if (request.method === 'GET' && 
      (url.pathname.endsWith('.png') || 
       url.pathname.endsWith('.jpg') || 
       url.pathname.endsWith('.jpeg') ||
       url.pathname.endsWith('.gif') ||
       url.pathname.endsWith('.svg'))) {
    event.respondWith(cacheFirstStrategy(request, CACHE_NAME));
    return;
  }

  // Default: network first
  event.respondWith(networkFirstStrategy(request, CACHE_NAME));
});

// Network first strategy with timeout
async function networkFirstStrategy(request, cacheName) {
  try {
    const networkResponse = await Promise.race([
      fetch(request),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Network timeout')), NETWORK_TIMEOUT)
      )
    ]);

    if (networkResponse.ok) {
      // Update cache with new response
      const cache = await caches.open(cacheName);
      cache.put(request, networkResponse.clone());
    }

    return networkResponse;
  } catch (error) {
    console.log('[Service Worker] Network failed, using cache:', request.url);
    
    // Try to get from cache
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }

    // Return offline page or error response
    return new Response(
      JSON.stringify({
        error: 'Offline',
        message: 'Você está offline. Por favor, verifique sua conexão.'
      }),
      {
        status: 503,
        statusText: 'Service Unavailable',
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}

// Cache first strategy
async function cacheFirstStrategy(request, cacheName) {
  try {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }

    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, networkResponse.clone());
    }

    return networkResponse;
  } catch (error) {
    console.error('[Service Worker] Cache first strategy failed:', error);
    
    // Return a fallback response
    return new Response(
      'Recurso não disponível offline',
      { status: 503, statusText: 'Service Unavailable' }
    );
  }
}

// Handle messages from clients
self.addEventListener('message', event => {
  if (event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }

  if (event.data.action === 'clearCache') {
    caches.keys().then(cacheNames => {
      cacheNames.forEach(cacheName => caches.delete(cacheName));
    });
  }
});

// Push notification support
self.addEventListener('push', event => {
  if (event.data) {
    const data = event.data.json();
    const options = {
      body: data.body || 'OFuscadosBoxer',
      icon: '/src/Main/img/Imagens/icon-192.png',
      badge: '/src/Main/img/Imagens/icon-192.png',
      tag: 'ofuscados-notification',
      requireInteraction: true
    };

    event.waitUntil(self.registration.showNotification(data.title || 'OFuscadosBoxer', options));
  }
});

// Notification click handler
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then(clientList => {
      for (let i = 0; i < clientList.length; i++) {
        if (clientList[i].url === '/' && 'focus' in clientList[i]) {
          return clientList[i].focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});

// Background sync support
self.addEventListener('sync', event => {
  if (event.tag === 'sync-data') {
    event.waitUntil(syncData());
  }
});

async function syncData() {
  try {
    // Sync logic can be implemented here
    console.log('[Service Worker] Syncing data...');
  } catch (error) {
    console.error('[Service Worker] Sync failed:', error);
    throw error;
  }
}

console.log('[Service Worker] Service Worker loaded and ready');
