const maxBytes = 25 * 1024 * 1024
const tooLarge = 'Choose a file with up to 25 MB of KML data.'

export async function readFile(file) {
  if (!/\.(kml|kmz)$/i.test(file.name)) throw Error('Choose a .kml or .kmz file.')
  if (!file.size) throw Error('This file is empty.')
  if (file.size > maxBytes) throw Error(tooLarge)
  let bytes = new Uint8Array(await file.arrayBuffer())
  if (/\.kmz$/i.test(file.name)) bytes = await unpack(bytes)
  const encoding = bytes[0] === 0xff ? 'utf-16le' : bytes[0] === 0xfe ? 'utf-16be' : 'utf-8'
  return parseKml(new TextDecoder(encoding).decode(bytes))
}

async function unpack(bytes) {
  await import('../vendor/fflate.js')
  const { unzipSync } = window.fflate
  const entries = []
  try {
    // Inspect the directory first. Never expand images or other attachments.
    unzipSync(bytes, { filter(entry) {
      if (/\.kml$/i.test(entry.name) && !entry.name.startsWith('__MACOSX/')) entries.push(entry)
      return false
    } })
  } catch {
    throw Error('This KMZ archive is damaged or unreadable.')
  }
  const document = entries.find(entry => /^doc\.kml$/i.test(entry.name)) ?? entries[0]
  if (!document) throw Error('No KML document was found in this KMZ archive.')
  if (document.originalSize > maxBytes || document.size > maxBytes) throw Error(tooLarge)
  try {
    let selected = false
    const result = unzipSync(bytes, { filter({ name }) {
      if (selected || name !== document.name) return false
      selected = true
      return true
    } })
    return result[document.name]
  } catch {
    throw Error('Cannot extract the KML document. Try an unencrypted KMZ file.')
  }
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

function collectShapes(placemark) {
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
  if (/<!DOCTYPE/i.test(xml)) throw Error('KML files with a DOCTYPE declaration are unsupported.')
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (all(doc, 'parsererror').length || doc.documentElement.localName !== 'kml') {
    throw Error('This is not a valid KML document. Check the XML and try again.')
  }

  const styles = new Map()
  for (const style of [...all(doc, 'Style'), ...all(doc, 'StyleMap')]) {
    if (style.id) styles.set('#' + style.id, style)
  }

  const features = []
  let skipped = 0
  for (const placemark of all(doc, 'Placemark')) {
    const result = collectShapes(placemark)
    skipped += result.skipped
    if (!result.shapes.length) {
      if (!result.skipped) skipped++
      continue
    }
    features.push({
      name: content(placemark, 'name') || 'Placemark ' + (features.length + 1),
      description: content(placemark, 'description'),
      fields: properties(placemark),
      shapes: result.shapes,
      style: styleFor(placemark, styles),
    })
  }
  if (!features.length) throw Error('No mappable features found. Choose a file with points, paths or polygons.')
  return { features, skipped }
}
