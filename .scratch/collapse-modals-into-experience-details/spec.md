# Collapse the shallow modals feature into Experience details

Status: ready-for-agent
Date: 2027-01-01

## Problem Statement

The **Experience** details overlay is split across a small `modals` feature and the Experience feature. The `modals` feature holds a selection atom written by the Experience slider's More Info trigger, an overlay component that subscribes to that atom and renders Experience's own modal details view, and a dialog shell with one caller. The Experience slider therefore imports the `modals` selection state, while the `modals` overlay imports Experience's details view and domain model — a feature-level dependency cycle through single-caller modules.

From the visitor's perspective, the More Info overlay works correctly today: it opens from a slide, shows the **Experience** modal details with its **Typewriter**, and clears on close. From the maintainer's perspective, one More Info click crosses a feature boundary twice and passes through modules that exist only for this one overlay; understanding the overlay requires looking in a feature that owns nothing else, and the cycle makes ownership of Experience detail presentation ambiguous.

## Solution

Delete the `modals` feature and give the entire More Info flow one owner: an **Experience details** module inside the Experience feature. That module owns the More Info trigger, the selection, the overlay shell, and both detail views.

Selection stays an `Option<Experience>` module-scope atom in the Experience feature's client-state layer, scoped to details selection and not exposed as a public details-UI export. The module exports a ready More Info trigger component that writes the selection; the slider header renders it with the **Experience** instead of touching the atom. The module exports the overlay component that subscribes to the selection, clears it on close, and contains the dialog shell folded privately into it. The existing **Experience** page and modal detail views keep their names and shared presentation.

All visible behavior stays unchanged: the overlay mounts only from the home list, opening shows the selected **Experience** modal details with the existing dialog accessibility, rise entrance, skill-chip stagger, screenshot view-transition suppression, and **Typewriter** preview/wave/replay; the **Experience** page stays SSR-first with its static **Manuscript**; the home markup contains no modal prose or typewriter machinery. No ADR, glossary, route, loader, head, data, or animation changes are needed.

## User Stories

