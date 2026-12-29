# 02: Static, SSR-first Experience detail page

Part of the [typewriter spec](../spec.md).

**What to build:** The **Experience** detail route renders a fully static **Manuscript** — plain visible **Paragraph**s in the initial HTML with no animation machinery at all. `animated={false}` now also disables the **Typewriter**, so the canonical indexable page reads no typewriter atom, runs no stream or fiber, shows no blink, and never mutates its description text client-side. Its SSR markup contains the complete **Manuscript** exactly once, as plain paragraphs with no hidden sizer, no `opacity-0`, no grid stack, no cursor/blink class, and no `aria-hidden` typed span in the prose. The modal keeps its existing animation untouched at this stage. SSR surface tests pin the static detail markup, the single visible copy, and the absence of typewriter machinery; the home route markup contains no typewriter prose or machinery. No hidden-text tricks, user-agent sniffing, bot detection, or reduced-motion gating are introduced.

**Blocked by:** 01 — Sentence-aligned Paragraphs for every Manuscript

**Status:** implemented

- [x] `animated={false}` renders a static **Manuscript** of plain visible **Paragraph**s with no typewriter atom read, no stream or fiber, no blink, and no client-side text mutation.
- [x] The **Experience** detail route passes `animated={false}` and is completely static on first paint; view transitions still work with no double animation.
- [x] The modal (default `animated`) keeps its existing rise-in, skill-chip stagger, and current typewriter behavior at this stage.
- [x] The detail route's SSR markup contains the complete **Manuscript** text with exactly one occurrence of a distinctive sentence, and the prose contains no `opacity-0`, grid stack, cursor/blink class, or `aria-hidden` typed span.
- [x] The home route's SSR markup contains no typewriter prose or typewriter machinery (the modal is client state and never server-rendered).
- [x] The SSR surface test suite asserts the static detail markup, full copy presence, single-copy guarantee, and absence of hidden machinery.
- [x] No hidden duplicate, off-screen text, user-agent sniffing, bot detection, or `prefers-reduced-motion` handling is added.
- [x] Manual verification on a production build confirms the detail route is static on first paint, view-source and rendered DOM both show the full **Manuscript**, and view transitions show no double animation.
- [x] `npm run type-check`, `npm run lint`, `npm test`, and `npm run build` pass.

## Comments

- Implementation on 2026-12-29: added the static `Manuscript` UI in `src/features/typewriter/ui/manuscript.tsx` and split `ExperienceDetails` so `animated={false}` renders the plain paragraph list instead of `Typewriter`; the detail route already passed `animated={false}`, and the modal's rise-in, skill-chip stagger, and typewriter path are untouched. Expanded `src/routes/__tests__/-surfaces.test.ts` to prove the static surface reads zero atom nodes in a fresh registry, verify the detail route HTML carries the complete Manuscript once as plain paragraphs without hidden/animation machinery, and verify the home route markup carries no typewriter prose or machinery. Verified `npm run type-check`, `npm run lint`, `npm test` (56 files, 238 tests), and `npm run build`; production preview HTML for `/benefit-finance` returned 200 with seven plain prose paragraphs, one prose occurrence of the distinctive closing sentence, no blink/cursor/opacity-0/grid/aria-hidden machinery in prose, and `/` returned 200 with no prose paragraphs, blink, cursor glyph, or modal markup.
- Code review fixes on 2026-12-29: extracted the shared `PARAGRAPH_CLASS` presentation for `Manuscript` and `Typewriter`, consolidated the surface test prose-paragraph helpers and static-Manuscript assertions, removed the duplicated registry idle-TTL literal, and added route-level assertions that the detail route omits `animate-rise` while the modal keeps it. Verified `npm run type-check`, `npm run lint`, `npm test` (56 files, 238 tests), and `npm run build`.
