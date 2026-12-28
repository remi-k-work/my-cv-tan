# 03: Contact map zoom ceiling stops at OSM's highest tile zoom

Part of the [map-modernization spec](../spec.md).

**What to build:** Zooming the contact map must never request OpenStreetMap tiles beyond the standard layer's z19 ceiling. The OSM raster source declares `maxzoom: 19` and the map caps camera zoom at 18 — the MapLibre zoom where OSM's 256px z19 tiles render 1:1 in MapLibre's 512px world — so zoom buttons, scroll, double-click, box zoom and keyboard zoom all stop at the ceiling with no failed tile requests, no console errors and no blurry overzoomed tiles. Initial zoom 17, the flat-2D lock, marker, popup, attribution and all other behaviour stay unchanged.

**Blocked by:** None

**Status:** implemented

- [x] The OSM raster source declares `maxzoom: 19` so MapLibre clamps tile requests to the highest zoom OSM serves instead of asking for z20+.
- [x] The map caps camera zoom at 18 so zooming in through buttons, scroll, double-click, box zoom and keyboard stops at OSM z19 rendered 1:1, before raster rounding would request the nonexistent z20 tiles and leave blurry upscaled squares.
- [x] The existing gates stay green: `npm run type-check`, `npm run lint`, `npm test` (56 files, 230 tests passing) and `npm run build`.
- [x] A manual browser pass confirms zooming stops at the ceiling with no tile requests above OSM z19 and a clean console.

## Comments

- Implementation on 2026-12-28: the deployed `/contact` map returned HTTP 400 (with no CORS headers) from `tile.openstreetmap.org/20/...` when zooming in, which the browser surfaced as a CORS error. OSM's standard layer serves tiles only to z19 (`https://tile.openstreetmap.org/19/...` answers 200 with `Access-Control-Allow-Origin: *`; z20 answers 400 from Varnish before CORS headers exist), while MapLibre defaults to camera zoom 22 and raster source `maxzoom` 22, and its `roundZoom` for 256px tiles requests OSM tile zoom `round(camera zoom + 1)`. Added `OSM_MAX_TILE_ZOOM = 19` in `map-constants.ts` with `maxzoom` on the OSM raster source, and passed `maxZoom={OSM_MAX_TILE_ZOOM - 1}` (18) on the map in `react-maplibre.tsx` so the camera stops where OSM z19 displays 1:1. Initial zoom 17 kept; no ADR or glossary changes. Verified `npm run type-check`, `npm run lint`, `npm test` (56 files, 230 tests passing) and `npm run build`. The manual browser pass was left to the site owner because the earlier headless-Chrome session froze the machine; no Chrome was launched.
- Verification on 2026-12-28: the site owner's manual browser check confirmed the console is clean with no more tile errors and the maximum zoom limit working; ticked the manual-verification box.
- Follow-up on 2026-12-28: per code review (Standards axis, ADR-0009), moved the tile and map-style constants (including `OSM_MAX_TILE_ZOOM`) from `ui/map-constants.ts` into `domain/constants.ts` and updated the `contact-map` and `react-maplibre` imports; no translated strings changed, so no GT regeneration was needed.
