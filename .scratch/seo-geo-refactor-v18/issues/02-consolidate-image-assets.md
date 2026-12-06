# 02 — Consolidate image assets

Type: task
Status: resolved

## Task

Use one shared relative avatar path for the contact card and absolute metadata URL, then delete `src/assets/avatar.jpg`. Configure Leaflet's default marker icon, retina icon, and shadow through explicit imports from the Leaflet package. Delete `public/layers.png`, `public/layers-2x.png`, `public/marker-icon.png`, `public/marker-icon-2x.png`, and `public/marker-shadow.png`. Preserve the rendered artwork and reserved-slug coverage.

## Result

The contact card and metadata now share `AVATAR_PATH` and the `AVATAR` dimensions; the absolute structured-data URL is unchanged and the duplicate bundled portrait is deleted. Leaflet's default marker artwork is explicitly imported from the package and configured with `Icon.Default.mergeOptions`, eliminating production reliance on root URL detection. All five redundant public Leaflet PNG copies are deleted. Reserved-slug tests retain explicit dotted-asset cases and dynamic public-root coverage.

Type-check, focused domain tests (1 file / 6 tests), production build, and `git diff --check` passed during the focused implementation.
