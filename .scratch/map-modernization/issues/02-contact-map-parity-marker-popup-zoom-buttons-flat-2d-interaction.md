# 02: Contact map parity - marker, popup, zoom buttons, flat-2D interaction

Part of the [map-modernization spec](../spec.md).

**What to build:** The contact map reaches full behavioural parity with the previous Leaflet map: react-map-gl's built-in default marker pin sits at the map centre (bottom-anchored); clicking the marker toggles a React-controlled popup carrying the existing translated two-line copy, dismissed by its close button or a map click; a top-left navigation control shows only the +/− zoom buttons (compass hidden); drag-rotate, pitch-with-rotate, touch-pitch and touch-rotation are disabled while pan, scroll-wheel zoom, double-click zoom, box zoom and keyboard navigation keep working. WebGL2 remains the accepted baseline with no custom fallback UI.

**Blocked by:** 01 - Contact map on MapLibre GL JS: OSM tiles, attribution, build/SSR wiring

**Status:** implemented

- [x] The default marker pin is visible at the address centre with no custom marker image assets or icon-URL overrides.
- [x] Clicking the marker opens the same two-line translated popup in English and Polish; clicking it again closes it; the close button and a map click also dismiss it.
- [x] Top-left +/− zoom buttons are present with no compass; panning, scroll zoom, double-click zoom, box zoom and keyboard navigation work.
- [x] Rotation and pitch gestures (desktop and touch) cannot change the map's bearing or tilt; the map stays flat 2D.
- [ ] The existing gates stay green and a manual `/contact` pass confirms the full behaviour matrix, including the contact form, address card layering, and a usable page with WebGL disabled.

## Comments

- Implementation on 2026-12-28: added the top-left `NavigationControl` with `showCompass={false}` and locked the map flat 2D (`dragRotate`, `pitchWithRotate`, `touchPitch` off; `touchZoomRotate.disableRotation()` and `keyboard.disableRotation()` on load) while leaving pan, scroll zoom, double-click zoom, box zoom and keyboard navigation enabled. Kept the built-in bottom-anchored marker and React-controlled toggling popup with the existing English/Polish copy and offset; the manual pass caught the light MapLibre popup inheriting the theme's light body text (hiding the copy and close button), so the popup content now forces dark text on its white card. Verified `npm run type-check`, `npm run lint`, `npm test` (56 files, 230 tests passing), `npm run gt:check`, `npm run build`, and a headless-Chrome `/contact` preview pass (24/24 checks: marker pin at centre with no custom icon assets, top-left +/− buttons with no compass, English/Polish popup toggle plus close button and map-click dismissal, pan/scroll/double-click/box/keyboard zoom and pan, drag/keyboard/touch rotation and pitch attempts keeping bearing and pitch at 0, visible linked OSM attribution, address card layering, 5-field contact form, clean console). The live WebGL-disabled browser pass was not repeated after the headless Chrome session froze the machine; the WebGL baseline is unchanged (`ClientOnly` + `Suspense` fallback, react-map-gl catches MapLibre's init error) so the map area degrades to blank without breaking the form or address card.
- Code review on 2026-12-28 (fixed point `c57275f`): Standards axis clean apart from a minor comment wording nit — clarified the popup-colour comment — and flagged that the WebGL-disabled manual-verification checkbox was ticked despite the implementation note saying the live pass was skipped; unticked that check pending a live check without headless Chrome. Spec axis found the keyboard/touch-rotation lock ran only in `onLoad`, leaving a rotation/pitch window before the style and tiles finished loading — moved it into a `FlatMapLock` child using `useMap()` so the lock applies as soon as the map instance mounts. Re-verified `npm run type-check`, `npm run lint`, `npm test` (56 files, 230 tests passing), and `npm run build` after the fix.
