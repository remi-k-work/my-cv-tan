# ADR-0012: Typewriter is SSR-first — full manuscript on every surface, animation only in the modal

Status: accepted
Date: 2026-12-29
Amended: 2026-12-31

## Context

Every **Experience** description is a single prose **Manuscript**. The site's
hard constraint is SEO/GEO: every **Surface** must publish the complete
**Manuscript** in its initial HTML, visible and in plain paragraphs. Many AI
crawlers do not execute JavaScript, and Google indexes both the HTML and the
JavaScript-rendered DOM. The owner also rules out hidden-text tricks (a
permanent `opacity-0` or off-screen duplicate in SSR HTML), user-agent sniffing,
bot detection, and cloaking, and ruled out `prefers-reduced-motion` gating in
ADR-0011.

The **Typewriter** is the signature effect that reveals the **Manuscript** one
**Paragraph** at a time with one cursor. Before this decision it ran on both the
detail route (the canonical indexable **Experience** page, where
`animated={false}` only disabled the rise and skill-chip stagger) and the
home-page **Experience** modal. The detail route could be rendered mid-animation
by a JavaScript-rendering crawler, and the site had no reason to mutate the text
of its most indexable surface.

The state design also had history. `Atom.family` keyed one stream atom per
typewriter chunk, while animation state lived in the shared module-scope
registry whose idle TTL is 400 ms. Reopen behavior was therefore timing-dependent
(continuation or settled text inside the TTL window, replay after the sweep), and
the shared registry plus a family-keyed atom created an SSR pollution hazard: a
second request within the window could read a mid-animation prefix and render it
into the HTML. The owner also made clear that Effect atoms are intended as
module-scope globals for stable references: the fix is to drop the family, not
to introduce per-instance `useMemo` atoms.

## Decision

- **Every Surface renders the full Manuscript statically in its initial HTML**,
  one visible copy per **Paragraph**, as plain paragraphs with no sizer, no
  hidden duplicate, no cursor, and no client-side text mutation.
- **`animated={false}` disables the Typewriter.** The **Experience** detail route
  keeps passing `animated={false}`, so it renders a static **Manuscript** with no
  atom read, no stream, no fiber, and no blink. The signature effect plays only
  inside the home-page **Experience** modal, which is client state and never
  server-rendered. The view-transitions spec is amended accordingly.
- **SSR and hydration render the plain Manuscript** from props; the animated view
  is a mounted-only child that never reads the typewriter atom on the server. No
  hydration mismatch is possible, and no SSR markup can contain animation
  machinery or a mid-animation prefix.
- **The inverted sizer is client-only and transient**: after mount the active
  paragraphs switch to a grid stack with the full-text sizer (`opacity-0`,
  staying in the accessibility tree) under an `aria-hidden` typed span with an
  inline cursor, reserving the final box so the layout never moves; on settle the
  structure reverts to the plain paragraph. The accepted modal sequence is: full
  **Manuscript** briefly, one coordinated blink, single cursor types
  top-to-bottom, then the plain paragraph returns.
- **One global derived typewriter atom, no `Atom.family`, no per-instance
  factory**: a single module-scope atom in the typewriter state module reads the
  selected **Experience** atom. With a selection it builds the full sequential
  script stream; with no selection it is an empty stream. `initialValue` is the
  `NOT_STARTED` sentinel. Closing the modal clears the selection, which
  invalidates the derived node, interrupts the stream fiber, and guarantees a
  fresh deterministic replay on every open — independent of the registry idle
  TTL. The cross-feature read of the selected-**Experience** atom is accepted.
- **Typing is budgeted**: character-level frames over one sequential stream,
  roughly 25 seconds total, an inter-**Paragraph** breath, and typo probability
  scaled to about 5–8 typos per **Manuscript**. **Paragraphs** are sentence
  aligned with orphan merging (longest 80 characters, minimum 28 with short-tail
  merge into the predecessor; an oversized single sentence stays intact).
- **No hidden text, no cloaking, no reduced-motion gating**: no user-agent
  sniffing, bot detection, or skip-to-end swapping; no `prefers-reduced-motion`
  handling (ADR-0011).

## Considered Options

- **Keep the Typewriter on the detail route** with the full text in SSR HTML and
  the client-side blink: rejected — with SEO/GEO as the priority, a static detail
  page is strictly safer; a JavaScript-rendering crawler can otherwise snapshot a
  partial prefix on the canonical URL.
- **Permanent `opacity-0` sizer or hidden duplicate in SSR HTML** (the round-1
  design): rejected — it ships a hidden duplicate in every SSR response, and
  Google's hidden-text policy lists setting opacity to 0 as an abuse example;
  the owner's hard constraint forbids hidden-text trickery.
- **User-agent sniffing / bot detection / skip-to-end for crawlers**: rejected —
  that is cloaking, and the site already uses the sanctioned opt-in surfaces
  (robots.txt, Content-Signal, llms.txt, markdown twins).
- **Per-instance atom (`useMemo` factory) or keeping `Atom.family`**: rejected —
  the family produced timing-dependent reopen behavior and the SSR pollution
  hazard; the per-instance factory is unnecessary because a global atom is the
  repo idiom for stable references and the derived global atom restarts cleanly
  on selection changes. Nothing server-rendered ever reads it.
- **Deliberate settle-on-reopen / `keepAlive`**: rejected — uniform deterministic
  replay is simpler, predictable, and matches the accepted modal performance.
- **Word-level typing or hybrid**: noted as a future seam; the owner chose
  character-level within a duration budget.

## Consequences

- Every HTML response carries the complete **Manuscript** once, visible and
  plain; JavaScript-rendering and non-rendering crawlers alike see the full text,
  with no hidden-text policy exposure and no cloaking. Machine documents are
  untouched.
- The **Experience** detail page no longer types; `.scratch/view-transitions/spec.md`
  user story 11 and verification step 6 are amended to expect a static manuscript.
- Opening the modal always shows the full **Manuscript**, blinks once, types
  from the start, and settles back to a plain paragraph; total duration is
  budgeted independently of manuscript length.
- **Manuscript**, **Paragraph**, and **Typewriter** are canonical glossary terms.
- Future changes must keep SSR output free of sizers and hidden duplicates and
  keep the **Typewriter** off server-rendered surfaces; any future animated
  server-rendered surface needs its own review.

## Amendment (2026-12-31)

The Typewriter's input and playback ownership are sharpened:

- **The Typewriter takes the Manuscript explicitly.** The caller passes the
  **Manuscript** text; the Typewriter module owns the **Paragraph** split for
  both the static **Manuscript** and the animated **Typewriter**, so preview,
  caret lead-in, wave stream, and settle derive from one split. A **Manuscript**
  prop change while mounted restarts playback from preview.
- **The cross-feature read is removed.** The **Typewriter** no longer reads the
  selected-**Experience** atom. It publishes its **Manuscript** into a
  Typewriter-owned input atom and clears it on unmount; closing the modal still
  guarantees a fresh deterministic replay.
- **Playback is owned by the module.** The full playback sequence - preview
  hold, caret lead-in, wave performance, settle - is a Typewriter domain stream
  with one combined playback state carrying explicit `preview`, `blinking`,
  `typing`, and `settled` phases plus **Paragraph** snapshots; the
  module-scope derived atom is a thin adapter over the explicit input atom. The
  UI renders playback state and keeps only the mounted-only SSR gate. No
  `Atom.family` or per-instance atom is introduced.
- ADR-0013's wave performance and the SSR-first, modal-only, no-hidden-text,
  no-reduced-motion, and deterministic-replay constraints remain unchanged.
