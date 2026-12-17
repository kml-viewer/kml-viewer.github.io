// Bump on every release that changes the assets below.
const cacheName = 'kml-viewer-v2'
const assets = [
  '/', '/src/styles.css', '/src/app.js', '/src/kml.js', '/src/map.js', '/src/sponsors.js',
  '/vendor/leaflet.css', '/vendor/leaflet.js', '/vendor/fflate.js', '/vendor/dm-sans.woff2',
  '/assets/map.svg', '/assets/hills.svg', '/assets/istanbul.kml',
  '/assets/logo.svg', '/icons/icon-192.png', '/icons/icon-512.png',
  '/icons/apple-touch-180.png', '/manifest.webmanifest',
]

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(assets.map(path => new Request(path, { cache: 'reload' })))
  ))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith('kml-viewer-') && key !== cacheName)
      .map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin || !assets.includes(url.pathname)) return
  event.respondWith(caches.open(cacheName).then(async cache =>
    await cache.match(url.pathname) ?? fetch(request)
  ))
})
