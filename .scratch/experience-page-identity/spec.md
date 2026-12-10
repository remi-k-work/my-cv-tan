# Give the Experience head a named identity

Status: implemented
Date: 2026-12-10
Scope: Give the Experience arm of the **Page head** the same named identity constructor the **Static page** arm already
has, so both arms derive the four **Page identity** facts through one family function and the Experience arm stops
building the wide projection it discards. Published output is unchanged.

## Problem Statement

`buildPageHead` assembles a head from a named `identity: Localized<PageIdentity>`. The two family arms reach it
differently:

- **Static** (`staticPageHead`) calls `staticPageIdentity(address, localizer)` — a named constructor returning exactly
  the four facts — and merges `translate`.
- **Experience** (`experiencePageHead`) calls `experiencePageProjection(experience, localizer)`, then hand-selects
  `canonical`, `title`, `description`, and `language` into an inline object literal, discarding the projection's
  `screenshot` (and its `path`/`twinUrl`, which come from `input.address` instead).

The asymmetry is real: one family answers "what are this page's four identity facts?" with a function, the other with
an inline field selection over a wider bundle. The Experience arm also runs `experiencePageProjection` and throws away
its `screenshot` on every render.

This candidate came from the 2026-12-10 architecture review, which framed the defect as *"a new `PageIdentity` field is
silently missed by the second arm."* **That premise is false and this spec records it.** The Experience identity is an
object literal contextually typed by `PageHeadAssembly.identity: Localized<PageIdentity>`, so TypeScript already rejects
a missing field. Adding a probe field to `PageIdentity` fails type-check at `page-head.ts:86` today. The change buys no
type safety; it buys locality and symmetry.

The narrow-page-identity pass (2026-12-09) deliberately renamed the *wide* `experiencePageIdentity` to
`experiencePageProjection`, on the reasoning *"the rename makes `PageIdentity` the only thing named 'identity'"*, and
said *"do not split the Experience projection."* That pass also left a revisit clause: *"Revisit if an Experience
consumer appears that needs only the four facts."* The **Page head** is that consumer — it needs the four facts and the
**Experience**, never the screenshot. A genuinely narrow `experiencePageIdentity` returning exactly `PageIdentity` is
not the wide value that pass removed, so reusing the name is honest.

## Solution

Add `experiencePageIdentity(address, experience, localizer): PageIdentity` to
`src/features/experience/domain/page-projection.ts`, composing the existing `experiencePageReference` (title,
language) and `experienceDescription` (description), and taking the canonical from the supplied address. Mirror the
Static signature so both families read the same way.

`experiencePageHead` calls it and reads `input.experience` directly for the graph content and social image, so
`page-head.ts` stops importing `experiencePageProjection`. The projection stays exported and whole for the Experience
**Twin** and the tests. `buildPageHead`, `PageHeadAssembly`, `pageHeadFor`, and the Static arm are untouched.

This is behavior-preserving. The four facts are byte-for-byte what the head published before: `title` from
`experiencePageReference`, `description` from `experienceDescription`, `language` from the localizer, `canonical` from
the same address. Published metadata, JSON-LD, URLs, links, statuses, social cards, **Twins**, sitemap, and **AI index**
are unchanged.

## Implementation Decisions

- Add to `src/features/experience/domain/page-projection.ts`:

  ```ts
  export const experiencePageIdentity = (
    address: PageAddress<string>,
    experience: Experience,
    localizer: Localizer
  ): PageIdentity => {
    const { title, language } = experiencePageReference(experience, localizer);

    return { canonical: address.canonical, title, description: experienceDescription(experience), language };
  };
  ```

  Place it after `experienceDescription`, since it composes both it and `experiencePageReference`. Import `PageIdentity`
  from `@/domain/models` and `PageAddress` from `@/domain/page-addresses` as types.

- Rewrite `experiencePageHead` in `src/features/document-head/domain/page-head.ts` to call `experiencePageIdentity` and
  use `input.experience` for `content` and `image`, so `experiencePageProjection` is no longer imported there. Change
  the import on line 6 to `experiencePageIdentity`.

- Keep `experiencePageProjection` and `ExperiencePageProjection` as-is; the **Twin** builder and the suites still use
  the whole bundle.

- Keep `buildPageHead`, `PageHeadAssembly`, `pageHeadFor`, and `staticPageHead` unchanged; each arm still merges
  `translate` into its identity.

- No ADR, no glossary change, and no edit to the narrow-page-identity spec (a dated record). This spec records the
  correction and the satisfied revisit clause.

## Testing Decisions

A behavior-preserving change is pinned by the existing suites; no new test file and no new case is added.

- `src/features/__tests__/cross-surface-identity.test.ts` pins the Experience head's `og:title`, `description`,
  canonical, language, social image and alt against `experiencePageProjection`, and their agreement with the graph and
  **Twin**.
- `src/routes/__tests__/-surfaces.test.ts` pins the route-level Experience title, `og:type`, and canonical.
- `page-projection.test.ts` still exercises `experiencePageProjection`, which is unchanged.

Verified with `npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run build`, `npm run gt:validate`,
`npm run gt:check`, and `git diff --check`.

## Out of Scope

- Adding a new test file or a new `page-head.test.ts` case.
- Folding the `translate` merge into `buildPageHead` or changing its signature.
- Splitting `ExperiencePageProjection`, renaming `experiencePageReference` or `experienceListing`, or changing
  `ExperiencePageReference`.
- Changing any published output, URL, link, status, header, canonical, **Twin**, sitemap, or **AI index**.
- An ADR, a glossary term, or editing the narrow-page-identity spec.

## Further Notes

- The report's "after" diagram shows `experiencePageIdentity(address, experience, localizer)` and a following
  `buildPageHead(identity, address, …)`. This implements the constructor; `buildPageHead` keeps its assembly signature
  because the diagram is schematic and the change needs no more.
- Candidate 4 of the 2026-12-10 architecture review, framed as the follow-on to candidate 1 (the folded route head
  builder). The type-safety premise in the report is corrected here.
- Candidate 5, "one page discriminator in the head", remains.
