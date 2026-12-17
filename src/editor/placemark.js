import { parseKml } from '../lib/kml.js'
import { t } from '../lib/i18n.js'

const child = (parent, name) => Array.from(parent.children).find(n => n.localName === name)

export function setText(parent, name, value) {
  let element = child(parent, name)
  if (value === (element?.textContent.trim() ?? '')) return
  if (!element) {
    const tag = parent.prefix ? parent.prefix + ':' + name : name
    element = parent.ownerDocument.createElementNS(parent.namespaceURI, tag)
    const before = name === 'name' ? parent.firstChild : Array.from(parent.children)
      .find(n => !['name', 'visibility', 'open', 'address', 'phoneNumber', 'Snippet'].includes(n.localName))
    parent.insertBefore(element, before ?? null)
  }
  element.textContent = value
}

// Edit the source tree instead of regenerating a document from the flat map.
// Keep folders, styles, extended properties and unsupported geometries intact.
export function editPlacemark(xml, index, apply) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const node = doc.getElementsByTagNameNS('*', 'Placemark')[index]
  const point = child(node, 'Point')
  const dialog = document.querySelector('#properties')
  const form = dialog.querySelector('form')
  const fields = form.elements
  const message = dialog.querySelector('[role=alert]')
  fields.titleText.value = child(node, 'name')?.textContent.trim() ?? ''
  fields.details.value = child(node, 'description')?.textContent.trim() ?? ''
  fields.position.value = point ? child(point, 'coordinates')?.textContent.trim() ?? '' : ''
  fields.position.closest('label').hidden = !point
  message.hidden = true
  form.onsubmit = async event => {
    event.preventDefault()
    try {
      if (point) {
        const coords = fields.position.value.split(',').map(v => v.trim())
        if (coords.length < 2 || coords.length > 3 || coords.some(n => !n || !Number.isFinite(Number(n))) ||
            Math.abs(coords[0]) > 180 || Math.abs(coords[1]) > 90) throw Error(t.coordinates + ' · ±180°, ±90°')
        setText(point, 'coordinates', coords.join(','))
      }
      setText(node, 'name', fields.titleText.value)
      setText(node, 'description', fields.details.value)
      const data = parseKml(new XMLSerializer().serializeToString(doc))
      await apply(data)
      dialog.close()
    } catch (error) {
      message.textContent = error.message
      message.hidden = false
    }
  }
  dialog.onclose = () => {
    form.reset()
    form.onsubmit = null
    dialog.onclose = null
  }
  dialog.showModal()
}
