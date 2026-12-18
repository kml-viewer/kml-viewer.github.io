# Using the viewer

Choose **Open file** or drop a supported file onto the page. Try the [Istanbul sample](../assets/istanbul.kml) to explore a map without your own file. Open the language menu in the header to search by name or language code. Each entry includes the native name and a flag. Press Enter to select the first match or Escape to close the menu.

## Supported files

| Input | What opens |
| --- | --- |
| KML | Placemarks, folders, styles and extended properties in the original XML tree. |
| KMZ | The root `doc.kml`, or the first KML entry when it is absent. |
| GeoJSON or JSON | A feature collection, a single feature or a geometry in longitude and latitude order. |
| GPX | Waypoints, routes, tracks and available elevation values. |
| ZIP | Choose a KML, KMZ, GPX, GeoJSON, JSON or Shapefile dataset. The viewer opens a single candidate immediately. |

For a **Shapefile**, zip the `.shp` with its matching `.dbf` attributes, `.prj` projection and `.cpg` encoding when available. Keep the same base name and folder. The reader scans records directly and can ignore the `.shx` index. Use WGS 84 longitude and latitude for files without projection information. Check the result before relying on a converted projection.

Conversion to editable KML happens locally. GeoJSON attributes and GPX metadata may be represented as text fields. Preserve the original dataset for native formats, styles, projection information, extra dimensions or extensions that KML cannot represent.

## Opening a link

**Open URL** fetches a public HTTPS address directly from your browser. The host must allow cross-origin access from `https://kml-viewer.github.io`. A direct download link works if the server supplies the correct CORS headers. A file-sharing preview page returns HTML and cannot be opened as map data.

The viewer omits credentials and the referrer. It does not use a proxy, copy the address to the page URL or store it in browser storage. The remote server receives the request including its path and query. If access fails, download the file and use **Open file** instead.

## Working on a map

- **Features** (keyboard shortcut `/`) filters names in the open file. Select a result or click its geometry for properties and coordinates.
- **Find a place** shows Photon suggestions as you type. Select one or use the arrow keys and Enter to move the map. Escape clears the search. The file stays unchanged.
- The layer button opens the [map gallery](maps.md). **Fit all features** returns to the document's extent.
- In the popup, **Edit** changes the name and description. For a single point you can enter longitude, latitude and optional altitude, in that order. Use decimal degrees and a comma between fields.
- In the file toolbar, **Edit** opens a searchable table. Select a row to see its geometry on the mini map. Edit the name, description, longitude, latitude or altitude. Moving the first vertex of a closed polygon also moves its last vertex. **Apply** validates and redraws the map. **Revert** restores the initially opened data in the editor. Select **Apply** to use it.
- **Download** saves a UTF-8 KML copy of the applied changes. A KMZ import exports its main KML document. Embedded images and other archive members are not copied. Keep the original archive if you need them.

The viewer draws points, line strings, polygons with holes, multipart geometries and GPS tracks in 2D. It reads common line and fill styles. Descriptions are plain text. It does not follow network links, load external icons or display overlays, animations or 3D models. Treat downloaded KML as data from the original author. Other applications may follow links that this viewer ignores.

## Resource limits

Uncompressed files have no fixed file-size cutoff. The input, decoded XML, document tree and map geometry can all occupy memory at once. Very large inputs can slow down or exhaust the browser tab. ZIP and KMZ files are inspected before extraction. A 256 MiB expanded size limit applies to the chosen document and associated files together, including an inner KMZ. Unselected entries are skipped. Invalid archives can be rejected earlier by the decompressor.

## Offline access

After the service worker installs, reopen the viewer and choose a local file. **No basemap** works offline. Remote URLs, online map tiles and place searches require a connection. In the Playwright Firefox 99 and 107 builds, keep the tab open for offline use. The application can register as a file handler when installed in browsers supporting the File Handling API.

## Extending a document

In **Edit**, **Add row** appends a point at the center of the preview. To move a new or existing single point, drag its marker or click the mini map. Longitude and latitude update as you drag. Elevation stays unchanged. You can also type coordinates in the table. **Import** appends a supported file as a folder in the draft. Pick a dataset for mixed ZIP archives. Imported styles and local style references receive distinct IDs when necessary.

**Download** in the editor saves a KML copy of the current draft and keeps the editor open. **Apply** updates the main map. Closing the editor discards edits made since opening it. **Revert** restores the original document, including its original row count.
