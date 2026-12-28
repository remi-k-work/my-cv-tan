# Modernize the contact map to MapLibre GL JS and react-map-gl

Status: ready-for-agent
Date: 2026-12-28
Scope: Replace leaflet + react-leaflet with maplibre-gl + react-map-gl for the single contact-page map, keeping the existing ClientOnly + Suspense lazy boundary, the OpenStreetMap raster tiles, the marker/popup behaviour, and the flat-2D interaction model.

## Problem Statement

The contact page's embedded map is the only map on the site. It runs on `leaflet` 1.9.4 (latest stable since May 2023) and `react-leaflet` 5.0.0 (latest stable since December 2024), while the actively maintained modern React map stack in 2026 is MapLibre GL JS 6 with react-map-gl 8. The Leaflet 2 line exists only as betas pinned by a react-leaflet beta, with no verified TanStack Start fit, so upgrading in place is not a safe path. The current map also ships without visible OpenStreetMap attribution, which the OSM tile usage policy requires, and it needs a manual marker-icon asset workaround at build time.

From the site owner's perspective, the contact map should move to the actively maintained stack without changing what visitors see or do: the same OSM raster map on the contact **Static page**, the same centre and zoom, the same single marker and translated popup, the same pan/zoom interaction, lazy client-only loading, and no new API keys or third-party origins. The migration should be small, contained to the contact map's modules and build configuration, and should not touch other pages or **Machine documents**.

## Solution

Replace Leaflet and react-leaflet with `maplibre-gl` 6 and `react-map-gl` 8 (maplibre endpoint) for the contact map only, preserving the existing `ClientOnly` + `Suspense` lazy-loading pattern. The map keeps the OpenStreetMap raster tiles, declared as an inline MapLibre style built from the existing tile URL, and now shows the required OpenStreetMap attribution. The marker uses react-map-gl's built-in pin, the popup stays click-to-toggle with the same translated copy, and the interaction stays flat 2D with top-left +/− zoom buttons. MapLibre's worker is bundled through Vite's worker URL import and the SSR configuration gets its documented `noExternal` entry. Dependencies, the map component module name, and the generated translation dictionaries are updated; no other routes or surfaces change.

## User Stories

1. As a visitor on the contact page, I want the embedded map to stay centred on the address at the same zoom level, so that the map still matches the address card floating over it.
2. As a visitor, I want the map to keep showing OpenStreetMap raster tiles, so that the map's appearance is unchanged.
3. As a visitor, I want panning, scroll-wheel zoom, double-click zoom, box zoom, and keyboard navigation to keep working, so that the map feels and behaves as before.
4. As a visitor, I want + and − zoom buttons in the top-left of the map, so that I can zoom without a scroll wheel or pinch gesture, as before.
5. As a visitor, I want clicking the marker to open the same translated popup invitation, so that the contact call to action still appears.
6. As a visitor, I want clicking the marker again to turn the popup off, so that the marker behaves predictably as a toggle.
7. As a visitor, I want the popup to close when I click its close button or click elsewhere on the map, so that dismissing it is easy.
8. As a Polish-speaking visitor, I want the popup copy to remain translated exactly as before, so that no localized text regresses.
9. As a mobile visitor, I want the map to stay flat and 2D even with multi-touch gestures, so that it never rotates or tilts and street labels never end up sideways.
10. As a visitor, I want to see the "© OpenStreetMap contributors" credit on the map, so that the map data is attributed as its usage policy requires.
11. As a visitor, I want the attribution link to open the OpenStreetMap copyright page in a safe new tab, so that the credit is checkable without losing my place.
12. As a visitor, I want the floating address card to keep painting above the map, so that the tilt card and contact details remain usable over the map.
13. As a visitor loading the contact page, I want the map area to keep the same fallback space while its code loads, so that the page layout does not jump.
14. As a visitor, I want the contact form and address card to render immediately on the server as before, so that the map's lazy loading never blocks the rest of the page.
15. As a visitor on a device without WebGL2, I want the rest of the contact page to work normally even if the map stays blank, so that the page does not break.
16. As a visitor, I want the page to preconnect to the tile origin, so that the map tiles load without an extra connection setup.
17. As a visitor, I want the map to make no requests to new third-party origins or services, so that my visit adds no unnecessary connections and no API key is involved.
18. As a visitor going to any other page, I want the map's code not to load, so that other pages stay as light as before.
19. As a keyboard user, I want the zoom controls and map keyboard navigation to remain operable, so that basic map movement does not require a pointer.
20. As the site owner, I want `leaflet`, `react-leaflet`, and the Leaflet type package removed and `maplibre-gl` and `react-map-gl` installed, so that the dependency list reflects the actively maintained stack.
21. As the site owner, I want the map component and its lazy import renamed from Leaflet to MapLibre, so that the codebase has no misleading Leaflet-named map modules.
22. As a maintainer, I want the tile origin and tile URL declared once and reused when building the MapLibre style, so that the preconnect and the tile source cannot drift apart.
23. As a maintainer, I want the map style declared inline rather than fetched from an external style URL, so that the map has no extra configuration or network dependency.
24. As a maintainer, I want the MapLibre Web Worker configured through Vite's worker URL import and the SSR `noExternal` configuration, so that production builds work under TanStack Start's server rendering and Cloudflare deployment.
25. As a maintainer, I want the existing `ClientOnly` + `Suspense` boundary preserved, so that browser-only MapLibre code is never evaluated during server rendering.
26. As a maintainer, I want all browser-side map code to stay in the lazy client-only chunk, so that server bundles do not import MapLibre.
27. As a maintainer, I want the committed English and Polish translation dictionaries regenerated after the module rename, so that key order matches GT's scan order and the translation coverage check stays green.
28. As a maintainer, I want the existing automated test suite, type-check, lint, and production build to remain green, so that the migration does not rely on any new test infrastructure.
29. As a maintainer, I want the migration verified manually on the contact page against a running build, so that the visual and interactive behaviour is checked where it is actually observable.
30. As a maintainer, I want no ADR or glossary churn for this reversible UI swap, so that domain documentation stays focused on durable decisions.
31. As a future maintainer, I want the research note that justified the choice to stay available, so that the alternatives and their trade-offs can be reviewed later.
32. As the site owner, I want the contact map's layout footprint and copy unchanged, so that this migration has no visible redesign side effects beyond the added attribution.

