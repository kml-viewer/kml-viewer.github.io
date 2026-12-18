import { t } from '../lib/i18n.js'
import { addPoint, mergeFile } from './merge.js'
import { downloadKml } from '../lib/files.js'
import { collectShapes, parseKml, readFile } from '../lib/kml.js'
import { basemap, draw } from '../map/map.js'
import { setText } from './placemark.js'

const $ = selector => document.querySelector(selector)

// Keep the editable XML tree separate from the live viewer until Apply.
function rows(body, items, append, offset = 0) {
  body.replaceChildren()
  body.closest('.sheet').scrollTop = 0
  let next = offset
  if (offset) {
    const cell = body.insertRow().insertCell()
    cell.colSpan = 3
    const previous = document.createElement('button')
    previous.textContent = '↑ ' + t.more
    previous.onclick = () => rows(body, items, append, Math.max(0, offset - 50))
    cell.append(previous)
  }
  function more() {
    const end = Math.min(next + 50, items.length)
    while (next < end) {
      append(body.insertRow(), items[next], next)
      next++
    }
    if (next === items.length) return
    const row = body.insertRow()
    const cell = row.insertCell()
    cell.colSpan = 4
    const button = document.createElement('button')
    button.textContent = t.more
    button.onclick = () => {
      row.remove()
      more()
    }
    cell.append(button)
  }
  more()
}

function field(row, label, value, multi = false) {
  const input = document.createElement(multi ? 'textarea' : 'input')
  input.setAttribute('aria-label', label)
  input.autocomplete = 'off'
  input.spellcheck = false
  input.value = value ?? ''
  if (multi) input.rows = 1
  row.insertCell().append(input)
  return input
}

// A closed polygon's last vertex mirrors the first, including elevation.
function vertices(node) {
  const result = []
  for (const element of node.getElementsByTagNameNS('*', '*')) {
    const track = element.localName === 'coord' && element.parentNode.localName === 'Track'
    if (!track && (element.localName !== 'coordinates' ||
        !['Point', 'LineString', 'LinearRing'].includes(element.parentNode.localName))) continue
    const text = element.textContent.trim()
    const tuples = track ? [text.split(/\s+/)] : text.split(/\s+/).map(pair => pair.split(','))
    const closed = element.parentNode.localName === 'LinearRing' && tuples.length > 2 &&
      tuples[0].slice(0, 2).every((v, i) => Number(v) === Number(tuples.at(-1)[i]))
    for (const tuple of closed ? tuples.slice(0, -1) : tuples) {
      result.push({ tuple, write(values) {
        tuple.splice(0, tuple.length, ...values)
        if (closed && tuple === tuples[0]) tuples[tuples.length - 1] = tuple
        element.textContent = track ? tuple.join(' ') : tuples.map(pair => pair.join(',')).join(' ')
      } })
    }
  }
  return result
}

