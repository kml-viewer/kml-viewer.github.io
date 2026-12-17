# KML Viewer

[Open KML Viewer](https://kml-viewer.github.io/) · [Istanbul sample](assets/istanbul.kml) · [SVG logo](assets/logo.svg) · [PNG logo](assets/logo.png)

Open KML, KMZ, GPX, GeoJSON or ZIP files (including Shapefiles) from your device or a public HTTPS link. Explore its features, switch map layers, edit attributes and coordinates in a table, and download a KML copy. The viewer runs in your browser and supports 36 languages.

For sensitive locations, choose **Map privacy → No basemap** before opening the file. Online map providers see the area in view. Analytics and session replay are optional.

## Development

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Visit [the local viewer](http://127.0.0.1:47823/). Use `pnpm build` to generate the static site in `dist/`.

## Documentation

- [Opening, editing and exporting files](docs/viewer.md)
- [Maps, provider keys and place search](docs/maps.md)
- [Privacy, analytics and sponsors](docs/privacy.md)
- [Languages, SEO, AMP and Pages deployment](docs/deployment.md)
- [Local tests and the browser matrix](docs/testing.md)
