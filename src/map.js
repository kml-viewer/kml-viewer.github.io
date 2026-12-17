// Load the browser bundle as a classic script. Older Leaflet UMD builds
// use top-level "this" to publish L, which is undefined in ES modules.
await new Promise((resolve, reject) => {
  const script = document.createElement('script')
  script.src = new URL('../vendor/leaflet.js', import.meta.url)
  script.onload = resolve
  script.onerror = () => reject(Error('The map library could not load. Reload the viewer and try again.'))
  document.head.append(script)
})

const L = window.L
const osm = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const providers = {
  street: { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: osm, maxNativeZoom: 19 },
  terrain: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: osm + ', SRTM · <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA</a>)',
    maxNativeZoom: 17,
  },
}

function draw({ type, points }, style) {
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

function popup(feature, latlng) {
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
  return L.popup({
    maxWidth: Math.min(300, document.querySelector('#map').clientWidth - 85),
    maxHeight: 190, autoPanPaddingTopLeft: [12, 64], autoPanPaddingBottomRight: [12, 32],
  }).setLatLng(latlng).setContent(panel)
}

export function createMap(features, provider) {
  const map = L.map('map', {
    zoomControl: false, preferCanvas: true, minZoom: 1, maxZoom: 21,
    zoomAnimation: false, attributionControl: false,
  })
  L.control.attribution({ prefix: false }).addTo(map)
  L.control.zoom({ position: 'bottomright' }).addTo(map)
  const observer = new ResizeObserver(() => map.invalidateSize({ animate: false }))
  observer.observe(map.getContainer())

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
        popup(feature, layer.getLatLng?.() ?? event.latlng).openOn(map)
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

  let tiles
  function setProvider(id) {
    const warning = document.querySelector('#tile-error')
    warning.hidden = true
    // Leaflet clears the active attribution in its layer removal listener.
    tiles?.remove().off()
    tiles = null
    const config = providers[id]
    if (!config) return
    tiles = L.tileLayer(config.url, {
      maxNativeZoom: config.maxNativeZoom, maxZoom: 21, attribution: config.attribution,
    })
    tiles.on('tileerror', () => { warning.hidden = false })
    tiles.on('tileload', () => { warning.hidden = true })
    tiles.addTo(map)
  }
  setProvider(provider)

  return {
    setProvider, fit,
    select(index) {
      const { feature, extent } = entries[index]
      fit(extent)
      popup(feature, extent.getCenter()).openOn(map)
    },
    destroy() {
      observer.disconnect()
      map.remove()
    },
  }
}
