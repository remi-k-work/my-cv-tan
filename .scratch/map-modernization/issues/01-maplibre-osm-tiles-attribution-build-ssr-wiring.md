# 01: Contact map on MapLibre GL JS - OSM tiles, attribution, build/SSR wiring

Part of the [map-modernization spec](../spec.md).

**What to build:** The contact **Static page** map now renders its OpenStreetMap raster tiles through MapLibre GL JS 6 and react-map-gl 8 instead of Leaflet. The existing lazy `ClientOnly` + `Suspense` boundary, tile-origin preconnect, hoisted fallback, tile origin/URL constants, map centre (longitude/latitude order) and zoom 17 are preserved; the map style is an inline minimal MapLibre style built from the tile URL, with an always-visible (non-compact) "© OpenStreetMap contributors" attribution linking to the OpenStreetMap copyright page. The Leaflet dependencies are removed, MapLibre's worker is bundled through Vite's `?worker&url` import + `setWorkerUrl`, and the Vite SSR config gains `ssr.noExternal` for maplibre-gl. The client-only map module and its lazy import are renamed from Leaflet to MapLibre, and the committed English/Polish dictionaries are regenerated for the rename with no copy change. Marker, popup, zoom buttons and flat-2D interaction arrive in ticket 02.

**Blocked by:** None (can start immediately)

**Status:** implemented

- [x] `leaflet`, `react-leaflet`, and `@types/leaflet` are gone; `maplibre-gl` and `react-map-gl` are installed; no Leaflet imports or assets remain.
- [x] The map renders the OSM raster tiles centred on the address at zoom 17 with the inline style (no external style URL, token, or new origin) and visible linked OSM attribution.
- [x] The worker URL setup and SSR `noExternal` config make the production build succeed; server rendering never imports MapLibre; the map chunk stays lazy and loads only on the contact page.
- [x] The `ClientOnly` + `Suspense` + `preconnect` + fallback behaviour and panel layout footprint are unchanged (fallback reserves space, address card stays above the map).
- [x] The map modules are renamed from Leaflet to MapLibre and the English/Polish dictionaries are regenerated with no copy changes.
- [x] `npm run gt:check`, type-check, lint, existing tests, and production build pass; a manual `/contact` check confirms tiles + attribution.

## Comments

- Implementation on 2026-12-28: swapped `leaflet`/`react-leaflet`/`@types/leaflet` for `maplibre-gl`/`react-map-gl`; renamed the lazy client-only map module to `react-maplibre`; added the inline OSM raster style with always-visible linked attribution; wired the Vite worker URL + `ssr.noExternal`; carried the existing marker and translated popup through the rename (with the default-pin popup offset) so the contact map does not regress and the GT dictionaries carry no copy change. Ticket 02 still owns the zoom buttons, flat-2D interaction lock, and full marker/popup parity verification. Verified `npm run gt:check`, `npm run type-check`, `npm run lint`, `npm test` (230 passing), `npm run build`, and a headless-Chrome `/contact` preview render (MapLibre canvas, marker, and attribution present).
- Code review on 2026-12-28 (fixed point `3ce0f8a`): Standards axis clean apart from minor nits — fixed the misleading import comment in the map constants. Spec axis flagged marker/popup carry-over as premature ticket-02 scope and a likely popup/marker overlap — kept the carry-over to avoid a regression and dictionary copy churn, and added the default-pin popup offset; zoom buttons and flat-2D lock remain deferred to ticket 02.
