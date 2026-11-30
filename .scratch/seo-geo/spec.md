# SEO/GEO hardening

Status: approved for implementation (Q8–Q14 answered)
Scope: the four SEO/GEO surfaces named in `src/features/README.md`, the `src/domain`
catalogue they share, and the route wiring that exposes them.

## 1. What the site publishes

One page identity is projected onto six surfaces:

| Surface | Production module | Audience |
| --- | --- | --- |
| HTML `<head>` + `<html lang>` | `src/features/document-head` | browsers, search crawlers |
| JSON-LD graph | `src/features/jsonld` | search and generative engines |
| Markdown twin (`*.md`) | `src/features/markdown` | LLM fetchers, humans reading source |
| `sitemap.xml` | `src/features/discovery` | crawl discovery |
| `llms.txt` | `src/features/discovery` | AI discovery index |
| HTTP envelopes + `Link:` headers | `src/lib/http-response.ts` | every machine client |

`src/domain/pages.ts` is the static-page catalogue; `src/domain/discovery.ts` holds
the AI-index and download catalogues; `src/domain/links.ts` projects them into
RFC 8288 links. No surface may rebuild a URL, title, description or language that
another surface already owns.

## 2. The contract this pass preserves

### One page identity

The HTML head, JSON-LD graph, Markdown twin, sitemap entry and AI-index entry agree
on canonical URL, title, description, language and image for every page kind.
`src/features/__tests__/machine-readable-identity.test.ts` is the cross-surface
proof; feature-local tests prove each projection in isolation.

### Localization

- HTML is negotiated (`Content-Language`, `Vary: Cookie, Accept-Language`) and
  publishes the reader's language in the head, visible copy and JSON-LD.
- Markdown twins, `llms.txt`, `sitemap.xml` and `robots.txt` are English source
  documents: `Content-Language: en`, no `Vary`, no Polish copy, no alternate
  language claim.
- A page has one URL. Language is negotiated, not addressed. Therefore `hreflang`
  is absent **by design**: there is no distinct localized URL for it to name.
  Adding `/pl/` URLs would be a separate architecture project.

### Discovery

`robots.txt` points at `llms.txt` and `sitemap.xml`; the sitemap lists every
indexable page and download; `llms.txt` lists every page, experience and download
plus the AI guidance; the AI-index response omits a self-referential `Link` header.

## 3. Findings

Findings are ordered by leverage. Every claim below was checked against the local
dev server and the source tree on 2026-11-30; the deployed site was not used.

### F1 — The English-only guarantee is lexical, not structural (issue 02)

`localization-enforcement.test.ts` proves that the `markdown` and `discovery`
source trees never *call* `translateFor`/`msg`. But their builders call
`staticPageCopy(path, "en")`, `experienceIdentity(..., "en")` and
`experienceImageAlt(..., "en")`, and those functions call `translateFor`
internally. The output is English today; the guarantee is a consequence of the
argument passed, not of the projection used. A future caller passing `"pl"` would
still compile and still pass the lexical scan.

Disposition: add English-source projections built on `translateSource`, switch the
two machine features to them, and prove the result behaviourally with Polish primed.

### F2 — Two description policies for one identity (issue 03)

Meta, JSON-LD and twin frontmatter use `META_DESCRIPTION_LENGTH` (160).
`src/features/markdown/domain/catalogue.ts` re-truncates the same prose to
`LIST_EXCERPT_LENGTH` (140) for AI-index and twin-list lines. The same experience
is described at two lengths depending on the surface.

Disposition: one exported `experienceDescription` (160) shared by every surface;
delete the 140 constant. Index lines grow by at most 20 characters.

### F3 — No full-catalogue cross-surface test (issue 04)

Static pages and downloads are compared across surfaces. Experiences are compared
with one sample. `sitemap.test.ts` walks the real EN+PL slug set, but nothing proves
that every real experience also reaches `llms.txt` and the home twin. A filter or
builder change could drop one experience from one surface without a failure.

Disposition: add one real-data test comparing the experience URL sets of the
sitemap, the AI index and the home twin, with exactly-one-occurrence checks.

### F4 — Machine response headers: coverage is present, one gap remains (issue 05)

Verified, contrary to the initial audit note:

- `responses.test.ts` and `handlers.test.ts` pin `.md` `Content-Type`,
  `Content-Language`, `Content-Location`, `Vary`, `X-Robots-Tag` and the `Link`
  header, including self-exclusion for `llms.txt`.
- `llms.test.ts` and `sitemap.test.ts` pin the same envelope for the discovery
  documents.
- `robots.test.ts` pins the `robots.txt` envelope.

The only missing assertion is the success `Cache-Control` on the unit-level
`mdResponse` envelope (the handler test covers it end-to-end). Add that one line;
do not duplicate the rest.

Wire note: the local Vite dev server adds `Vary: Origin` to machine responses.
The application envelope itself adds no `Vary`, and the unit tests pin that. The
dev header is a CORS artifact, not locale negotiation, and does not change the
English-only contract; production does not gain a locale `Vary`.

### F5 — Reserved-slug collision: already enforced (withdrawn)

The initial audit suspected an unguarded collision between an experience slug and
a static page, download or discovery route. It is already enforced at the decode
boundary: `ExperienceSlug` in `src/features/experience/domain/models.ts` rejects
`index`, `education`, `contact`, `exp`, `llms.txt`, `sitemap.xml`, `robots.txt`,
the public assets and anything ending in `.md`;
`models.test.ts` covers both the rejected and accepted cases, and
`data.test.ts` proves EN and PL publish the same slug set. The sitemap's
deduplication remains a last-resort defence, not the primary guard.

