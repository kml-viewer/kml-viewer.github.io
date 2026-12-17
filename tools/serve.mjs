import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.kml': 'application/vnd.google-earth.kml+xml',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
}

// Replace any installed offline worker during development. A pass-through
// worker lets each refresh read the current sources without clearing storage.
const devWorker = `self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))`

async function serve(request, response) {
  try {
    const { pathname } = new URL(request.url, 'http://localhost')
    const path = pathname === '/' ? 'index.html' : pathname.slice(1)
    const type = types[extname(path)]
    if (!type || !/^(?:(?:src|assets|vendor|icons|banners)\/)?[\w.-]+$/.test(path)) throw Error()
    const content = path === 'sw.js' && process.argv.includes('--dev') ? devWorker : await readFile(path)
    response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' })
    response.end(content)
  } catch {
    response.writeHead(404).end()
  }
}

export function createSiteServer() {
  return createServer(serve)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 47823)
  createSiteServer().listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
}
