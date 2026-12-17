// The build fingerprints the app, including every localized HTML page.
const cacheName = 'kml-viewer-' + CACHE_VERSION
const pages = APP_PAGES
const assets = APP_ASSETS
const allowed = new Set([...pages, ...assets])

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    // Install the shared shell once, without downloading every translation.
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const active = new Set(['/'])
    for (const client of clients) {
      const path = new URL(client.url).pathname
      if (pages.includes(path)) active.add(path)
    }
    // Gallery samples are cached on first use, keeping the initial shell small.
    const files = assets.filter(path => !path.endsWith('manifest.webmanifest') && !path.startsWith('/assets/map-layers/'))
    for (const path of active) files.push(path, path + 'manifest.webmanifest')
    const cache = await caches.open(cacheName)
    await cache.addAll(files.map(path => new Request(path, { cache: 'reload' })))
  })())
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
  if (request.method !== 'GET' || url.origin !== location.origin || !allowed.has(url.pathname)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    const cached = await cache.match(url.pathname)
    if (cached) return cached
    const response = await fetch(url.pathname)
    if (response.ok) await cache.put(url.pathname, response.clone())
    return response
  })())
})
