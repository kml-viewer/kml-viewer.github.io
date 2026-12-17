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

After the first successful service worker installation, supported browsers can reopen the application offline. In the Firefox 99 and 107 test builds, keep the tab open when going offline. Local files, the sample, search and geometry rendering work without a connection. The service worker caches a fixed list of site assets. It excludes user files and map tiles. The theme preference is stored locally.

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
- The application modules and styles live under `src/`. The root contains the entry page, service worker, manifest and search metadata for GitHub Pages.
- [SVG logo](assets/logo.svg) · [Transparent 1024 × 1024 PNG](assets/logo.png). Run `node tools/artwork.mjs` to render the PNG, application icons and 1200 × 630 sharing image from the SVG with Chromium.
- Update the asset list and increment the cache version in `sw.js` when changing published files. Close existing tabs for the new service worker to activate.
- The canonical URL, Open Graph tags and structured data are in `index.html`. Keep `sitemap.xml` and `robots.txt` aligned with the published address.

### Browser compatibility

Each CI job shares three parallel workers across Chromium, Firefox and WebKit. These are Playwright builds for Linux. The operating system and ESR milestones guide version selection. The tests do not emulate the retired operating systems or run branded Safari.

| Target | Playwright | Chromium | Firefox | WebKit | Reason for inclusion |
| --- | --- | --- | --- | --- | --- |
| `dialog` | 1.22.2 | 102 | 99 | 15.4 | [Native dialogs](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog) and the fallback before dynamic viewport units |
| `win7` | 1.29.2 | 109 | 107 | 16.4 | [Last Chrome generation for Windows 7 and 8.1](https://support.google.com/chrome/thread/185534985/) |
| `esr115` | 1.37.1 | 116 | 115 | 17.0 | Firefox 115 ESR generation and WebKit 17 |
| `esr128` | 1.46.1 | 128 | 128 | 18.0 | Firefox 128 ESR generation and WebKit 18 |
| `shell` | 1.49.1 | 131 | 132 | 18.2 | [Chromium headless shell transition](https://github.com/microsoft/playwright/issues/33566) |
| `esr140` | 1.54.2 | 139 | 140 | 26.0 | Firefox 140 ESR generation and WebKit 26 |
| `esr153` | 1.62.0 | 151 | 153 | 26.5 | [Firefox 153 ESR generation](https://wiki.mozilla.org/Release_Management/Release_owners) |
| `current` | Root lockfile | 159 | 159 | 27.2 | Production development toolchain |

The full suite uses the published Leaflet 1.9.4 bundle. Each compatibility job also checks sample rendering, popups and provider attribution with Leaflet 1.7.1, 1.8.0 and 1.9.0. These releases span [changes to the UMD loader, canvas and attribution controls](https://github.com/Leaflet/Leaflet/blob/v1.9.4/CHANGELOG.md). The extra libraries are test fixtures only.

The CI setup caches pnpm downloads by both lockfiles and packages the site and installed dependencies once. Parallel workers use [matching browser images](https://playwright.dev/docs/docker), avoiding additional package installs and browser downloads. New commits on a branch cancel superseded runs.

To run the compatibility checks locally, install the isolated fixtures and choose a target with its matching browser binaries available. Use the older runners only with the local site and mocked tile providers.

```sh
pnpm --dir tests/runners install --frozen-lockfile --ignore-scripts
pnpm test:compat --matrix
pnpm test:compat current
pnpm test:compat current --project=webkit
```

To check the published sitemap, set `CHECK_PUBLISHED=1` and run `pnpm test --project=chromium -g "sitemap and robots"`. The check verifies the HTTPS responses, XML namespace, page location, canonical link and verification tag. Search Console processing is a separate step.

## Sponsorship

Use **Advertise here** on the site to ask about placement. The current inquiry link opens a public GitHub issue draft. Please omit private details.

To publish an approved banner, place a PNG, JPEG or WebP in `banners/` and add an entry to `banners` in [src/sponsors.js](src/sponsors.js). Each entry has a descriptive `name`, the local image filename in `image`, and an HTTPS destination in `url`. Links carry the sponsored and nofollow attributes. The sidebar moves below the viewer on smaller screens.

To enable email inquiries, configure `emailParts` in the same file. The dialog joins the parts when opened. This reduces exposure to simple address scrapers, but the address is still public.
