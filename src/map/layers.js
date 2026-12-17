import { thunderforest } from './defaults.js'

// The gallery uses local illustrations. Only the selected map requests tiles.
const osm = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const ibb = '© <a href="https://sehirharitasi.ibb.gov.tr/">İstanbul Büyükşehir Belediyesi</a>'
const carto = osm + ' · © <a href="https://carto.com/attribution/">CARTO</a>'
const thunder = '© <a href="https://www.thunderforest.com/">Thunderforest</a> · ' + osm
const france = osm + ' · <a href="https://www.openstreetmap.fr/">OSM France</a>'

export const layers = {
  osm: {
    name: 'OSM', style: 'city', url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: osm, maxNativeZoom: 19,
  },
  street: {
    name: 'OpenStreetMap', style: 'city', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: osm, maxNativeZoom: 19,
  },
  terrain: {
    name: 'OpenTopoMap', style: 'topo', url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: osm + ', SRTM · © <a href="https://opentopomap.org/">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA</a>)',
    maxNativeZoom: 17,
  },
  none: { name: '', style: 'empty' },
  esri: {
    name: 'Esri World Imagery', style: 'aerial', maxNativeZoom: 19,
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}.jpg',
    attribution: 'Powered by <a href="https://www.esri.com/">Esri</a> · <a href="https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9">Esri, Maxar, Earthstar Geographics and the GIS User Community</a>',
  },
  cycle: {
    name: 'OpenStreetMap FR · CyclOSM', style: 'cycle', url: 'https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',
    attribution: '<a href="https://www.cyclosm.org/">CyclOSM</a> · ' + france, maxNativeZoom: 20,
  },
  hot: {
    name: 'OpenStreetMap FR · HOT', style: 'hot', url: 'https://tile-{s}.openstreetmap.fr/hot/{z}/{x}/{y}.png',
    attribution: '<a href="https://www.hotosm.org/">HOT</a> · ' + france, maxNativeZoom: 19,
  },
}
for (const [id, name, style, path] of [
  ['istanbul', 'İstanbul Sokak', 'city', 'Rehber'],
  ['istanbul-air', 'İstanbul Uydu 2020', 'aerial', 'cbsc1/Uydu_2020_WM'],
  ['istanbul-dark', 'İstanbul Gece', 'night', 'cbsc1/RehberDark'],
  ['istanbul-gray', 'İstanbul Monokrom', 'gray', 'cbsc2/RehberGrayMap'],
]) {
  layers[id] = {
    name, style, country: 'TR', attribution: ibb, hex: true, maxNativeZoom: 20, minNativeZoom: 10,
    bounds: [[40.75, 27.9], [41.65, 30.1]],
    url: 'https://cbssrcache.ibb.gov.tr/' + path + '/Layers/_alllayers/L{z}/R{y}/C{x}.' + (style === 'aerial' ? 'jpg' : 'png'),
  }
}
for (const [path, name, style] of [
  ['light_all', 'Positron', 'gray'], ['dark_all', 'Dark Matter', 'night'],
  ['light_nolabels', 'No labels', 'pale'], ['rastertiles/voyager', 'Voyager', 'hot'],
]) {
  layers['carto-' + style] = {
    name: 'CARTO ' + name, style, attribution: carto, key: 'carto', maxNativeZoom: 19,
    url: (path.includes('/') ? 'https://cartodb-basemaps-{s}.global.ssl.fastly.net/' :
      'https://{s}.basemaps.cartocdn.com/') + path + '/{z}/{x}/{y}' +
      (path.endsWith('_all') ? '{r}' : '') + '.png',
  }
}
for (const [path, name, style] of [
  ['cycle', 'OpenCycleMap', 'cycle'], ['transport', 'Transport', 'hot'],
  ['transport-dark', 'Transport Dark', 'night'], ['landscape', 'Landscape', 'topo'],
  ['outdoors', 'Outdoors', 'cycle'], ['atlas', 'Atlas', 'city'], ['pioneer', 'Pioneer', 'sand'],
  ['neighbourhood', 'Neighbourhood', 'pale'], ['mobile-atlas', 'Mobile Atlas', 'city'],
]) {
  layers['tf-' + path] = {
    name: 'Thunderforest ' + name, style, attribution: thunder, key: 'thunderforest', maxNativeZoom: 20,
    url: 'https://{s}.tile.thunderforest.com/' + path + '/{z}/{x}/{y}.png?apikey={key}',
  }
}
for (const [id, name, service] of [
  ['istanbul-2015', 'İstanbul CBS 2015', 'CACHEMAP/Uydu_2015'],
  ['istanbul-relief', 'İstanbul CBS Kabartma', 'CACHEGIS/KabartmaHarita'],
]) {
  layers[id] = {
    ...layers.istanbul, name, style: id.endsWith('2015') ? 'aerial' : 'topo',
    url: 'https://cbsproxy.ibb.gov.tr/?' + service + '/Layers/_alllayers/L{z}/R{y}/C{x}.jpg',
  }
}
const hgm = {
  country: 'TR', key: 'hgm', maxNativeZoom: 19, bounds: [[35.5, 25], [42.5, 45.1]],
  attribution: '© <a href="https://www.harita.gov.tr/">HGM Atlas</a>',
}
const atlas = 'https://atlas.harita.gov.tr/webservis/'
layers['hgm-political'] = {
  ...hgm, name: 'HGM Atlas Siyasi', style: 'hot',
  url: 'https://basemaps.atlas.gov.tr/siyasi/{z}/{x}/{y}.png',
  withKey: atlas + 'harita/hgm_siyasi/{z}/{x}/{y}.png?apikey={key}',
}
layers['hgm-aerial'] = {
  ...hgm, name: 'HGM Atlas Hava', style: 'aerial',
  url: 'https://basemaps.atlas.gov.tr/hava/{z}/{x}/{y}.png',
  withKey: atlas + 'ortofoto/{z}/{x}/{y}.jpg?apikey={key}',
  labels: atlas + 'harita/hgm_ortofoto/{z}/{x}/{y}.png?apikey={key}',
}
layers.google = {
  name: 'Google Maps', style: 'city', key: 'google', maxNativeZoom: 20,
  url: 'https://www.google.com/maps/vt?lyrs=m&gl=tr&x={x}&y={y}&z={z}',
  withKey: 'https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}',
  attribution: '<a class="google-credit" href="https://maps.google.com/" translate="no">© Google Maps</a>',
}
for (const [id, name, server] of [
  ['waze', 'Waze', 'worldtiles1'], ['waze-live', 'Waze Live', 'livemap-tiles1'],
  ['waze-il', 'Waze IL', 'il-livemap-tiles1'],
]) {
  layers[id] = {
    name, style: 'pale', maxNativeZoom: 19,
    url: 'https://' + server + '.waze.com/tiles/{z}/{x}/{y}.png',
    attribution: '© <a href="https://www.waze.com/">Waze</a>',
  }
}
layers.yandex = {
  name: 'Yandex Maps', style: 'hot', key: 'yandex', maxNativeZoom: 19,
  url: 'https://core-renderer-tiles.maps.yandex.net/tiles?l=map&v=25.01.28-0&x={x}&y={y}&z={z}&scale=1&lang=tr_TR&experimental_dataprestable=1&apikey=&ads=disabled',
  withKey: 'https://tiles.api-maps.yandex.ru/v1/tiles/?l=map&projection=web_mercator&lang={lang}&x={x}&y={y}&z={z}&apikey={key}',
  attribution: '© <a href="https://yandex.com/maps/">Yandex Maps</a>',
}
layers['yandex-traffic'] = {
  ...layers.yandex, name: 'Yandex Traffic', style: 'traffic',
  // A fixed timestamp in the original example expires. Request the live overlay.
  overlay: 'https://core-jams-rdr-cache.maps.yandex.net/1.1/tiles?l=trf&lang=tr_TR&x={x}&y={y}&z={z}&scale=1&experimental_dataprestable=1&apikey=',
}
layers.wikimedia = {
  name: 'Wikimedia Maps', style: 'gray', maxNativeZoom: 19,
  url: 'https://maps.wikimedia.org/osm-intl/{z}/{x}/{y}{r}.png?lang=tr',
  attribution: '<a href="https://foundation.wikimedia.org/wiki/Policy:Maps_Terms_of_Use">Wikimedia Maps</a> · ' + osm,
}

// Optional per-tab overrides. Only the Thunderforest browser key is shipped.
export const keys = { thunderforest }
export function resolveLayer(id) {
  const layer = layers[id]
  if (!layer.key || !keys[layer.key]) return layer
  if (layer.key === 'carto') return { ...layer, url: layer.url + '?key={key}' }
  return { ...layer, url: layer.withKey || layer.url, overlay: layer.labels || layer.overlay }
}

export function tileUrl(layer, coords) {
  const hex = n => n.toString(16).padStart(8, '0')
  return layer.url.replace('{z}', String(coords.z).padStart(2, '0'))
    .replace('{x}', hex(coords.x)).replace('{y}', hex(coords.y))
}