1. As a future maintainer, I want one Experience details module to own the More Info trigger, selection, overlay shell, and detail views, so that understanding the overlay needs one place rather than a cross-feature trace.
2. As a future maintainer, I want the shallow `modals` feature deleted, so that no feature folder exists whose only purpose is one Experience overlay.
3. As a future maintainer, I want no feature-level dependency cycle between Experience and modals, so that feature ownership stays acyclic and clear.
4. As a future maintainer, I want the selection state to live in the Experience feature's client-state layer, so that it follows the project's feature-folder layout and the existing Typewriter state precedent.
5. As a future maintainer, I want the selection atom scoped to Experience details, so that its meaning is clear and it cannot be mistaken for general modal state.
6. As a future maintainer, I want the selection atom not re-exported from the details UI surface, so that only the trigger and overlay touch selection.
7. As a future maintainer, I want the selection to remain a module-scope `Option<Experience>` atom with the same open/clear semantics, so that selection behavior and SSR safety do not change.
8. As a future maintainer, I want no new provider, context, lifted React state, or prop threading introduced, so that opening the overlay does not re-render the sliders underneath and no extra wiring appears in routes.
9. As a future maintainer, I want the More Info trigger to be a ready component exported by Experience details, so that the slider header does not construct the atom write or own the trigger's markup.
10. As a visitor, I want the More Info button to keep its current icon, look, hover/press feedback, title, and complete localized accessible label, so that the control stays unchanged.
11. As a screen-reader visitor, I want the More Info label to keep naming the role and company in the active language, so that the control stays understandable and complete.
12. As a visitor, I want clicking More Info on any slide to open the details overlay for that slide's **Experience**, so that slide selection behavior stays unchanged.
13. As a visitor, I want closing the dialog through its close control or dialog dismissal to clear the selection, so that reopening starts from no selection and replays the overlay fresh.
14. As a visitor, I want the overlay to stay mounted only by the home list view, so that detail routes and other pages never mount a hidden dialog.
15. As a visitor, I want the overlay to keep the Base UI dialog portal, backdrop, viewport, and popup presentation, so that focus management, dismissal, and the visual frame stay identical.
16. As a screen-reader visitor, I want the dialog to keep its accessible title and close control, so that the overlay remains announced and operable as before.
17. As a visitor, I want the dialog shell to stay folded privately into the overlay, so that no single-caller exported shell seam remains.
18. As a visitor, I want the modal entrance rise and the overlay's existing transition classes to stay unchanged, so that opening the overlay feels the same.
19. As a visitor, I want the modal details view to keep its shared layout, screenshots, skill-chip stagger, and **Typewriter** **Manuscript**, so that its content and motion stay unchanged.
20. As a visitor, I want the **Experience** page details view to keep its shared layout, full uncropped screenshot, static **Manuscript**, and static skill chips, so that the indexable page stays unchanged.
21. As a future maintainer, I want the existing **Experience** page and modal detail export names and export location kept, so that the surface test and route imports need no shape change.
22. As a visitor, I want the modal to keep suppressing the screenshot view-transition name while overview and detail pages keep their per-kind names, so that no duplicate shared-element name mounts.
23. As a visitor, I want the **Typewriter** to keep its explicit **Manuscript** input, preview → lead-in → wave → settle choreography, and deterministic replay on reopen, so that the overlay animation stays unchanged.
24. As a visitor, I want the **Typewriter** to keep animating only inside the client-only overlay, so that the SSR-first, modal-only contract stays intact.
25. As a crawler or visitor, I want the **Experience** detail page and all route metadata, loaders, and **Page heads** to stay unchanged, so that this refactor is invisible on every **Surface**.
26. As a visitor, I want the home route markup to keep containing no modal **Manuscript** prose or typewriter machinery, so that the SSR-first guarantee stays enforced.
27. As a visitor, I want the overlay's content to stay in the active language, with no new or changed translated strings, so that localization coverage does not change.
28. As a developer, I want no new dependency, route, loader, head, data read, runtime layer, or animation behavior, so that the change has no product-side cost.
29. As a developer, I want the existing route-surface SSR assertions kept unchanged, so that the modal rendering contract stays pinned at the highest existing seam.
30. As a developer, I want open/close, focus/accessibility, rise, and **Typewriter** replay verified manually in the browser, so that browser-only behavior stays protected without inventing a DOM harness.
31. As a developer, I want the existing **Typewriter** domain, replay, and state tests kept unchanged, so that the animation seams remain guarded.
32. As a future maintainer, I want `GLOSSARY.md`, ADRs, and historical specs left unchanged, so that no decision record or vocabulary is rewritten for a localized ownership refactor.
33. As a future maintainer, I want edited and new code to follow ADR-0008 Effect module conventions and ADR-0009 placement, so that coding standards stay respected.
34. As a developer, I want typecheck, lint, and the full test suite green after the slice, so that the refactor is verified before commit.

## Implementation Decisions

### Ownership and feature structure

- The `modals` feature is deleted; the Experience feature owns the More Info intent, selection, overlay shell, and detail views.
- Selection state lives in the Experience feature's client-state layer, in a module scoped to details selection. It remains a module-scope `Option<Experience>` atom initialized to `Option.none()` with the same open/clear semantics and the shared atom registry wiring. It is not re-exported from the Experience details UI surface and is imported only by the trigger and overlay inside the Experience feature.
- No context provider, prop threading, lifted React state, or route-level wiring is added.

### Experience details public surface

- **More Info trigger**: a ready component exported by the Experience details module. It owns the current button markup, icon, styling, hover/press feedback, title, and complete localized accessible label naming role and company. The slider header renders it with the slide's **Experience** and no longer imports the selection atom.
- **Overlay**: an exported Experience details modal component mounted by the home-list view exactly where the overlay is mounted today. It subscribes to the selection atom, clears it on close, and renders the modal detail view for the selected **Experience** or nothing when unselected. It retains the current dialog title, portal/backdrop/viewport/popup markup, accessible title and close control, transition classes, and rise entrance.
- **Private dialog shell**: the former single-caller dialog shell folds into the overlay as a private component; no exported standalone shell remains.
- **Detail views**: the existing **Experience** page details and modal details components keep their current names, shared presentation, and export location. The page view keeps the static **Manuscript**; the modal view keeps the **Typewriter**, modal screenshots, animated skill chips, and `animate-rise`.
- The home-list view imports the overlay from Experience details; the route needs no other structural change.

