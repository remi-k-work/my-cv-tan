# 02: Contact map parity - marker, popup, zoom buttons, flat-2D interaction

Part of the [map-modernization spec](../spec.md).

**What to build:** The contact map reaches full behavioural parity with the previous Leaflet map: react-map-gl's built-in default marker pin sits at the map centre (bottom-anchored); clicking the marker toggles a React-controlled popup carrying the existing translated two-line copy, dismissed by its close button or a map click; a top-left navigation control shows only the +/− zoom buttons (compass hidden); drag-rotate, pitch-with-rotate, touch-pitch and touch-rotation are disabled while pan, scroll-wheel zoom, double-click zoom, box zoom and keyboard navigation keep working. WebGL2 remains the accepted baseline with no custom fallback UI.

**Blocked by:** 01 - Contact map on MapLibre GL JS: OSM tiles, attribution, build/SSR wiring

**Status:** ready-for-agent

- [ ] The default marker pin is visible at the address centre with no custom marker image assets or icon-URL overrides.
- [ ] Clicking the marker opens the same two-line translated popup in English and Polish; clicking it again closes it; the close button and a map click also dismiss it.
- [ ] Top-left +/− zoom buttons are present with no compass; panning, scroll zoom, double-click zoom, box zoom and keyboard navigation work.
- [ ] Rotation and pitch gestures (desktop and touch) cannot change the map's bearing or tilt; the map stays flat 2D.
- [ ] The existing gates stay green and a manual `/contact` pass confirms the full behaviour matrix, including the contact form, address card layering, and a usable page with WebGL disabled.
