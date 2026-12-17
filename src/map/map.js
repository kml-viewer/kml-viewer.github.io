import { resolveLayer, keys, tileUrl } from './layers.js'
import { googleRoadmap } from './google.js'
import { t } from '../lib/i18n.js'

// Load the browser bundle as a classic script. Older Leaflet UMD builds
// use top-level "this" to publish L, which is undefined in ES modules.
await new Promise((resolve, reject) => {
  const script = document.createElement('script')
  script.src = new URL('/vendor/leaflet.js', import.meta.url)
  script.onload = resolve
  script.onerror = () => reject(Error(t.error))
  document.head.append(script)
})

const L = window.L
export function draw({ type, points }, style) {
  if (type === 'Point') {
    return L.circleMarker(points, {
      radius: 8, weight: 2.5, color: '#fff', fillColor: style.icon || '#e14f23', fillOpacity: 1,
    })
  }
  const outline = {
    color: style.line?.hex ?? '#1854de',
    opacity: style.line?.opacity ?? 1,
    weight: style.width,
  }
  if (type === 'Polygon') {
    return L.polygon(points, {
      ...outline, stroke: style.outlined, fill: style.filled,
      fillColor: style.fill?.hex ?? '#228eac', fillOpacity: style.fill?.opacity ?? .3,
    })
  }
  return L.polyline(points, outline)
}

function popup(feature, latlng, edit) {
  const panel = document.createElement('section')
  function line(tag, text) {
    const item = document.createElement(tag)
    item.textContent = text
    panel.append(item)
  }
  line('strong', feature.name)
  if (feature.description) line('div', feature.description)
  for (const [key, value] of feature.fields) line('div', key + ' · ' + value)
  line('small', latlng.lat.toFixed(6) + ', ' + latlng.lng.toFixed(6))
  const button = document.createElement('button')
  button.className = 'text-link'
  button.textContent = t.edit
  button.onclick = () => edit(feature.index)
  panel.append(button)
  return L.popup({
    maxWidth: Math.min(300, document.querySelector('#map').clientWidth - 85),
    maxHeight: 190, autoPanPaddingTopLeft: [12, 64], autoPanPaddingBottomRight: [12, 32],
  }).setLatLng(latlng).setContent(panel)
}

export function createMap(features, provider, edit) {
  const map = L.map('map', {
    zoomControl: false, preferCanvas: true, minZoom: 1, maxZoom: 21,
    zoomAnimation: false, attributionControl: false,
  })
  L.control.attribution({ prefix: false }).addTo(map)
  L.control.zoom({ position: 'bottomright' }).addTo(map)
  // On a narrow screen a provider's attribution can take multiple lines.
  const controls = map.getContainer().querySelector('.leaflet-bottom.leaflet-right')
  const fitButton = document.querySelector('.fit')
  const observer = new ResizeObserver(() => {
    map.invalidateSize({ animate: false })
    fitButton.style.bottom = (controls.offsetHeight + 10) + 'px'
  })
  observer.observe(map.getContainer())
  observer.observe(controls)

  const bounds = L.latLngBounds()
  const points = []
  const shapes = []
  const entries = features.map(feature => {
    const extent = L.latLngBounds()
    for (const shape of feature.shapes) {
      const layer = draw(shape, feature.style)
      if (shape.type === 'Point') {
        extent.extend(layer.getLatLng())
        points.push(layer)
      } else {
        extent.extend(layer.getBounds())
        shapes.push(layer)
      }
      layer.on('click', event => {
        popup(feature, layer.getLatLng?.() ?? event.latlng, edit).openOn(map)
      })
    }
    bounds.extend(extent)
    return { feature, extent }
  })

  function fit(extent = bounds) {
    map.closePopup()
    map.fitBounds(extent, {
      paddingTopLeft: [35, 90], paddingBottomRight: [48, 55],
      maxZoom: 16, animate: false,
    })
  }
  fit()
  // Keep points clickable when they fall inside polygons.
  for (const layer of shapes) layer.addTo(map)
  for (const point of points) point.addTo(map)

  const { setProvider, stop } = basemap(map, document.querySelector('#tile-error'))
  setProvider(provider)

  return {
    setProvider, fit,
    locate({ x, y, label }) {
      const center = [y, x]
      map.setView(center, 14, { animate: false })
      const title = document.createElement('strong')
      title.textContent = label
      L.popup().setLatLng(center).setContent(title).openOn(map)
    },
    select(index) {
      const { feature, extent } = entries[index]
      fit(extent)
      popup(feature, extent.getCenter(), edit).openOn(map)
    },
    destroy() {
      stop()
      observer.disconnect()
      map.remove()
    },
  }
}

export function basemap(map, warning) {
  let tiles
  let google
  let credit
  function setProvider(id) {
    google?.abort()
    credit?.remove()
    credit = null
    warning.hidden = true
    // Leaflet clears the active attribution in its layer removal listener.
    tiles?.remove().off()
    tiles = null
    const config = resolveLayer(id)
    if (!config?.url) return
    if (id !== 'google' || !keys.google) return addTiles(config, config.url, warning)
    google = new AbortController()
    const { signal } = google
    function unavailable() {
      tiles?.remove().off()
      tiles = null
      credit = null
      warning.hidden = false
    }
    googleRoadmap(map, keys.google, signal, (url, copyright) => {
      if (!tiles) addTiles(config, url, warning)
      if (!credit) {
        credit = document.createElement('span')
        map.attributionControl.getContainer().append(credit)
      }
      credit.textContent = ' ' + copyright
    }, unavailable).catch(error => {
      if (!signal.aborted && error.name !== 'AbortError') unavailable()
    })
  }
  function addTiles(config, url, warning) {
    const options = {
      maxNativeZoom: config.maxNativeZoom, minNativeZoom: config.minNativeZoom,
      maxZoom: 21, attribution: config.attribution, bounds: config.bounds,
      key: encodeURIComponent(keys[config.key] || ''),
      lang: ({ tr: 'tr_TR', ru: 'ru_RU', uk: 'uk_UA' })[t.lang] || 'en_US',
    }
    const base = L.tileLayer(url, options)
    if (config.hex) base.getTileUrl = coords => tileUrl(config, coords)
    if (config.bounds && !map.getBounds().intersects(config.bounds)) warning.hidden = false
    tiles = base
    if (config.overlay) {
      const overlay = L.tileLayer(config.overlay, { ...options, attribution: '' })
      overlay.on('tileerror', () => { if (map.hasLayer(overlay)) warning.hidden = false })
      tiles = L.layerGroup([base, overlay])
    }
    base.on('tileerror', () => { if (map.hasLayer(base)) warning.hidden = false })
    base.on('tileload', () => { if (map.hasLayer(base)) warning.hidden = true })
    tiles.addTo(map)
  }
  return { setProvider, stop: () => google?.abort() }
}
