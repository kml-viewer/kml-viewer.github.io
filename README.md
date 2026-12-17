# KML Viewer Online

[Open KML Viewer](https://kml-viewer.github.io/) to inspect a KML or KMZ file on an interactive map. Drop a file on the page, use **Browse files**, or try the [Istanbul sample](assets/istanbul.kml).

## Explore a file

- Search placemarks by name in **Features**. Select a result or click a shape to inspect its description and extended data.
- Switch between OpenStreetMap, OpenTopoMap and **No basemap** while keeping the current view. Use **Fit all features** to return to the full extent.
- Close the file to clear the current view. The original file remains unchanged.

The viewer draws points, lines, polygons with holes, multi-part geometries and GPS tracks in 2D. It reads common KML line and fill styles. Altitude, time animation, 3D models, image overlays and external icons are outside its scope. Network links are ignored and descriptions are displayed as text.

Each file and its main KML document are limited to 25 MiB. In a KMZ, the viewer opens the root `doc.kml` or the first KML entry if that file is absent. Very large documents can still take time and memory to render.

## Privacy and offline access

The browser reads your file in memory. The viewer has no upload endpoint or analytics script. Online basemaps request tiles for the area in view. The provider receives your IP address and tile coordinates. For sensitive files, open **Map privacy** and choose **No basemap** before opening the file.

After the first successful service worker installation, the application can reopen offline. Local files, the sample, search and geometry rendering work without a connection. The service worker caches a fixed list of site assets. It excludes user files and map tiles. The theme preference is stored locally.

The street map uses [OpenStreetMap](https://www.openstreetmap.org/copyright) under its [tile usage policy](https://operations.osmfoundation.org/policies/tiles/). The terrain map uses [OpenTopoMap](https://opentopomap.org/about), with OpenStreetMap and SRTM data and [CC BY-SA cartography](https://creativecommons.org/licenses/by-sa/3.0/).

## Development

Serve the repository root over HTTP. The site uses plain HTML, CSS and JavaScript. GitHub Pages can publish the root of `main` directly.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the local viewer](http://127.0.0.1:47823/). On Windows with PowerShell script execution disabled, use `pnpm.cmd` for these commands.

`pnpm dev` uses nodemon to restart the server on changes to the app, the HTML, the service worker or the server itself. Refresh the tab to see your edits. Development requests bypass the offline cache. Stop the development server and run `pnpm preview` to exercise the production service worker.

```sh
pnpm exec playwright install chromium firefox webkit
pnpm test
```

The tests start an isolated server on port 47824 and mock tile requests. They cover file input, geometry parsing, map switching, offline use, privacy, layout, sponsor configuration and search metadata.

- `pnpm vendor` copies Leaflet, fflate, DM Sans and their licenses from the locked dependencies to `vendor/`. The site serves these assets locally.
- `node tools/artwork.mjs` renders the application icons and 1200 × 630 sharing image with Chromium.
- Update the asset list and increment the cache version in `sw.js` when changing published files. Close existing tabs for the new service worker to activate.
- The canonical URL, Open Graph tags and structured data are in `index.html`. Keep `sitemap.xml` and `robots.txt` aligned with the published address.

## Sponsorship

Use **Advertise here** on the site to ask about placement. The current inquiry link opens a public GitHub issue draft. Please omit private details.

To publish an approved banner, place a PNG, JPEG or WebP in `banners/` and add an entry to `banners` in [sponsors.js](sponsors.js). Each entry has a descriptive `name`, the local image filename in `image`, and an HTTPS destination in `url`. Links carry the sponsored and nofollow attributes. The sidebar moves below the viewer on smaller screens.

To enable email inquiries, configure `emailParts` in the same file. The dialog joins the parts when opened. This reduces exposure to simple address scrapers, but the address is still public.