## Implementation Decisions

- **Packages**: remove `leaflet`, `react-leaflet`, and `@types/leaflet`; add `maplibre-gl` (^6.23.1) and `react-map-gl` (^8.2.0). No other dependencies change.
- **Map component module**: rename the lazy, client-only map component module and its component from the Leaflet name to a MapLibre name (`ReactMaplibre`). It imports MapLibre's stylesheet, `setWorkerUrl` from `maplibre-gl`, the worker URL through Vite's `?worker&url` query, and `Map`, `Marker`, `Popup`, `NavigationControl` from the `react-map-gl/maplibre` endpoint.
- **Lazy wrapper**: the contact map wrapper keeps `ClientOnly` + `Suspense` with the hoisted fill-elsewhere fallback element, keeps `preconnect(tileOrigin)`, and only swaps the lazy import target and the explanatory comment (from Leaflet touching `window` to MapLibre being browser/WebGL-only). The lazy boundary stays the only SSR guard.
- **Inline style and tile source**: the map constants module keeps the existing tile origin and tile URL exports and gains a minimal MapLibre style object (style version 8) built from the tile URL: one raster source pointing at the tile URL with tile size 256 and attribution HTML linking "© OpenStreetMap contributors" to the OpenStreetMap copyright page, plus one raster layer referencing that source. No external style URL, sprite, glyphs, or token is introduced.
- **Map centring and zoom**: the existing map centre coordinates (Rzeszów address) and zoom 17 are kept; MapLibre takes longitude before latitude, so the centre is passed in longitude/latitude order to both the map's initial view state and the marker.
- **Attribution control**: MapLibre's attribution control stays enabled in non-compact mode so the OpenStreetMap credit is always visible rather than hidden behind a toggle.
- **Marker**: use react-map-gl's built-in default marker pin anchored at its bottom; remove the Leaflet marker image imports and the default-icon URL override. A custom, keyboard-focusable marker button is deliberately not built (accepted trade-off).
- **Popup**: use React state to control a MapLibre popup mounted only while open. Clicking the marker toggles it; the popup closes on its close button or on clicking the map (MapLibre's default close-on-click). The same two-line translated copy is rendered inside, anchored at the bottom of the marker.
- **Flat-2D interaction**: retain pan, scroll zoom, double-click zoom, box zoom, and keyboard interaction; disable drag rotation, pitch with rotate, touch pitch, and touch rotation. Render a navigation control at the top-left with the compass hidden, giving the +/− zoom buttons Leaflet previously provided.
- **Build and SSR configuration**: configure the MapLibre worker through the official Vite snippet in the client-only map module (`?worker&url` import + `setWorkerUrl`), and add `ssr: { noExternal: ["maplibre-gl"] }` to the Vite config as MapLibre's documentation requires for Vite-based SSR frameworks. No existing build options or code-splitting groups are changed.
- **Layout footprint**: the map fills the same contact panel with the same stacking context so the floating address card remains above it; MapLibre's CSS is imported with the map module.
- **Translations**: the popup copy stays unchanged; after renaming the module containing translated strings, run the GT generator so the committed English and Polish dictionaries match GT's new scan order.
- **Documentation**: no ADR and no glossary changes; the decision rationale remains in the research note.
- **WebGL2 baseline**: accept MapLibre's WebGL2 requirement; no custom fallback UI is added.

## Testing Decisions

- Good tests assert external behaviour, not implementation details; the migrated map is a third-party WebGL canvas whose visual and gesture behaviour is not meaningfully assertable in the repo's node-mode vitest setup.
- **No new automated test seam.** This mirrors the view-transitions feature's precedent: visual behaviour is verified manually against a running build, and no browser-mode or Playwright infrastructure is introduced.
- The existing test suite must stay green unchanged; in particular, the translation coverage check validates the regenerated dictionaries, and the surface tests must not regress.
- The migration's automated verification gates are: the dictionary check after regeneration, type-check, lint, the existing test suite, and a production build (which exercises the Vite worker bundling, the SSR `noExternal` configuration, and the lazy client-only split).
- Manual verification on the contact page covers: OSM raster tiles render at the saved centre/zoom; the marker pin is visible; clicking the marker toggles the popup with the correct English and Polish copy; the close button and map click dismiss it; +/− zoom buttons appear top-left without a compass; rotation/tilt gestures are disabled; the OpenStreetMap attribution is visible and linked; the address card layers above the map; other routes do not load the map chunk; server rendering produces no browser-import errors; and the layout/fallback behave as before.
- Prior art: the view-transitions feature chose the same split - pure/unit seams where a pure function exists, a manual production-build matrix for visual behaviour, and the existing suite untouched.

## Out of Scope

- Switching away from OpenStreetMap raster tiles (vector tiles, external style URLs, hosted style services, API keys, or self-hosted tiles).
- Custom marker artwork or a keyboard-focusable/custom button marker.
- Enabling rotation, pitch, 3D gestures, terrain, or a compass control.
- A custom UI fallback when WebGL2 is unavailable.
- New automated tests, browser-mode vitest, or Playwright.
- Changing the map coordinates, zoom level, panel layout footprint, floating address card, contact form, or popup copy.
- Changes to other routes, pages, **Machine documents**, or SEO/GEO surfaces.
- ADR or glossary updates.

## Further Notes

- Research and rationale live in `_scratchpad/maps-modernization.md` (version/peer-dependency facts, candidate comparison, migration sketch, bundle-size caveats, rejected options such as the Leaflet 2 beta, OpenLayers, deck.gl, Google Maps, and Mapbox).
- Bundle size: the raw MapLibre bundle is roughly an order of magnitude larger than Leaflet's (~1 MB vs ~150 KB minified), but it stays in the lazy map chunk and only loads on the contact page; Vite tree-shaking may reduce the built size. Watch the build's chunk warnings.
- MapLibre GL JS 6 is ESM-only and requires explicit worker configuration with a bundler; its official docs cover the Vite `?worker&url` + `setWorkerUrl` pattern and the `ssr.noExternal` note for TanStack Start/Astro-style SSR.
- The OpenStreetMap tile usage policy requires visible licence attribution; the current Leaflet map does not show it, so the added credit is a policy fix rather than a redesign.
- The contact page is a **Static page**; **Machine documents** (Twins, sitemap, AI index) and the site's other **Surfaces** are untouched.
- Renaming a file containing translation calls changes dictionary key order per the repo conventions; the GT generator must be run and its output committed (no copy should change).
- Prior dependency surface: `leaflet` 1.9.4 / `react-leaflet` 5.0.0 / `@types/leaflet` 1.9.23; research finalised 2026-12-28.
