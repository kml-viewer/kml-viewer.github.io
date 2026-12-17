import { t } from './i18n.js'

import { unpack } from './archive.js'
export { extractionLimit } from './archive.js'

export async function readFile(file, choose) {
  if (!/\.(?:kml|kmz|geojson|json|gpx|zip)$/i.test(file.name) || !file.size) throw Error(t.fileType)
  let type = file.name.split('.').pop().toLowerCase()
  let bytes = new Uint8Array(await file.arrayBuffer())
  let entry
  if (type === 'kmz' || type === 'zip') {
    const archive = await unpack(bytes, type === 'kmz', choose)
    if (!archive) return null
    type = archive.type
    bytes = archive.bytes
    entry = archive.entry
  }
  let text
  if (type !== 'shp') {
    const encoding = bytes[0] === 0xff ? 'utf-16le' : bytes[0] === 0xfe ? 'utf-16be' : 'utf-8'
    text = new TextDecoder(encoding).decode(bytes)
  }
  if (type !== 'kml') {
    try {
      const { convert } = await import('./convert.js')
      if (type === 'shp') text = (await import('./shapes.js')).shapes(bytes)
      text = convert(text, type)
    } catch {
      throw Error(t.error + ' (' + type.toUpperCase() + ')')
    }
  }
  const data = parseKml(text)
  if (/\.zip$/i.test(file.name)) data.entry = entry
  return data
}

function children(node, name) {
  return Array.from(node?.children ?? []).filter(child => child.localName === name)
}

function first(node, name) {
  return children(node, name)[0]
}

function content(node, name) {
  return first(node, name)?.textContent.trim() ?? ''
}

function all(node, name) {
  return Array.from(node?.getElementsByTagNameNS('*', name) ?? [])
}

function position(parts) {
  if (parts.length < 2 || !parts[0] || !parts[1]) return null
  const [lng, lat] = parts.map(Number)
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
  return [lat, lng]
}

function coordinates(node, min) {
  const points = content(node, 'coordinates').split(/\s+/).map(tuple => position(tuple.split(',')))
  return points.length >= min && points.every(Boolean) ? points : null
}

function geometry(node) {
  switch (node.localName) {
    case 'Point':
      return coordinates(node, 1)?.[0]
    case 'LineString':
    case 'LinearRing':
      return coordinates(node, 2)
    case 'Polygon': {
      const outer = first(node, 'outerBoundaryIs')
      const rings = [outer, ...children(node, 'innerBoundaryIs')]
        .map(boundary => coordinates(first(boundary, 'LinearRing'), 3))
      return rings.every(Boolean) ? rings : null
    }
    case 'Track': {
      const points = children(node, 'coord').map(coord => position(coord.textContent.trim().split(/\s+/)))
      return points.length >= 2 && points.every(Boolean) ? points : null
    }
  }
}

export function collectShapes(placemark) {
  const shapes = []
  let skipped = 0
  const queue = [...placemark.children]
  for (const node of queue) {
    if (node.localName === 'MultiGeometry' || node.localName === 'MultiTrack') {
      for (const child of node.children) queue.push(child)
    } else {
      const points = geometry(node)
      if (points) shapes.push({ type: node.localName, points })
      else if (points === null || node.localName === 'Model') skipped++
    }
  }
  return { shapes, skipped }
}

// KML colors store alpha first, then blue, green and red.
function color(style) {
  const value = content(style, 'color')
  if (!/^[\da-f]{8}$/i.test(value)) return
  return {
    hex: '#' + value.slice(6) + value.slice(4, 6) + value.slice(2, 4),
    opacity: parseInt(value.slice(0, 2), 16) / 255,
  }
}

function styleFor(placemark, styles) {
  let shared = styles.get(content(placemark, 'styleUrl'))
  if (shared?.localName === 'StyleMap') {
    const normal = children(shared, 'Pair').find(pair => content(pair, 'key') === 'normal')
    shared = first(normal, 'Style') ?? styles.get(content(normal, 'styleUrl'))
  }
  const inline = first(placemark, 'Style')
  const part = name => first(inline, name) ?? first(shared, name)
  const line = part('LineStyle')
  const polygon = part('PolyStyle')
  return {
    icon: color(part('IconStyle'))?.hex,
    line: color(line),
    width: Math.min(20, Math.max(1, Number(content(line, 'width')) || 4)),
    fill: color(polygon),
    filled: content(polygon, 'fill') !== '0',
    outlined: content(polygon, 'outline') !== '0',
  }
}

function properties(placemark) {
  const data = first(placemark, 'ExtendedData')
  return [
    ...all(data, 'Data').map(item => [content(item, 'displayName') || item.getAttribute('name'), content(item, 'value')]),
    ...all(data, 'SimpleData').map(item => [item.getAttribute('name'), item.textContent.trim()]),
  ].filter(([key, value]) => key && value)
}

export function parseKml(xml) {
  if (/<!DOCTYPE/i.test(xml)) throw Error(t.invalid + ' (DOCTYPE)')
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (all(doc, 'parsererror').length || doc.documentElement.localName !== 'kml') {
    throw Error(t.invalid)
  }

  const styles = new Map()
  for (const style of [...all(doc, 'Style'), ...all(doc, 'StyleMap')]) {
    if (style.id) styles.set('#' + style.id, style)
  }

  const features = []
  let skipped = 0
  for (const [index, placemark] of all(doc, 'Placemark').entries()) {
    const result = collectShapes(placemark)
    skipped += result.skipped
    if (!result.shapes.length) {
      if (!result.skipped) skipped++
      continue
    }
    features.push({
      index,
      name: content(placemark, 'name') || 'Placemark ' + (features.length + 1),
      description: content(placemark, 'description'),
      fields: properties(placemark),
      shapes: result.shapes,
      style: styleFor(placemark, styles),
    })
  }
  if (!features.length) throw Error(t.noData)
  return { features, skipped, xml }
}
