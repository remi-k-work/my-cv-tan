# 05 — Tests and docs

Type: task
Status: resolved
Phase: 5

## Task

Consolidate the suite, restate the glossary, and record ADR-0004.

## Merge

1. **`escape.test.ts` + `format.test.ts` → `format.test.ts`.** (The survivor is named for its dominant subject: both files assert the format module.) Both files assert
   `escapeMd`, `escapeMdInline`, `mdLink` destinations and frontmatter YAML safety;
   `format.test.ts:176–232` duplicates `escape.test.ts:101/117/123/165/188` almost
   line for line. Keep the round-trip and "never deletes an authored character"
   properties, which only `escape.test.ts` has, and the `mdLink` and `frontmatter`
   destination tests, which only `format.test.ts` has.
2. **`twins.test.ts` + `detail-twin.test.ts` → `twins.test.ts`.** (All three files test the one `twins` module, so the survivor carries its name.) They overlap
   on frontmatter, H1, sections, link encoding and the "indent cannot revive a marker"
   regression guard. `twins.test.ts:129` (sibling and AI-index links) is already owned
   by `twin-nav.test.ts:40`, and `twins.test.ts:116` (the contact twin's social
   profiles) is the one static-twin assertion worth keeping.

## Table-drive

3. **`route-head.test.ts`** — eleven `it`s over six match-chain states
   (missing/null/error/pending/notFound/success) that differ only in the state fed in.
   Replace with one table of states and the expected head shape, keeping
   `routeHead and headRobots publish the same directive for every match-chain state`
   and `headLanguage resolves the root loader locale and falls back safely`.

## Trim

4. **`page-head.test.ts`** — delete the social-card `it`s owned by `social.test.ts`
   (lines 152–239: absolute HTTPS `og:image`, alt text, `og:locale:alternate`) and the
   per-page JSON-LD `it`s owned by `page-graphs.test.ts` (lines 286–489:
   `SoftwareSourceCode`, `EmployeeRole`, `ProfilePage` collections, school subgraph,
   `ContactPoint`). Keep the layout assertions about the head's *own* assembly: the
   single title/description/robots publication, the canonical and Markdown
   representation links, exactly one merged JSON-LD block, and `og:url` equalling the
   canonical.

## Keep

5. **`lib/__tests__/http.test.ts`** and **`document-head.test.ts`** — both were
   deletion candidates during design and were withdrawn (spec §3, §6). Do not delete
   them.
6. **`machine-readable-identity.test.ts`**, **`localization-enforcement.test.ts`**,
   **`translation-coverage.test.ts`**, **`serialize.test.ts`**,
   **`site-nodes.test.ts`**, **`social.test.ts`**, **`error-head.test.ts`** and the
   three discovery wire tests — untouched.

## Docs

7. **`GLOSSARY.md`** — the terms added in issue 02 (Experience, Employment,
   Portfolio project) plus the restated entries. No file paths, no type names.
8. **ADR-0004** — "Effect where a value is composed, plain TypeScript where it is
   read", explicitly superseding `seo-geo-optimization` Q8; and the per-feature file
   convention as the repo default.
9. **Spec verification section** — record the final counts and the manual wire
   spot-check: EN and PL home, one detail page, one 404, `sitemap.xml`, `llms.txt`,
   `index.md`, one experience `.md`, `robots.txt`, plus the `Link`,
   `Content-Language`, `Vary` and `Cache-Control` headers on each.

## Acceptance

- `npm test`, `npm run type-check`, `npm run lint`, `npm run gt:check` green.
- The dictionaries are byte-unchanged; no `msg()` source string was touched.
- Every deleted assertion has a surviving owner, verified by reading before deleting.

## Comments