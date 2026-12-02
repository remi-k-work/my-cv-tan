# Spec: Fold the card assembly into the page-head builder

**Status:** resolved (ticket 01 implemented and reviewed)
**Source:** improve-codebase-architecture review (candidate 4), grilling rounds 1–2, all settled.

## Problem Statement

The page head's social-card assembly lives in its own shallow module with exactly one production
consumer, the page-head builder. Reading one head means opening two files, and the standalone module
exists to be named rather than reused. The friction spreads further: the Open Graph locale map and
the global social image alt are hoisted into the feature's shared constants module even though only
the card code reads them, and the card input types sit in the shared models module even though they
describe only the builder's internal input. The developer or agent answering "what card tags does
this page publish?" has to reconstruct the answer from three files, and the card functions are
exported only so a test can import them.

## Solution

Fold the card assembly into the page-head builder it feeds. The card functions, their
article-attribution helper, the Open Graph locale map, the global social image alt, and the card
input types move into the builder; the standalone module is deleted. The card functions become
private: the builder's public surface is the public heads themselves, not their internals. The
public heads — home, education, contact, experience — keep the same signatures and the same output.
The card test moves to the page-head layout test and reads through those public heads, keeping the
unique assertions and dropping the ones already covered there. No wire output changes.

## User Stories

1. As the developer maintaining page heads, I want the card assembly in the builder that emits it,
   so that reading one head means opening one file.
2. As the developer, I want the card functions private to the builder, so that the module's public
   surface is the heads themselves rather than their internals.
3. As the developer, I want the single-use Open Graph locale map and global image alt to live with
   the card code, so that the feature constants module holds only constants genuinely shared across
   the feature.
4. As the developer, I want the card input types to live with the card assembly, so that the feature
   models module holds only contracts that cross a module or feature boundary.
5. As the developer, I want the article-attribution rule to keep its name as a private helper, so
   that the website-versus-article distinction stays legible inside the builder.
6. As the developer, I want every public head to produce byte-identical output after the fold, so
   that the existing suite proves the change with no new behavioural assertions.
7. As the developer, I want the card test to read through the public heads, so that it asserts the
   builder's output rather than a module-internal helper.
8. As the developer, I want the unique card facts preserved in the page-head layout test, so that
   deleting the standalone module cannot silently drop alternate locales, site name, Twitter card,
   or article publisher.
9. As the developer, I want the route-head test to stay focused on route outcomes, so that it does
   not carry page-head card coverage.
10. As a future agent, I want one file that builds one head, so that answering "what card tags does
    this page publish?" is a single read.
11. As a reviewer, I want the fold to apply the repo's existing fold and constants rules rather than
    invent a new pattern, so that the change reads as a deletion, not a redesign.
12. As the developer, I want no caller changes, so that routes and services keep consuming the same
    public heads.

## Implementation Decisions

- **The standalone card module folds into the page-head builder and is deleted.** It is not
  re-exported from the builder as a compatibility layer; the fold is a deletion, not a relocation.
- **The card functions become private.** `socialMeta` and `globalSocialImage` are internal to the
  builder. No new exports are added to the page-head module.
- **The article-attribution helper stays a private named helper.** It isolates the rule that author,
  publisher, and section tags belong only to an article card, keeping the website card's tag list
  readable.
- **The single-use constants travel with the card code.** The Open Graph locale map and the global
  social image alt move out of the feature constants module and into the builder. The constants
  module keeps only constants genuinely shared within the feature.
- **The card types travel with the card code.** The card image type and the card input type move out
  of the feature models module and into the builder, because they no longer cross a module or
  feature boundary. The models module keeps the head tag, head, and route-head contracts.
- **Names stay.** `socialMeta`, `globalSocialImage`, the card image type, and the card input type
  keep their names: the glossary's **Image facts** entry already says "social cards", so the
  social vocabulary is the repo's word, and renaming would churn types and tests for no behavioural
  gain.
- **The public heads are unchanged.** Home, education, contact, and experience keep the same
  signatures and the same output; no route, service, or caller changes.
- **Tag order is unchanged.** The head emits title, description, robots, then the card tags in the
  order the card assembly already produces them.
- **No new module and no new seam.** The change removes a module and leaves the existing public
  heads as the seam.
- **No new ADR and no glossary change.** The fold applies the repo's recorded rules: a module that
  only feeds one builder folds into it, and a constants module earns its place only for constants
  genuinely shared within the feature. The spec records the application; the ADR records the rule.

## Testing Decisions

- **Good tests assert external behaviour through the highest existing seam.** The highest seam here
  is the public page heads and the existing route/document tests, not the builder's internals.
- **The existing suite is the proof of behaviour preservation.** The page-head layout tests, the
  document-head tests, the cross-surface identity test, and every route test must pass with no
  changed expectations. Any difference in the emitted heads is a bug in the fold.
- **The old card unit test leaves the route-head test file.** Its unique assertions move to the
  page-head layout test as one focused test through the home and experience heads: alternate
  locales in both directions, `og:site_name`, `twitter:card`, and `article:publisher`.
- **Already-covered assertions are not duplicated.** `og:type`, `article:author`,
  `article:section`, image alt text, and the localized `og:locale` are already asserted through the
  public heads in the page-head layout test; the moved test does not repeat them.
- **No new test file and no new seam.** The moved test uses the same public heads, fixtures, and
  tag readers as the page-head layout tests.
- **Test count is preserved.** One focused test replaces the old card test, so the suite stays at the
  current file and test counts.
- **Prior art:** the page-head layout tests (public heads read back through the tag readers), the
  document-head tests (the merged document), and the cross-surface identity test (projections
  agreeing on one page identity).
- **Verification gate:** type-check, full test suite, and lint — all green before the change is
  done.

## Out of Scope

- Any change to the card tags themselves: values, order, or the article-attribution rule.
- The head and JSON-LD policies, the route-head resolver, and the document-head service.
- The JSON-LD graph assembly and its nodes.
- Renaming the social vocabulary or introducing a "card" synonym.
- A new ADR or a new glossary term.
- The other architecture candidates: the experience entry seam and the machine-document registry.

## Further Notes

- The governing rules are already recorded: a module that only feeds one builder folds into it; a
  constants module holds only constants shared within the feature; models hold contracts that cross
  a boundary. This fold applies all three to one module and its two dependencies.
- The fold is deliberately small: one module disappears, the builder grows by roughly that module's
  size, and the public interface does not change. The risk is entirely in the test move, which is
  why the unique assertions are named explicitly.
- Grilling settled: constants travel, functions become private, types travel, names stay, the
  article helper stays named, and the card test moves to the page-head layout test with only its
  unique assertions.