export function editTable(current, original, features, provider, apply, filename, chooseEntry, overlays) {
  const dialog = $('#editor')
  const error = dialog.querySelector('[role=alert]')
  const filter = $('#filter-rows')
  const body = $('#edit-rows')
  const coords = $('#vertices')
  let source, doc, nodes, active, selected, changed, placePoint
  const invalid = new Set()
  const L = window.L
  dialog.showModal()
  const map = L.map('mini-map', {
    preferCanvas: true, attributionControl: false, minZoom: 1, maxZoom: 21,
    zoomAnimation: false, scrollWheelZoom: false,
  })
  L.control.attribution({ prefix: false }).addTo(map)
  const tiles = basemap(map, $('#mini-warning'))
  const drawing = L.featureGroup().addTo(map)
  const observer = new ResizeObserver(() => map.invalidateSize({ animate: false }))
  observer.observe(map.getContainer())

  function preview() {
    drawing.clearLayers()
    const shapes = collectShapes(active.node).shapes
    for (const shape of shapes) drawing.addLayer(draw(shape, active.feature.style))
    if (placePoint) {
      // Keep the styled canvas dot and give it a larger, draggable hit area.
      const dot = drawing.getLayers()[0]
      const handle = L.marker(dot.getLatLng(), {
        icon: L.divIcon({ className: 'point-handle', iconSize: [40, 40] }),
        title: t.dragPoint, draggable: true, keyboard: false,
        autoPan: true, autoPanPadding: [24, 24],
      }).addTo(drawing)
      handle.on('drag', () => {
        const position = handle.getLatLng()
        dot.setLatLng(position)
        placePoint(position)
      })
      handle.on('dragend', () => map.panInside(handle.getLatLng(), { padding: [22, 22], animate: false }))
    }
    const bounds = drawing.getBounds()
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [20, 20], maxZoom: 15, animate: false })
  }
  function validate() {
    error.hidden = invalid.size === 0
    error.textContent = error.hidden ? '' : t.coordinates + ' · ±180°, ±90°'
    return error.hidden
  }
  function vertexRow(row, vertex, i, singlePoint) {
    row.insertCell().textContent = i + 1
    const inputs = ['Lon', 'Lat', 'Z'].map((label, index) => {
      const input = field(row, label + ' ' + (i + 1), vertex.tuple[index])
      input.inputMode = 'decimal'
      input.oninput = () => {
        if (write()) preview()
      }
      return input
    })
    function write() {
      const values = inputs.map(item => item.value.trim().replace(',', '.'))
      if (!values[2]) values.pop()
      const valid = values.every((v, k) => v && Number.isFinite(Number(v)) &&
        Math.abs(Number(v)) <= [180, 90, Infinity][k])
      row.classList.toggle('invalid', !valid)
      if (valid) {
        invalid.delete(row)
        vertex.write(values)
        changed = true
      } else invalid.add(row)
      validate()
      return valid
    }
    if (singlePoint) {
      placePoint = position => {
        const { lat, lng } = position.wrap()
        inputs[0].value = lng.toFixed(6)
        inputs[1].value = lat.toFixed(6)
        return write()
      }
    }
  }
  function select(row, item) {
    if (active === item || !validate()) return
    selected?.classList.remove('selected')
    selected = row
    active = item
    row.classList.add('selected')
    const points = vertices(item.node)
    const shapes = item.feature.shapes
    const singlePoint = points.length === 1 && shapes.length === 1 && shapes[0].type === 'Point'
    $('#geometry').textContent = [...new Set(shapes.map(s => s.type))].join(', ') + ' · ' +
      (singlePoint ? t.dragPoint : t.coordinates + ' (' + points.length + ')')
    placePoint = null
    rows(coords, points, (row, vertex, i) => vertexRow(row, vertex, i, singlePoint))
    preview()
  }
  function render(focus = 0) {
    if (!validate()) return
    const query = filter.value.toLocaleLowerCase(t.lang)
    const items = nodes.filter(item => item.name.toLocaleLowerCase(t.lang).includes(query))
    active = null
    rows(body, items, (row, item, i) => {
      row.insertCell().textContent = item.number
      row.onclick = row.onfocusin = () => select(row, item)
      for (const key of ['name', 'description']) {
        const input = field(row, key === 'name' ? t.placemark : t.description, item[key], key === 'description')
        input.oninput = () => {
          item[key] = input.value
          setText(item.node, key, input.value)
          changed = true
        }
        input.onfocus = () => select(row, item)
      }
      if (i === focus) select(row, item)
    }, Math.max(0, focus - 25))
    if (focus && selected?.isConnected) {
      const name = selected.querySelector('input')
      name.focus()
      name.select()
    }
    if (!items.length) {
      const message = body.insertRow().insertCell()
      message.colSpan = 3
      message.textContent = t.empty
      coords.replaceChildren()
      placePoint = null
      drawing.clearLayers()
      $('#geometry').textContent = ''
    }
  }
  function load(xml, records, focus) {
    source = xml
    changed = false
    doc = new DOMParser().parseFromString(xml, 'application/xml')
    const placemarks = Array.from(doc.getElementsByTagNameNS('*', 'Placemark'))
    nodes = records.map((feature, i) => ({
      feature, number: i + 1, node: placemarks[feature.index], name: feature.name, description: feature.description,
    }))
    filter.value = ''
    invalid.clear()
    render(focus)
  }
  load(current, features)
  tiles.setProvider(provider, overlays)
  filter.oninput = () => render()
  $('#reset').onclick = () => load(original, parseKml(original).features)
  const picker = $('#import-picker')
  const controls = Array.from(dialog.querySelectorAll('.edit-actions button, .editor-buttons button'))
  function showError(e) {
    error.textContent = e.message || t.invalid
    error.hidden = false
  }
  function serialize() {
    return changed ? new XMLSerializer().serializeToString(doc) : source
  }
  function append(update) {
    // Work on a detached copy, so a failed import leaves the draft intact.
    const draft = doc.cloneNode(true)
    update(draft)
    const xml = new XMLSerializer().serializeToString(draft)
    const { features } = parseKml(xml)
    if (features.length <= nodes.length) throw Error(t.noData)
    load(xml, features, nodes.length)
  }
  $('#add-row').onclick = () => {
    if (!validate()) return
    try {
      append(draft => addPoint(draft, t.placemark + ' ' + (nodes.length + 1), map.getCenter().wrap()))
    } catch (e) { showError(e) }
  }
  map.on('click', event => {
    if (placePoint?.(event.latlng)) preview()
  })
  $('#export-draft').onclick = () => {
    if (!validate()) return
    try { downloadKml(parseKml(serialize()).xml, filename) } catch (e) { showError(e) }
  }
  $('#import').onclick = () => { if (validate()) picker.click() }
  picker.onchange = async () => {
    const file = picker.files[0]
    picker.value = ''
    if (!file || !validate()) return
    const handler = picker.onchange
    const currentSession = () => dialog.open && handler === picker.onchange
    for (const button of controls) button.disabled = true
    try {
      const data = await readFile(file, names => currentSession() ? chooseEntry(names) : null)
      if (currentSession() && data && validate()) append(draft => mergeFile(draft, data.xml, data.entry || file.name))
    } catch (e) {
      if (currentSession()) showError(e)
    } finally {
      if (currentSession()) for (const button of controls) button.disabled = false
    }
  }
  $('#apply').onclick = async () => {
    if (!validate()) return invalid.values().next().value.querySelector('input').focus()
    try {
      await apply(parseKml(serialize()))
      dialog.close()
    } catch (e) {
      showError(e)
    }
  }
  dialog.onclose = () => {
    observer.disconnect()
    tiles.stop()
    map.remove()
    body.replaceChildren()
    coords.replaceChildren()
    filter.value = ''
    $('#geometry').textContent = ''
    for (const button of controls) {
      button.disabled = false
      button.onclick = null
    }
    picker.onchange = null
    $('#reset').onclick = $('#apply').onclick = filter.oninput = dialog.onclose = null
  }
}
