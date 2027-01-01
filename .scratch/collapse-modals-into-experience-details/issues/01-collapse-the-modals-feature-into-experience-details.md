# 01: Collapse the modals feature into Experience details

Part of the [collapse-modals-into-experience-details spec](../spec.md).

**What to build:** Delete the `modals` feature and give the Experience feature's details module ownership of the whole More Info flow. Add a details-scoped `Option<Experience>` module-scope selection atom in the Experience client-state layer, initialized to `Option.none()` with the same open/clear semantics and shared atom-registry wiring, not re-exported from the details UI surface. Add an exported `ExperienceDetailsTrigger` that owns the current More Info button markup, icon, styling, title, and complete localized accessible label naming role and company. Add an exported `ExperienceDetailsModal` overlay that subscribes to the selection atom, clears it on close, and privately folds in the dialog shell with its existing Base UI portaling, accessible title/close control, transition classes, and rise entrance. Keep the existing `ExperiencePageDetails` and `ExperienceModalDetails` names, shared presentation, and export location unchanged, with the page **Manuscript** static and the modal **Typewriter**, modal screenshots, animated skill chips, and `animate-rise` preserved. Update the slider header to render the trigger with the slide's **Experience** instead of importing the selection atom, and update the home-list view to mount the overlay from Experience details. Keep all visible behavior unchanged: overlay mounted only by the home list, opening selects the slide's Experience, closing clears it, screenshot view-transition names stay suppressed in the modal while overview/detail names stay per-kind and unique, home markup contains no modal prose or Typewriter machinery, and localized copy, routes, loaders, heads, data, animations, dependencies, `GLOSSARY.md`, ADRs, and historical specs stay unchanged. Keep existing route-surface SSR assertions unchanged (updating imports only if a moved part is referenced), keep Typewriter domain/state/replay tests unchanged, verify open/close, focus/accessibility, rise, view-transition suppression, and Typewriter replay manually in the browser, and add no new test harness. Typecheck, lint, and the full test suite stay green.

**Blocked by:** None (can start immediately)

**Status:** implemented

- [x] The `modals` feature is deleted and no feature-level dependency cycle remains between Experience and modals.
- [x] The selection atom is an `Option<Experience>` module-scope atom in the Experience client-state layer, scoped to details selection, with unchanged open/clear semantics and not re-exported from the details UI surface.
- [x] `ExperienceDetailsTrigger` is exported from Experience details and owns the current More Info button markup, icon, styling, title, and complete localized aria-label; the slider header renders it with the slide's Experience without touching the atom.
- [x] `ExperienceDetailsModal` is exported from Experience details, subscribes to the selection atom, clears it on close, and privately contains the dialog shell with its existing portaling, accessible title/close control, transition classes, and rise entrance.
- [x] The overlay stays mounted only by the home-list view, exactly where it is mounted today.
- [x] `ExperiencePageDetails` and `ExperienceModalDetails` keep their names, export location, shared presentation, static **Manuscript** vs modal **Typewriter**, modal screenshots, skill-chip stagger, and `animate-rise`.
- [x] No new provider, context, lifted React state, prop threading, dependency, route, loader, head, data read, runtime layer, or configuration is introduced.
- [x] Existing route-surface SSR assertions stay unchanged (imports updated only if needed), Typewriter tests stay unchanged, and no new test harness is added.
- [x] Visible behavior stays unchanged: overlay opens/closes, focus/accessibility, rise entrance, screenshot view-transition name suppression and uniqueness, home markup without modal prose or Typewriter machinery, and localized copy.
- [x] Browser-only open/close, focus/accessibility, rise, view-transition suppression, and Typewriter replay are verified manually.
- [x] `GLOSSARY.md`, ADRs, and historical specs are unchanged.
- [x] Typecheck, lint, and the full test suite are green.

## Comments

- Implemented on 2027-01-01: deleted the `modals` feature, moved the details selection atom to `src/features/experience/state/experience-details.ts`, exported `ExperienceDetailsTrigger` and `ExperienceDetailsModal` from Experience details with the dialog shell folded in privately, and pointed the slider header and home-list route at the new surface. Verified typecheck, lint, gt catalog, and the full test suite (62 files, 302 tests), plus headless-Chrome manual checks for open/close, Escape dismissal, focus, rise, view-transition suppression, home/detail markup, and Typewriter replay. Commit `7c4cf05e`.
