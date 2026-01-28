const CACHE_NAME = 'tiktok-ads-v1';
const API_CACHE_NAME = 'tiktok-ads-api-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico'
];

const API_ENDPOINTS_TO_CACHE = [
  '/advertiser/info',
  '/campaign/objective/list',
  '/creative/tools/cta/list'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => self.skipWaiting())
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && cacheName !== API_CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch event - serve from cache or network
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  // Handle API requests
  if (url.pathname.startsWith('/api/') || isTikTokAPI(url)) {
    event.respondWith(handleApiRequest(request));
    return;
  }

  // Handle static assets
  event.respondWith(
    caches.match(request)
      .then((response) => {
        if (response) {
          return response;
        }

        return fetch(request).then((response) => {
          // Don't cache if not a success response
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }

          // Clone the response for caching
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });

          return response;
        });
      })
  );
});

// Handle API requests with caching strategy
async function handleApiRequest(request) {
  const url = new URL(request.url);
  const cacheKey = request.url;

  // Check if we should cache this API endpoint
  const shouldCache = API_ENDPOINTS_TO_CACHE.some(endpoint => 
    url.pathname.includes(endpoint)
  );

  try {
    // Try network first for API calls
    const response = await fetch(request);
    
    if (response.ok && shouldCache) {
      // Clone and cache the response
      const responseToCache = response.clone();
      caches.open(API_CACHE_NAME).then((cache) => {
        cache.put(cacheKey, responseToCache);
      });
    }
    
    return response;
  } catch (error) {
    // Network failed, try cache
    console.log('Network failed, trying cache for:', cacheKey);
    const cachedResponse = await caches.match(cacheKey);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // If no cache, return offline response
    return new Response(
      JSON.stringify({
        error: 'Network error',
        message: 'You are offline. Please check your connection.',
        offline: true
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}

function isTikTokAPI(url) {
  return url.hostname.includes('tiktok.com') || 
         url.hostname.includes('tiktokapis.com');
}

// Background sync for failed requests
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-failed-requests') {
    event.waitUntil(syncFailedRequests());
  }
});

async function syncFailedRequests() {
  // Get failed requests from IndexedDB and retry them
  const db = await openDatabase();
  const failedRequests = await getAllFailedRequests(db);
  
  for (const request of failedRequests) {
    try {
      await fetch(request.url, request.options);
      await deleteFailedRequest(db, request.id);
    } catch (error) {
      console.error('Failed to retry request:', error);
    }
  }
}

// Push notifications
self.addEventListener('push', (event) => {
  if (!event.data) return;

  const data = event.data.json();
  const options = {
    body: data.body,
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    vibrate: [100, 50, 100],
    data: {
      url: data.url || '/'
    },
    actions: [
      {
        action: 'view',
        title: 'View'
      },
      {
        action: 'dismiss',
        title: 'Dismiss'
      }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'view') {
    event.waitUntil(
      clients.openWindow(event.notification.data.url)
    );
  }
});

// Database helper functions
function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('TikTokAdsRequests', 1);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('failedRequests')) {
        const store = db.createObjectStore('failedRequests', { keyPath: 'id' });
        store.createIndex('timestamp', 'timestamp');
      }
    };

    request.onsuccess = (event) => resolve(event.target.result);
    request.onerror = (event) => reject(event.target.error);
  });
}

function getAllFailedRequests(db) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['failedRequests'], 'readonly');
    const store = transaction.objectStore('failedRequests');
    const index = store.index('timestamp');
    const requests = [];

    index.openCursor().onsuccess = (event) => {
      const cursor = event.target.result;
      if (cursor) {
        requests.push(cursor.value);
        cursor.continue();
      } else {
        resolve(requests);
      }
    };

    transaction.onerror = (event) => reject(event.target.error);
  });
}

function deleteFailedRequest(db, id) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['failedRequests'], 'readwrite');
    const store = transaction.objectStore('failedRequests');
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = (event) => reject(event.target.error);
  });
}