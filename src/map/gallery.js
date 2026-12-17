import { keys, layers, layerPreview } from './layers.js'
import { thunderforest } from './defaults.js'
import { t } from '../lib/i18n.js'

export function setupGallery(onChange) {
  const provider = document.querySelector('#provider')
  const preference = document.querySelector('#preference')
  const gallery = document.querySelector('#gallery')
  const toggle = document.querySelector('#layers')
  const cards = document.querySelector('#cards')
  layers.none.name = t.none

  function close() {
    gallery.hidden = true
    toggle.setAttribute('aria-expanded', 'false')
  }
  function select(id) {
    provider.value = id
    preference.value = id
    toggle.querySelector('span').textContent = layers[id].name
    toggle.title = layers[id].name
    for (const card of cards.querySelectorAll('button')) {
      card.setAttribute('aria-pressed', String(card.dataset.layer === id))
    }
    onChange(id)
  }

  for (const country of ['001', 'TR']) {
    const heading = document.createElement('h3')
    heading.textContent = t.regions[country]
    const group = document.createElement('div')
    group.dataset.region = country
    cards.append(heading, group)
    for (const [id, layer] of Object.entries(layers)) {
      if ((layer.country || '001') !== country) continue
      // A flat preferences list avoids optgroup index offsets in WebKit 16.
      const prefix = layer.country ? heading.textContent + ' · ' : ''
      preference.add(new Option(prefix + layer.name, id))
      const card = document.createElement('button')
      card.dataset.layer = id
      const art = document.createElement('span')
      art.className = 'preview'
      const source = layerPreview(id)
      if (source) {
        const image = new Image()
        image.alt = ''
        image.loading = 'lazy'
        image.decoding = 'async'
        image.src = source
        art.append(image)
      } else art.classList.add('empty')
      const label = document.createElement('span')
      label.textContent = layer.name
      card.append(art, label)
      card.onclick = () => {
        select(id)
        close()
        toggle.focus()
      }
      group.append(card)
    }
  }

  // Blank overrides use the source's original public configuration.
  const inputs = []
  for (const brand of ['CARTO', 'Google', 'Thunderforest', 'Yandex']) {
    const label = document.createElement('label')
    const field = document.createElement('input')
    field.type = 'password'
    field.dir = 'ltr'
    field.autocomplete = 'off'
    field.dataset.key = brand.toLowerCase()
    field.placeholder = brand === 'Thunderforest' ? '••••••••' : t.key
    inputs.push(field)
    label.append(brand, field)
    gallery.querySelector('#keys').append(label)
  }
  gallery.querySelector('#apply-keys').onclick = () => {
    for (const field of inputs) keys[field.dataset.key] = field.value.trim()
    keys.thunderforest ||= thunderforest
    gallery.querySelector('details').open = false
    select(provider.value)
  }
  select(navigator.onLine ? 'street' : 'none')
  toggle.onclick = () => {
    if (!gallery.hidden) return close()
    gallery.hidden = false
    toggle.setAttribute('aria-expanded', 'true')
    cards.querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest' })
  }
  gallery.querySelector('.icon').onclick = () => { close(); toggle.focus() }
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !gallery.hidden) {
      close()
      toggle.focus()
    }
  })
  document.addEventListener('pointerdown', event => {
    if (!gallery.contains(event.target) && !toggle.contains(event.target)) close()
  })
  return { select, close }
}
