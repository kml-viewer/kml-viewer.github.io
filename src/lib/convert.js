import { gpx } from '@tmcw/togeojson'
import { toKML } from '@placemarkio/tokml'

function readGPX(text) {
  if (/<!DOCTYPE/i.test(text)) throw Error()
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  if (doc.documentElement.localName !== 'gpx' || doc.getElementsByTagNameNS('*', 'parsererror').length) throw Error()
  return gpx(doc)
}

// Keep attributes as ExtendedData, including non-standard DBF name fields.
export function convert(source, type) {
  const data = type === 'shp' ? source : type === 'gpx' ? readGPX(source) : JSON.parse(source)
  const features = data.type === 'FeatureCollection' ? data.features :
    [data.type === 'Feature' ? data : { type: 'Feature', geometry: data }]
  if (!Array.isArray(features)) throw Error()
  for (const feature of features) {
    if (feature.type !== 'Feature' || !('geometry' in feature)) throw Error()
    const props = feature.properties ?? {}
    const label = Object.keys(props).find(key => /^(name|title|label|isim|ad|adi)$/i.test(key))
    if (!props.name && label) props.name = String(props[label] ?? '')
    if (typeof props.description === 'object') props.description = JSON.stringify(props.description)
  }
  return toKML({ type: 'FeatureCollection', features })
}
