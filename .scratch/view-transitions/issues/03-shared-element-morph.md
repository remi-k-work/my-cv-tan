Status: deferred

# 03 — Shared-element screenshot morph (overview → detail)

Part of the [view-transitions spec](../spec.md). Phase 3.

Blocked by: 01, 02 — decide only after both are proven in a production build (owner decision, 2026-12-22).

## What

The same **Experience** screenshot morphs between its slide on the overview and its position on the detail page, communicating "same project, going deeper" beyond the directional slide.

## Design (from research, not yet built)

- Give the screenshot container a per-**Experience** `view-transition-name` (e.g. `shot-{slug}`) on both the slider slide and the detail page.
- **Trap**: the experience modal re-renders the same shared details component on the overview page. If a slide and an open modal both carry `shot-{slug}`, the app mounts a duplicate `view-transition-name` simultaneously — the browser resolves it poorly, and raw CSS fails silently (React's component would throw in dev). Thread a "suppress VT name" flag through the shared details/screenshots component (the `animated` flag from issue 01 is the natural precedent) so the modal never duplicates the name.
- Morph images only, never header text — raster scaling of size-changing text produces ghost artifacts.
- Verify carousel geometry morphs acceptably in a production build; ship only if it looks clean.

## Verify (production build)

- [ ] Slide → detail morphs the screenshot with the `nav-forward` transition.
- [ ] Open modal on overview: no duplicate-name misbehavior (check devtools for name collisions).
- [ ] No text ghosting on the detail header.
