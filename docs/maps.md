# Map services

The [layer catalogue](../src/map/layers.js) defines the tile address, zoom range and visible attribution of each map. The square previews are local illustrations of the style. They never request sample tiles from the providers. Selecting a layer preserves the current view and KML geometry. **No basemap** makes no tile requests.

| Group | Access and attribution |
| --- | --- |
| [OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) | Default street layer. Credit OpenStreetMap contributors. Use normal browser caching and avoid prefetching. |
| [OpenTopoMap](https://opentopomap.org/about) | Terrain, OpenStreetMap contributors, SRTM and OpenTopoMap cartography. |
| [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) | Aerial imagery with Esri and imagery provider credits. |
| [OSM France](https://www.openstreetmap.fr/usage/) | CyclOSM and Humanitarian styles. Check the host's nonprofit and traffic requirements before adding commercial sponsorship. |
| [İstanbul Büyükşehir Belediyesi](https://sehirharitasi.ibb.gov.tr/) | Street, aerial 2020, dark, monochrome, aerial 2015 and relief tiles for the İstanbul area. Zoom is decimal and tile rows and columns use eight hexadecimal digits. |
| [HGM Atlas](https://api.harita.gov.tr/atlasapidoc/hari%CC%87talar) | Siyasi and Hava use the Atlas host by default. A key switches to the newer service. With a key, Hava combines aerial imagery with its label overlay. |
| [CARTO](https://docs.carto.com/faqs/carto-basemaps) | Positron, Dark Matter, unlabelled and Voyager use the original raster addresses. The server can return a key-required image. Credit CARTO and OpenStreetMap. |
| [Thunderforest](https://www.thunderforest.com/docs/map-tiles-api/) | Cycle, transport, transport dark, landscape, outdoors, atlas, pioneer, neighbourhood and mobile atlas require an API key. Credit Thunderforest and OpenStreetMap. |
| [Yandex Maps](https://yandex.com/maps-api/docs/tiles-api/request.html) | Map and live traffic layers. A key switches the base to the Tiles API. |
| [Google Maps](https://developers.google.com/maps/documentation/tile/2d-tiles-overview) | The original roadmap tile address is the default. With a Map Tiles API key the viewer requests a session and viewport credits. |
| [Waze](https://www.waze.com/) | Waze, Waze Live and Waze IL use their respective tile hosts. |
| [Wikimedia](https://foundation.wikimedia.org/wiki/Policy:Maps_Terms_of_Use) | Wikimedia Maps with OpenStreetMap credits. |

## Layer panel and keys

The panel inside the map groups İstanbul and HGM under Türkiye. The two OpenStreetMap choices retain the original host variants. Every card selects a layer directly. The local previews illustrate map styles and do not reflect real-time service availability.

The **API key** section is optional. The [defaults](../src/map/defaults.js) include a public Thunderforest browser key. Other providers start with their original addresses. Overrides are masked and stay in the current page's memory. Clear a field and apply to restore its default. Every client-side key can be observed in browser requests. Use provider domain restrictions and quotas where available.

Some sources are legacy or unofficial endpoints. Verify usage rights and attribution with each provider before deployment, particularly for sponsored use. Tile availability depends on coverage, credentials, network and provider policy. The İstanbul 2015 and relief proxy returned HTTP 407 during checks, Wikimedia returned 403 and the old HGM host failed DNS resolution. The [new HGM service](https://api.harita.gov.tr/atlas-js/v1.0.0/atlas.js) is available with an appropriate key. The traffic overlay omits an expired timestamp. Failed tiles leave the local geometry accessible.

Add new tile templates and trusted attribution HTML in the catalogue. Rebuild to refresh the image host allowlist. Use `hex: true` for compatible İstanbul caches.

## Place search

[Leaflet GeoSearch](https://github.com/smeijer/leaflet-geosearch) supplies the Photon provider. Suggestions appear below the in-map search field after a short pause. Results are rendered as text. The public [Photon instance](https://github.com/komoot/photon) is for occasional use. Before sustained traffic, configure your own host in [geo.js](../src/map/geo.js). The separate **Features** filter searches only the local document.
