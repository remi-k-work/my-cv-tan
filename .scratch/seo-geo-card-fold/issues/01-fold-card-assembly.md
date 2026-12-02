# 01: Fold the card assembly into the page-head builder

**What to build:** The page-head builder owns its card assembly. The standalone card module
disappears: its two card functions and the article-attribution helper move into the builder and
become private, the Open Graph locale map and the global social image alt move out of the feature
constants module, and the card image and input types move out of the feature models module. The
public heads — home, education, contact, and experience — keep the same signatures and emit
byte-identical tags in the same order. The old card unit test leaves the route-head test file; its
unique assertions move to the page-head layout test and read through the public heads.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The standalone card module is deleted; the two card functions and the article-attribution
      helper live privately in the page-head builder.
- [x] The Open Graph locale map and the global social image alt leave the feature constants module;
      the card image and input types leave the feature models module; no unused imports remain.
- [x] No new exports; home, education, contact, and experience heads keep their signatures and emit
      byte-identical tags in the same order.
- [x] The unique card assertions — alternate locales in both directions, `og:site_name`,
      `twitter:card`, and `article:publisher` — move to the page-head layout test through the public
      heads; the old social test and its now-unused imports are removed; already-covered assertions
      are not duplicated.
- [x] Type-check, full suite (37 files / 275 tests), and lint are green.

## Comments

Applied. The standalone card module is deleted: `socialMeta`, `globalSocialImage`, and the
article-attribution helper now live privately in the page-head builder. The Open Graph locale map
and the global social image alt moved out of the feature constants module, and the card image and
input types moved out of the feature models module; `models.ts` keeps only the head tag, head, and
route-head contracts. No new exports, and the public heads are unchanged — same signatures, same
tags, same order.

The old card unit test left the route-head test file. Its unique assertions — alternate locales in
both directions, `og:site_name`, `twitter:card`, and `article:publisher` — moved to the page-head
layout test and read through `homeHead`/`experienceHead`. Already-covered assertions were not
duplicated, and the route-head test's now-unused imports were pruned.

Gate: type-check clean, full suite 37 files / 275 tests (the moved test replaces the old one
one-for-one), lint clean. Existing head, document-head, and route expectations are unchanged.

Code review accepted one coverage fix: the old card test was the only live assertion of the Polish
global-banner alt, so the page-head layout test now reads it back through a screenshot-less Polish
experience head, beside the English banner and Polish screenshot alts. The new card test was renamed
to describe the emitted head facts rather than the deleted module, and its repeated alternate-locale
read became a local `alternatesOf` helper. Declined: rewriting the historical "social builder"
phrase in ADR-0003 (ADRs record the architecture of their time) and cutting the
`globalSocialImage` wrapper (it names the glossary's card concept and has two callers).
