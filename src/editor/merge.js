// Add new features without flattening the source folders or shared styles.
function append(parent, tag, text) {
  const name = parent.prefix ? parent.prefix + ':' + tag : tag
  const node = parent.ownerDocument.createElementNS(parent.namespaceURI, name)
  if (text != null) node.textContent = text
  return parent.appendChild(node)
}

function container(doc) {
  const root = doc.documentElement
  const documentNode = Array.from(root.children).find(node => node.localName === 'Document')
  if (documentNode) return documentNode
  const wrapper = append(root, 'Document')
  for (const node of Array.from(root.children)) {
    if (node !== wrapper && node.localName !== 'NetworkLinkControl') wrapper.appendChild(node)
  }
  return wrapper
}

export function addPoint(doc, name, center) {
  const node = append(container(doc), 'Placemark')
  append(node, 'name', name)
  append(append(node, 'Point'), 'coordinates', center.lng.toFixed(6) + ',' + center.lat.toFixed(6))
}

export function mergeFile(doc, xml, name) {
  const source = new DOMParser().parseFromString(xml, 'application/xml')
  // Local id references must keep pointing to the imported styles and schemas.
  const used = new Set(Array.from(doc.querySelectorAll('[id]'), node => node.id))
  const renamed = new Map()
  for (const node of source.querySelectorAll('[id]')) {
    const old = node.getAttribute('id')
    let id = old
    for (let i = 2; used.has(id); i++) id = old + '-' + i
    used.add(id)
    renamed.set('#' + old, '#' + id)
    node.setAttribute('id', id)
  }
  for (const node of source.getElementsByTagNameNS('*', 'styleUrl')) {
    const ref = renamed.get(node.textContent.trim())
    if (ref) node.textContent = ref
  }
  for (const node of source.querySelectorAll('[schemaUrl]')) {
    const ref = renamed.get(node.getAttribute('schemaUrl'))
    if (ref) node.setAttribute('schemaUrl', ref)
  }
  const folder = append(container(doc), 'Folder')
  append(folder, 'name', name)
  for (const child of source.documentElement.children) {
    if (child.localName !== 'NetworkLinkControl') folder.appendChild(doc.importNode(child, true))
  }
}
