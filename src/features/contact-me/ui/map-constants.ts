// component css styles
import type { StyleSpecification } from "maplibre-gl";

// The one tile origin the contact map loads from, declared once so the preconnect that warms it
// and the MapLibre style that reads it cannot drift apart: the canonical single-host URL, since the
// a/b/c subdomain placeholders are deprecated now that the tile service speaks HTTP/2/3
export const TILE_ORIGIN = "https://tile.openstreetmap.org";
export const TILE_URL = `${TILE_ORIGIN}/{z}/{x}/{y}.png`;

// Minimal inline style: one OSM raster layer and the visible credit its tile usage policy requires
export const MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: [TILE_URL],
      tileSize: 256,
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