Disposition: no change. Do not add a second guard.

### F6 — Employment JSON-LD uses an unusual edge (issue 07, documentation only)

`Organization.member → EmployeeRole → member → Person` is deliberate: it attaches
a historical role to its employer without claiming the job is current. Schema.org
models a role with dates (`startDate`/`endDate`); the dataset has no structured
dates, and replacing the edge without them would make a different imprecise claim.

Disposition: leave the graph as-is; record the limitation in the domain docs and
treat a date-aware employment model as a separate content project.

### F7 — Small ceremony (issue 01)

- `routeHead` uses `Match.value(boolean)` where an early return is clearer.
- `robots.txt` is assembled by `Array.join`.
- `ROOT_HEAD` is a partial `PageHead`; each clone re-adds `scripts: []`.
- `AI_INDEXES` is a one-element plural.
- `mdResponse` builds `Content-Location` inline instead of using `locationHeader`.

Disposition: fix all five; none changes output.

### F8 — Accepted strategic limit

Googlebot typically sends no `Accept-Language` and carries no language cookie, so
it sees English; Polish HTML is not independently addressable. This is the
consequence of single-URL negotiation (section 2), not a bug. Revisit only if
Polish organic search demand justifies `/pl/` URLs.

## 4. Decisions

| ID | Decision |
| --- | --- |
| Q8 | Add `staticPageSource`, `experienceSourceIdentity`, `experienceSourceSeo`, `experienceImageAltSource`, `experienceHeadlineSource`; switch `markdown` and `discovery` to them. Strengthen the enforcement test behaviourally. |
| Q9 | Share the 160-character `experienceDescription`; delete `LIST_EXCERPT_LENGTH`. |
| Q10 | Leave the `EmployeeRole` edge; document the limitation. |
| Q11 | No new runtime guard; the schema guard and its tests already exist. |
| Q12 | Add ADR-0001 (single-URL negotiation) and ADR-0002 (English-only machine surfaces), plus `GLOSSARY.md`. |
| Q13 | Apply all five behaviour-neutral cleanups. |
| Q14 | Rename the twin navigation heading to `## Related documents`. |

No contract amendment is required: the localization boundary and the cross-surface
tests are strengthened, never relaxed. No test is deleted or narrowed.

## 5. On-page semantics and Core Web Vitals inventory (not fixed)

This is an inventory only; performance work is out of scope for this pass.

Semantics observed in the code:

- One `<main id="main-content">`, one `<header>`, a skip link as the first focusable
  element, and a page-level `<h1>` supplied by `PageTitle`/`ExperienceIdentity`.
- Sections use `<h2>`/`<h3>`; lists are real lists; links carry destinations.
- `<html lang>` follows the negotiated language; `translate="no"` is deliberate so
  machine translators do not rewrite already-localized copy.
- Images carry authored alt text (experience screenshots use the shared
  `Screenshot of {title}` sentence); decorative assets are CSS backgrounds.
- The 404 page is a real 404 with no canonical and no structured data.

Core Web Vitals exposure (observations, not measurements):

- LCP is likely the avatar/hero image or the first carousel frame; screenshots are
  WebP with explicit dimensions, and only two Outfit weights are loaded.
- The carousel and map are client components; their JS is the main interaction
  budget.
- No performance change is made here; measure before optimizing.

## 6. Out of scope

`hreflang`, `/pl/` URLs, sitemap `lastmod`, RSS, `llms-full.txt`, IndexNow, FAQPage
or any new schema type, new artifacts, on-page rewrites unrelated to a factual
defect, performance work, and deployment. The deployed site is stale and was not
used as evidence.

## 7. Acceptance

- `npm test` green (baseline: 58 files / 400 tests).
- `npm run type-check` green.
- `npm run gt:check` clean if any copy source changes.
- Local dev server spot-checks: EN and PL home, one detail page, one 404,
  `sitemap.xml`, `llms.txt`, one `.md` twin, `robots.txt`.
- Cross-surface and localization tests only strengthened.

### Verification result

- `npm test`: 58 files / 402 tests passed (400 baseline + the localized-projection
  proof and the full-catalogue cross-surface proof).
- `npm run type-check`: clean.
- `npm run lint`: clean.
- `npm run gt:check`: clean; the dictionaries are byte-unchanged.
- Local dev server: 38/38 wire checks passed (EN/PL home, detail twin, 404,
  `llms.txt`, `index.md`, `sitemap.xml`, `robots.txt`, `Link` and cache headers).
- `robots.txt` body byte-identical to the pre-change body.

## 8. Issues

| File | Finding | Status |
| --- | --- | --- |
| `issues/01-behaviour-preserving-cleanups.md` | F7 / Q13 | resolved |
| `issues/02-english-source-projections.md` | F1 / Q8 | resolved |
| `issues/03-one-description-policy.md` | F2 / Q9 | resolved |
| `issues/04-cross-surface-catalogue-coverage.md` | F3 | resolved |
| `issues/05-machine-response-header-contract.md` | F4 | resolved |
| `issues/06-twin-navigation-heading.md` | Q14 | resolved |
| `issues/07-domain-docs-and-employment-limitation.md` | Q12 / Q10 / F6 | resolved |
