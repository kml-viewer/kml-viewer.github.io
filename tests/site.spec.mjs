import { test, expect } from '@playwright/test'
import { strToU8, zipSync } from 'fflate'

test('metadata and install assets use the published site URL', async ({ page, request }) => {
  const origin = 'https://kml-viewer.github.io/'
  await page.goto('/')
  await expect(page).toHaveTitle(/^KML Viewer Online/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', origin)
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', origin)
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', origin + 'og.png')
  const app = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())
  expect(app['@type']).toBe('WebApplication')
  expect(app.url).toBe(origin)
  expect(await (await request.get('/robots.txt')).text()).toContain(origin + 'sitemap.xml')
  expect(await (await request.get('/sitemap.xml')).text()).toContain('<loc>' + origin + '</loc>')
  const manifest = await (await request.get('/manifest.webmanifest')).json()
  expect(manifest.start_url).toBe('/')
  for (const [url, width, height] of [
    ...manifest.icons.map(icon => [icon.src, ...icon.sizes.split('x').map(Number)]),
    ['/icons/apple-touch-180.png', 180, 180], ['/og.png', 1200, 630],
  ]) {
    const image = await (await request.get(url)).body()
    expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([width, height])
  }
})

test('desktop and phone layouts keep map controls and sponsor placement accessible', async ({ page }) => {
  await page.goto('/')
  await page.locator('#drop .privacy').click()
  await page.locator('#preference').selectOption('none')
  await page.locator('#privacy .primary').click()
  for (const width of [1440, 980, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    const ad = await page.locator('.ad').boundingBox()
    const drop = await page.locator('#drop').boundingBox()
    if (width > 920) expect(ad.x).toBeGreaterThan(drop.x + drop.width)
    else expect(ad.y).toBeGreaterThan(drop.y + drop.height)
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width)
    await page.locator('#sample').click()
    await expect(page.locator('#viewer')).toBeVisible()
    const provider = await page.locator('.provider').boundingBox()
    const features = await page.locator('#features').boundingBox()
    expect(features.x + features.width).toBeLessThan(provider.x)
    const fit = await page.locator('.fit').boundingBox()
    const zoom = await page.locator('.leaflet-control-zoom').boundingBox()
    expect(fit.y + fit.height).toBeLessThan(zoom.y)
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width)
    await page.locator('#close').click()
  }
})

test('theme, FAQ and sponsorship contact work without a configured address', async ({ page }) => {
  await page.goto('/')
  await page.locator('.theme').click()
  await page.reload()
  await expect(page.locator('.theme')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('summary').first().click()
  await expect(page.locator('details p').first()).toBeVisible()
  await page.locator('.ad').click()
  await expect(page.locator('#sponsor')).toBeVisible()
  await expect(page.locator('#inquire')).toHaveAttribute('href', /^https:\/\/github.com\/kml-viewer\/kml-viewer.github.io\/issues\/new/)
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.locator('#sponsor')).toBeHidden()
})

test('configured banners use local images and the contact is assembled on demand', async ({ page }) => {
  await page.route('**/sponsors.js', route => route.fulfill({
    contentType: 'text/javascript',
    body: `export const emailParts = ['sample', '@', 'example.org']
      export const banners = [
        {name: 'Demo', image: 'example.png', url: 'https://example.org/'},
        {name: 'Bad', image: 'https://example.org/external.png', url: 'javascript:alert(1)'}
      ]`,
  }))
  await page.route('**/banners/example.png', route => route.fulfill({ path: 'icons/icon-192.png' }))
  await page.goto('/')
  await expect(page.locator('#banners a')).toHaveCount(1)
  await expect(page.locator('#banners a')).toHaveAttribute('rel', /sponsored/)
  await expect(page.locator('#banners img')).toHaveAttribute('src', '/banners/example.png')
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0)
  await page.locator('.ad').click()
  await expect(page.locator('#inquire')).toHaveAttribute('href', 'mailto:sample@example.org?subject=Banner%20inquiry')
})

test.describe('offline viewer', () => {
  test.use({ serviceWorkers: 'allow' })
  test('reopens offline, reads KMZ and caches only application assets', async ({ page, context }) => {
    await page.goto('/')
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
      if (!navigator.serviceWorker.controller) {
        await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }))
      }
    })
    await context.setOffline(true)
    await page.reload()
    const xml = '<kml><Placemark><Point><coordinates>30,40</coordinates></Point></Placemark></kml>'
    await page.locator('#picker').setInputFiles({
      name: 'offline.kmz', mimeType: 'application/octet-stream',
      buffer: Buffer.from(zipSync({ 'doc.kml': strToU8(xml) })),
    })
    await expect(page.locator('#count')).toHaveText('1 feature')
    await expect(page.locator('#provider')).toHaveValue('none')
    await expect(page.locator('#map canvas')).toBeVisible()
    const urls = await page.evaluate(async () => {
      const cache = await caches.open((await caches.keys())[0])
      return (await cache.keys()).map(request => request.url)
    })
    expect(urls.length).toBeGreaterThan(10)
    for (const url of urls) {
      expect(new URL(url).hostname).toBe('127.0.0.1')
      expect(url).not.toContain('offline.kmz')
    }
  })
})
