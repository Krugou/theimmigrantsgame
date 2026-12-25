// Offline support. Pages come from the network first, so a new release is picked up at once;
// the cached copy is only a fallback. Hashed build files never change, so they are cache-first.
const CACHE_NAME = 'immigrants-cache-v2';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('immigrants-cache-') && k !== CACHE_NAME)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

const store = async (request, response) => {
  if (response.ok) {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  }
  return response;
};

const networkFirst = async (request) => {
  try {
    return await store(request, await fetch(request));
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) {
      return cached;
    }
    throw error;
  }
};

const cacheFirst = async (request) =>
  (await caches.match(request)) || store(request, await fetch(request));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.includes('/api/')
  ) {
    return;
  }
  const isBuildFile = url.pathname.includes('/_next/static/');
  if (isBuildFile && self.location.hostname !== 'localhost') {
    event.respondWith(cacheFirst(request));
  } else if (request.mode === 'navigate' || /\.(webp|png|ico|json)$/.test(url.pathname)) {
    event.respondWith(networkFirst(request));
  }
});
