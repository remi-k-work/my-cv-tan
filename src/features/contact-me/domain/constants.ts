// types
import type { StyleSpecification } from "maplibre-gl";

// The validation limits the contact-form field schemas enforce
export const NAME_MAX_LENGTH = 25;
export const EMAIL_MAX_LENGTH = 50;
export const SUBJECT_MAX_LENGTH = 40;
export const MESSAGE_MAX_LENGTH = 2048;

// The one tile origin the contact map loads from, declared once so the preconnect that warms it
// and the MapLibre style that reads it cannot drift apart: the canonical single-host URL, since the
// a/b/c subdomain placeholders are deprecated now that the tile service speaks HTTP/2/3
export const TILE_ORIGIN = "https://tile.openstreetmap.org";
export const TILE_URL = `${TILE_ORIGIN}/{z}/{x}/{y}.png`;

// OSM's standard layer serves tiles only up to z19; z20+ answers HTTP 400 without CORS headers.
// Declaring the ceiling lets MapLibre overzoom z19 tiles instead of requesting nonexistent ones.
export const OSM_MAX_TILE_ZOOM = 19;

// Minimal inline style: one OSM raster layer and the visible credit its tile usage policy requires
export const MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: [TILE_URL],
      tileSize: 256,
      maxzoom: OSM_MAX_TILE_ZOOM,
      attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>',
    },
  },
  layers: [
    {
      id: "osm",
      type: "raster",
      source: "osm",
    },
  ],
};