### Preserved behavior and constraints

- Opening More Info selects that **Experience** and opens the overlay; closing clears the selection. Only the home list mounts the overlay.
- The overlay suppresses screenshot view-transition names; overview/detail per-kind names, view-transition behavior, and the **Page region** transition are unchanged.
- The **Typewriter** keeps its explicit **Manuscript** input and replay seam; its preview, lead-in, wave, settle, and deterministic reopen behavior are unchanged. The SSR-first, modal-only, no-hidden-text contract stays intact, including home markup containing no modal prose or typewriter machinery.
- Localized copy stays as authored with no new or changed translated strings; no data, loader, head, route, or Machine-document behavior changes.
- No new dependency, runtime layer, feature folder, provider, or configuration. Edited and new code follows ADR-0008 and ADR-0009.

### Records

- `GLOSSARY.md`, all ADRs, and historical specs stay unchanged; no new ADR or glossary term is created. No decision record conflicts with this ownership move.

## Testing Decisions

- **What makes a good test:** assert rendered surface contracts at the existing route-surface SSR seam and keep animation/interaction behavior verified where it is already exercised, without pinning component internals or adding a browser/DOM harness.
- **Route-surface SSR seam (only automated seam for this change):** keep every existing **Experience** surface assertion unchanged — page details render the static **Manuscript** without `animate-rise`, modal details render the same **Manuscript** paragraphs with `animate-rise`, the modal suppresses view-transition screenshot names while overview/detail names stay per-kind and unique, the home route markup contains no modal prose or typewriter machinery, and complete localized More Info labels stay asserted. Update only imports if a moved part is referenced.
- **Typewriter seams:** keep existing Typewriter domain, stream, state, and replay tests unchanged; the selection atom is private UI input and Typewriter keeps its own explicit manuscript input and replay seam. Prior art: the existing Typewriter state/domain tests.
- **Manual browser verification:** open the overlay from a slide's More Info trigger, close via the close control and dialog dismissal, check focus and accessible title behavior, the rise entrance, screenshot view-transition suppression, and **Typewriter** preview → wave → replay on reopen. Browser-only interaction and animation stay manual, matching the existing motion/modal precedent.
- **No new harness:** no DOM, component, browser, or middleware test infrastructure is added.
- **Verification:** typecheck, lint, and the full test suite must be green.

## Out of Scope

- Generalizing the dialog shell for future modals, or keeping a shared modal feature.
- Changing dialog motion, styling, accessibility structure, copy, or translated strings.
- Changing **Typewriter** behavior, replay semantics, SSR-first contract, or its input/replay interfaces.
- Changing view-transition behavior, participant names, CSS, or the view-transition contract candidate.
- Moving selection into React state, context, or props; adding providers or route-level wiring.
- Changing the **Experience** page layout, data, loaders, **Page heads**, **Machine documents**, or rendering output.
- Renaming the exported detail views or relocating their export seam.
- Amending ADRs, updating `GLOSSARY.md`, or rewriting historical specs.
- Adding dependencies, test harnesses, or unrelated UI cleanup.

## Further Notes

- This spec comes from the architecture review candidate “Collapse the shallow modals feature into Experience details”, refined through grilling rounds that settled the deletion direction, private atom with trigger component, folded private shell, home-list mounting, preserved detail export names, test/manual verification split, atom placement, and public names.
- The review's cycle is feature-level: the slider header imported modals selection state while the modals overlay imported Experience's details view and model. There were no other modals consumers after the Typewriter manuscript-input work removed its cross-feature read of the selection atom.
- The accepted trade-off is keeping the global module-scope atom instead of lifting selection into React state: it keeps open/close from re-rendering the sliders underneath and matches existing Effect atom usage, while the private module boundary stops the atom from becoming a public cross-feature seam.
