# Map services

The [layer catalogue](../src/map/layers.js) defines the tile address, zoom range and visible attribution of each map. The [square samples](../assets/map-layers/) are served from this site and cached on first use. Opening the gallery sends no requests to map providers. Selecting a layer preserves the current view and KML geometry. **No basemap** makes no tile requests.

| Group | Access and attribution |
| --- | --- |
| [OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) | Default street layer. Credit OpenStreetMap contributors. Use normal browser caching and avoid prefetching. |
| [OpenTopoMap](https://opentopomap.org/about) | Terrain, OpenStreetMap contributors, SRTM and OpenTopoMap cartography. |
| [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) | Aerial imagery with Esri and imagery provider credits. |
| [OSM France](https://www.openstreetmap.fr/usage/) | CyclOSM and Humanitarian styles. Check the host's nonprofit and traffic requirements before adding commercial sponsorship. |
| [İstanbul Büyükşehir Belediyesi](https://sehirharitasi.ibb.gov.tr/) | Street, aerial 2020, dark, monochrome, aerial 2015 and relief tiles for the İstanbul area. Zoom is decimal and tile rows and columns use eight hexadecimal digits. |
| [CARTO](https://docs.carto.com/faqs/carto-basemaps) | Positron, Dark Matter, unlabelled and Voyager use the original raster addresses. The server can return a key-required image. Credit CARTO and OpenStreetMap. |
| [Thunderforest](https://www.thunderforest.com/docs/map-tiles-api/) | Cycle, transport, transport dark, landscape, outdoors, atlas, pioneer, neighbourhood and mobile atlas require an API key. Credit Thunderforest and OpenStreetMap. |
| [Yandex Maps](https://yandex.com/maps-api/docs/tiles-api/request.html) | The map requests spherical Web Mercator tiles to align with [Leaflet’s default CRS](https://leafletjs.com/reference.html#crs-epsg3857). A key switches to the Tiles API with the same projection. |
| [Google Maps](https://developers.google.com/maps/documentation/tile/2d-tiles-overview) | The original roadmap tile address is the default. With a Map Tiles API key the viewer requests a session and viewport credits. |
| [Waze](https://www.waze.com/) | Waze, Waze Live and Waze IL use their respective tile hosts. |
| [Wikimedia](https://foundation.wikimedia.org/wiki/Policy:Maps_Terms_of_Use) | Wikimedia Maps with OpenStreetMap credits. |

## Layer panel and keys

The panel inside the map groups six İstanbul layers under Türkiye. **OpenStreetMap** uses the standard tile host. **OpenStreetMap (Backup)** is a manual alternative using the lettered hosts. Both show the same map. Every card selects a layer directly. The local previews illustrate map styles and do not reflect real-time service availability.

The **API key** section is optional. The [defaults](../src/map/defaults.js) include a public Thunderforest browser key. Other providers start with their original addresses. Overrides are masked and stay in the current page's memory. Clear a field and apply to restore its default. Every client-side key can be observed in browser requests. Use provider domain restrictions and quotas where available.

Some sources are legacy or unofficial endpoints. Verify usage rights and attribution with each provider before deployment, particularly for sponsored use. Tile availability depends on coverage, credentials, network and provider policy. The İstanbul 2015 and relief proxy returned HTTP 407 during checks and Wikimedia returned 403. Failed tiles leave the local geometry accessible.

Add new tile templates and trusted attribution HTML in the catalogue. Rebuild to refresh the image host allowlist. Use `hex: true` for compatible İstanbul caches.

## Preview sources

The gallery uses static samples, independent of the open file. Each provider retains its own rights. Check the provider's terms before reusing a sample elsewhere.

- [Thunderforest](https://www.thunderforest.com/maps/) publishes examples of its nine styles used here. The CARTO samples come from its [basemap style catalogue](https://github.com/CartoDB/basemap-styles/tree/master/cartocss/web-styles).
- The [Google](https://developers.google.com/maps/documentation/maps-static/start) and [Yandex](https://yandex.ru/dev/jsapi-v2-1/doc/en/v2-1/dg/concepts/geoobjects) examples come from their documentation. The [Wikimedia sample](https://www.mediawiki.org/wiki/Help:Extension:Kartographer) shows the Kartographer style.
- [İstanbul's city map](https://sehirharitasi.ibb.gov.tr/) supplies the archive and relief previews. The street, 2020 aerial, gray and dark samples show the Golden Horn.
- OpenStreetMap, OpenTopoMap, OSM France, Esri and Waze samples come from the services listed above. Waze and Waze Live share an identical sample. Waze IL uses a view of Tel Aviv.

## Place search

[Leaflet GeoSearch](https://github.com/smeijer/leaflet-geosearch) supplies the Photon provider. Suggestions appear below the in-map search field after a short pause. Results are rendered as text. The public [Photon instance](https://github.com/komoot/photon) is for occasional use. Before sustained traffic, configure your own host in [geo.js](../src/map/geo.js). The separate **Features** filter searches only the local document.
