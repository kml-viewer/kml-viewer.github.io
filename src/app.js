import { readFile } from './kml.js'
import { banners, emailParts } from './sponsors.js'

const $ = selector => document.querySelector(selector)
const picker = $('#picker')
const provider = $('#provider')
const preference = $('#preference')
const search = $('#list-panel input')
const results = $('#results')
let viewer
let features = []
let request = 0

function notify(text = '') {
  $('#notice span').textContent = text
  $('#notice').hidden = !text
}
$('#notice button').onclick = () => notify()

function showViewer(visible) {
  document.body.classList.toggle('viewing', visible)
  $('#landing').hidden = visible
  $('#viewer').hidden = !visible
  $('.new').hidden = !visible
  search.value = ''
  results.replaceChildren()
  toggleList(false)
  window.scrollTo({ top: 0, behavior: 'instant' })
}

async function openFile(file) {
  const id = ++request
  notify('Opening file…')
  try {
    if (!file) {
      const response = await fetch('/assets/istanbul.kml')
      if (!response.ok) throw Error('The sample is unavailable. Please choose a local file.')
      file = new File([await response.blob()], 'istanbul.kml')
    }
    const data = await readFile(file)
    const { createMap } = await import('./map.js')
    if (id !== request) return
    viewer?.destroy()
    viewer = null
    showViewer(true)
    features = data.features
    $('#filename').textContent = file.name
    $('#count').textContent = features.length + (features.length === 1 ? ' feature' : ' features')
    viewer = createMap(features, provider.value)
    $('#features').focus({ preventScroll: true })
    notify(data.skipped ? 'Skipped ' + data.skipped + ' invalid or unsupported items.' : '')
  } catch (error) {
    if (id !== request) return
    if (!viewer) showViewer(false)
    notify(error.message || 'Could not open this file. Try a different KML or KMZ file.')
  }
}

function closeFile() {
  request++
  viewer?.destroy()
  viewer = null
  features = []
  $('#filename').textContent = ''
  $('#count').textContent = ''
  showViewer(false)
  notify()
  $('#browse').focus({ preventScroll: true })
}
$('#close').onclick = closeFile
$('#browse').onclick = $('.new').onclick = () => picker.click()
$('#sample').onclick = () => openFile()
picker.onchange = () => {
  const file = picker.files[0]
  picker.value = ''
  if (file) openFile(file)
}

const overlay = $('#drag-overlay')
window.addEventListener('dragover', event => {
  // WebKit can expose a file before populating the transfer's type list.
  const transfer = event.dataTransfer
  if (!transfer || (!transfer.files.length && !transfer.types.includes('Files'))) return
  event.preventDefault()
  overlay.hidden = false
})
window.addEventListener('dragleave', event => {
  if (!event.relatedTarget) overlay.hidden = true
})
window.addEventListener('drop', event => {
  event.preventDefault()
  overlay.hidden = true
  if (event.dataTransfer.files.length !== 1) return notify('Drop one KML or KMZ file at a time.')
  openFile(event.dataTransfer.files[0])
})

function searchKey(text) {
  return text.normalize('NFD').toLowerCase().replace(/\p{M}/gu, '').replaceAll('ı', 'i')
}

function renderList() {
  const query = searchKey(search.value.trim())
  results.replaceChildren()
  results.scrollTop = 0
  let index = 0
  function more() {
    let added = 0
    while (index < features.length && added < 100) {
      const position = index++
      const feature = features[position]
      if (query && !searchKey(feature.name).includes(query)) continue
      const button = document.createElement('button')
      button.textContent = feature.name
      const label = document.createElement('small')
      label.textContent = [...new Set(feature.shapes.map(shape => shape.type))].join(', ')
      button.append(label)
      button.onclick = () => {
        toggleList(false)
        viewer.select(position)
        $('#features').focus({ preventScroll: true })
      }
      results.append(button)
      added++
    }
    if (index < features.length) {
      const next = document.createElement('button')
      next.textContent = 'Show more'
      next.onclick = () => {
        next.remove()
        more()
      }
      results.append(next)
    }
  }
  more()
  if (!results.childElementCount) results.textContent = 'No matching features.'
}
function toggleList(open) {
  $('#features').setAttribute('aria-expanded', String(open))
  $('#list-panel').hidden = !open
  if (open) {
    renderList()
    search.focus()
  }
}
search.oninput = renderList
$('#features').onclick = () => toggleList($('#list-panel').hidden)
$('.fit').onclick = () => {
  toggleList(false)
  viewer.fit()
}
$('#map').addEventListener('pointerdown', () => toggleList(false))
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !$('#list-panel').hidden && !$('dialog[open]')) {
    toggleList(false)
    $('#features').focus()
  }
})

for (const option of provider.options) preference.add(option.cloneNode(true))
if (!navigator.onLine) provider.value = 'none'
provider.onchange = () => viewer?.setProvider(provider.value)
preference.onchange = () => {
  provider.value = preference.value
  provider.onchange()
}
for (const button of document.querySelectorAll('.privacy')) {
  button.onclick = () => {
    preference.value = provider.value
    $('#privacy').showModal()
  }
}

for (const { image, url, name } of banners) {
  if (!/^https:\/\//i.test(url) || !/^[\w.-]+\.(png|jpe?g|webp)$/i.test(image)) continue
  const link = document.createElement('a')
  link.href = url
  link.rel = 'sponsored nofollow noopener noreferrer'
  link.target = '_blank'
  const logo = new Image()
  logo.alt = name
  logo.src = '/banners/' + image
  link.append(logo)
  $('#banners').append(link)
}
$('.ad').onclick = () => {
  if (emailParts.length) {
    const email = emailParts.join('')
    $('#inquire').textContent = email
    $('#inquire').href = 'mailto:' + email + '?subject=Banner%20inquiry'
    $('#public').hidden = true
  }
  $('#sponsor').showModal()
}
for (const button of document.querySelectorAll('.dismiss')) {
  button.onclick = () => button.closest('dialog').close()
}

function setTheme(dark) {
  document.documentElement.classList.toggle('dark', dark)
  $('.theme').setAttribute('aria-pressed', String(dark))
}
try {
  setTheme(localStorage.getItem('theme') === 'dark')
} catch { /* Storage can be disabled. */ }
$('.theme').onclick = () => {
  const dark = !document.documentElement.classList.contains('dark')
  setTheme(dark)
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  } catch { /* Keep this tab's selection. */ }
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {
    console.warn('Offline access is unavailable.')
  })
}
if ('launchQueue' in window) {
  window.launchQueue.setConsumer(async launch => {
    if (launch.files.length) {
      try {
        await openFile(await launch.files[0].getFile())
      } catch {
        notify('File access denied. Choose the file from your device.')
      }
    }
  })
}
