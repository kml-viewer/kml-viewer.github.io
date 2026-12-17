import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'

const origin = 'https://kml-viewer.github.io/'
const read = file => readFile('dist/' + file, 'utf8')
const languages = (await readdir('src/locales')).filter(s => s.endsWith('.json')).map(s => s.slice(0, -5))
assert.ok(languages.includes('en') && languages.length >= 35)
const variants = new Map(languages.map(code => [code, origin + (code === 'en' ? '' : code + '/')]))
const sitemap = await read('sitemap.xml')
const entries = [...sitemap.matchAll(/<url>([\s\S]+?)<\/url>/g)].map(m => m[1])
assert.equal(entries.length, variants.size)
assert.equal((await read('robots.txt')).trim(), 'User-agent: *\nAllow: /\n\nSitemap: ' + origin + 'sitemap.xml')
const titles = new Set()
for (const [lang, url] of variants) {
  const dir = url.slice(origin.length)
  const html = await read(dir + 'index.html')
  const amp = await read(dir + 'amp/index.html')
  const manifest = JSON.parse(await read(dir + 'manifest.webmanifest'))
  const entry = entries.find(item => item.includes('<loc>' + url + '</loc>'))
  assert.ok(entry, lang)
  assert.equal(manifest.lang, lang)
  assert.equal(manifest.start_url, '/' + dir)
  assert.equal(manifest.file_handlers[0].action, '/' + dir)
  assert.ok(html.includes('<link rel="amphtml" href="' + url + 'amp/">'))
  assert.ok(html.includes('name="google-site-verification"'))
  for (const page of [html, amp]) {
    assert.ok(page.includes('lang="' + lang + '"'))
    assert.ok(page.includes('<link rel="canonical" href="' + url + '">'))
    assert.doesNotMatch(page, /{{\w+}}|�|â€/)
    const structured = JSON.parse(page.match(/<script type="application\/ld\+json">([^<]+)</)[1])
    assert.equal(structured.url, url)
    assert.equal(structured.inLanguage, lang)
    assert.equal(structured.name, manifest.name)
    assert.equal(structured.description, manifest.description)
    titles.add(structured.name)
  }
  for (const [code, target] of [...variants, ['x-default', origin]]) {
    const link = 'rel="alternate" hreflang="' + code + '" href="' + target
    assert.ok(html.includes(link + '"'), lang + ' → ' + code)
    assert.ok(entry.includes('<xhtml:link ' + link + '"'))
    assert.ok(amp.includes(link + 'amp/"'))
  }
}
assert.equal(titles.size, languages.length)
console.log('Checked reciprocal SEO links, manifests and static content for ' + languages.length + ' languages.')
