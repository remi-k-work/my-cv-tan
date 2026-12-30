# 03: Zero-padded position counter and spring-scaled selected dot

Part of the [experience-slider-a11y-wow spec](../spec.md). P1 pass, part B.

**What to build:** The controls row gains a non-interactive position readout — zero-padded current index and total separated by a slash (e.g. `01 / 05`) with `tabular-nums` — placed next to the prev/next buttons in the existing prev-next grid area. The total is derived from the experience list length (not the embla snap count) so the server render paints the true total immediately, while the current position uses `selectedIndex + 1`; a single-entry panel reads `01 / 01` with disabled controls. No new translated words are introduced. The existing **Dot** keeps its icon swap, localised label, `aria-current`, and travelling `layoutId` accent frame, with the selected dot additionally scaling up to roughly 1.25 through the shared `SPRINGS.snappy` motion token.

**Blocked by:** 01 - Accessible carousel semantics for both Experience sliders

**Status:** implemented

- [x] A non-interactive counter renders next to prev/next in the prev-next grid area as zero-padded `NN / NN` (e.g. `01 / 05`) with `tabular-nums`.
- [x] The counter total comes from the experience list length and the current position from `selectedIndex + 1`, so SSR HTML immediately shows `01 / 0N` with no `/ 00` flash; single-item panels read `01 / 01`.
- [x] No new translatable words are added for the counter; it renders identically in English and Polish.
- [x] The selected dot scales up to roughly 1.25 via `SPRINGS.snappy` on top of its existing travelling `layoutId` accent frame and icon swap; unselected dots stay at scale 1; existing dot label/`aria-current` behaviour intact.
- [x] SSR assertions are added to the existing route-surface render test for the zero-padded counter on first paint; existing `Dot` render assertions still pass.
- [x] Manual verification: counter updates on swipe/dot/prev-next, stays aligned as slide index changes, selected dot spring feels continuous with the existing frame motion, no visual jump on hydration.
- [x] `npm run type-check`, `npm run lint`, and `npm test` pass.

## Comments

- Implementation on 2026-12-30: added a `tabular-nums` `NN / NN` counter beside prev/next in the `[grid-area:prevnext]` row, formatting with Effect `String.padStart` and passing the experience list length as `total` so SSR paints `01 / 0N` immediately (single-entry panels read `01 / 01`); wrapped the dot icon in a `motion.span` that scales the selected dot to `1.25` with `SPRINGS.snappy` and uses `initial={false}` so SSR starts at the same scale as hydration. Extended the route-surface test for both locales with counter placement/format assertions and a single-item `01 / 01` case, and added selected/unselected dot SSR scale assertions. Manual verification in headless Chrome against the production preview: SSR HTML (English and Polish) shows `01 / 08` on first paint with no `/ 00`; prev, next, dot activation, and a pointer drag swipe all update the counter, live region, `aria-current`, and dot scale (`scale(1.25)` selected, `none` unselected) with no console errors or hydration warnings; spring transition uses the shared `SPRINGS.snappy` token. Verified `npm run type-check`, `npm run lint`, `npm test` (56 files, 263 tests), and `npm run build`.
