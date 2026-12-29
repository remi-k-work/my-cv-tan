# 01: Shared Paragraph rhythm across the Manuscript

Part of the [typewriter polish spec](../spec.md).

**What to build:** Both the static **Manuscript** and the animated **Typewriter** share one vertical-rhythm wrapper around their **Paragraph**s: 12 px gaps on mobile and 16 px from `sm` up, using the existing mobile-left / `sm`-centered presentation, 35ch mobile and prose desktop measures, plain `text-wrap`, and no minimum-height guess. The static detail page, modal pre-mount render, and settled view render the same wrapper and spacing so the paragraph structure is visibly readable and preview, typing, and settle remain layout-identical. The existing SSR surface assertions are extended to cover the shared wrapper while preserving the complete-copy-once, zero-atom-node, and no-hidden-machinery guarantees.

**Blocked by:** None (can start immediately)

**Status:** implemented

- [x] Static **Manuscript** and animated **Typewriter** use one shared rhythm wrapper with 12 px mobile / 16 px `sm`+ vertical gaps.
- [x] **Paragraph** alignment, measures, `text-wrap`, and absence of a minimum-height guess remain unchanged.
- [x] The detail route, default animated pre-mount render, and settled **Manuscript** use the same wrapper and presentation.
- [x] Existing SSR surface tests are extended for the shared rhythm wrapper and continue to prove the complete **Manuscript** appears once with no grid, `opacity-0` sizer, cursor, blink class, `aria-hidden` typed span, or typewriter atom read in SSR.
- [x] The existing test suite, type-check, lint, translation checks, and build pass.

## Comments

- Implementation on 2026-12-29: added a shared `ManuscriptRhythm` wrapper rendered by both `Manuscript` and the animated `Typewriter`, and extended the SSR surface helper to require the shared wrapper containing the complete plain paragraphs once. Verified `npm run type-check`, `npm run lint`, `npm run gt:validate`, `npm run gt:check`, `npm test -- run` (56 files, 247 tests), and `npm run build`.
- Code review fixes on 2026-12-29: replaced the flex-column gap wrapper with block-flow `space-y-3 sm:space-y-4` so short mobile paragraphs keep their full 35ch measure instead of shrinking to fit-content, inlined the single-use wrapper class out of `constants.ts`, and anchored the wrapper test to the markup's own extracted paragraphs. Re-verified the full gates.
