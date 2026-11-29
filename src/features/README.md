# Feature architecture

This directory holds the app's features. Each feature owns one reason to change, and the
machine-readable surfaces of the site are split so a change lands in one place. Keeping a feature
from reaching into another's domain is a design goal the import graph is held to by review, not a
rule a test enforces.

`seo-geo` is a **concern label**, not a folder. It names the cross-surface behaviour these features
share (the HTML head, structured data, Markdown twins, robots/sitemap and AI indexes all describing
one page identity), and the integration tests that compare those surfaces. There is deliberately no
`src/features/seo-geo`.

## Layer map

```text
src/
  domain/            shared site vocabulary — no feature imports
    site.ts          origin, names, descriptions, profiles, images, error copy
    urls.ts          canonical URL math, slug codec
    pages.ts         STATIC_PAGES catalogue + staticPageCopy
    discovery.ts     llms/sitemap/downloadable-document catalogue
    links.ts         LinkTag, Link header builders, representation links
    constants.ts     languages, page paths, snippet length
    models.ts        PagePath, PageHighlights, PageIdentity, Translate, ImageFacts
    http.ts          robots/cache directives

  lib/               cross-cutting runtime helpers
    http-response.ts document/txt/sitemap response envelopes + header policy
    gt-translations.ts  committed-dictionary loader, primed sync Translate, translateFor

  services/          shared Effect services
    localized-copy.ts   LocalizedCopy service + primeLocalizedCopy

  _gt/               committed en/pl dictionaries; `gt generate` owns them (never hand-edit keys)

  features/
    experience/      experience data, UI, and its SEO projection (domain/seo.ts)
    education/       education data schema, education UI, certificates
    jsonld/          schema.org graph types, serializer, node builders, page graphs
    document-head/   HTML document head only: social tags, page/root/route heads, fallback heads
    discovery/       crawl + AI discovery outputs: robots, sitemap, llms.txt
    markdown/        Markdown representation: twins, catalogue, formatting, .md responses
    ...              captcha, contact-me, data, modals, typewriter
```

## How the surfaces depend on each other

Features build on `src/domain` and on each other's outputs in one direction, and the import graph is
kept acyclic and readable by review — there is deliberately no test policing the edges. Two
conventions keep it that way:

- **Shared vocabulary lives in `src/domain`; features compose downward.** `document-head` may read
  `jsonld`; `discovery` may read `markdown`. The reverse edges are what would blur the surfaces, so
  avoid them, and anything a feature needs from another's vocabulary belongs in `src/domain` instead.
- **A model lives with the feature it is about.** Promote something to `src/domain` only when it is
  genuinely site-wide vocabulary — identity, URLs, the page catalogue, languages — that unrelated
  features share. `EducationList` therefore lives in `education/domain`; `PageHighlights` stays in
  `src/domain` because it is page-wide vocabulary.

`src/lib` and `src/services` are shared runtime layers any feature, route or UI module may import
(`gt-translations` and `LocalizedCopy` live there precisely so `document-head`/`jsonld` can reach the
dictionary without importing each other). Test-only code may cross any boundary.

## Copy and localization

Copy has two domains, and which one a surface belongs to is a deliberate decision, not an accident.

**Localized** — the HTML document and its JSON-LD are the only surfaces that follow the reader.
`head()` is synchronous, so it reads the dictionary through a primed cache rather than an Effect.

**Source-language (English)** — the Markdown twins, `llms.txt` and `sitemap.xml` are English
documents by design. They are machine surfaces, so they are not negotiated at all: every visitor
receives the same bytes, which pin `Content-Language: en` and publish no `Vary`. An HTML document is
the one surface that varies on `Accept-Language`.

### One English source

Copy is authored once, in English, and registered with `msg`:

```ts
export const HOME_TITLE = msg("Web Developer in Rzeszów, Poland");
```

The committed dictionaries under `src/_gt/` are the only translations: `gt generate` scans the
source for translation calls (`msg(...)` in domain copy, and the `gt`/`translate` calls the UI makes
at render time), hashes each English source, and merges it into `en.json`; `pl.json` holds the
authored Polish. Adding or changing copy is a two-part step: run `npm run gt:generate`, then write
the Polish value. (The GT CLI is not signed in here, so `gt translate` is unavailable — Polish is
authored locally.)

A helper that translates an arbitrary string must **not** name its parameter `translate`:
`gt generate` reads `translate(<expr>)` as a translation call and fails on a non-literal. The
existing helpers call it `localize`.

A source may carry `{placeholders}` for authored data, e.g. `msg("Screenshot of {title}")`. The
builder passes the values when it translates (`translateFor(language)(source, { title })`), so the
English sentence and its Polish translation share one dictionary entry and the data is interpolated
in both. `Translate` is GT's own `GTFunctionType`, which is exactly that source-plus-variables shape.

### Translating a synchronous surface

| Consumer                   | API                                     | Why                                                         |
| -------------------------- | --------------------------------------- | ----------------------------------------------------------- |
| React UI                   | `useGT()` from `gt-tanstack-start`      | renders inside the GT provider, re-renders on locale change |
| `head()` / JSON-LD         | `translateFor(preferredLanguage)`       | synchronous, outside React                                  |
| root loader / browser boot | `primeLocalizedCopy(preferredLanguage)` | an Effect that warms the cache before any `head()`          |
| Effect code                | `LocalizedCopy` service                 | `resolve`/`translate` when a builder is effectful           |

`translateFor` reads a process-local cache. The root loader primes it with
`getTranslationsSnapshot(locale)` + `primeLocalizedCopy(preferredLanguage)` before any `head()` runs;
`src/router.tsx` primes the browser once, because the root loader does not re-run on hydration.
An unprimed language reads as identity — the English source — matching `headLanguage`'s fallback.
Builders take the translator as a parameter (`siteNodes(localize)`, `staticPageCopy(..., localize)`)
instead of importing a locale, so the same builder serves English and Polish in tests.

### Copy vs protocol

Wrap everything human-readable in `msg`; the dictionary decides identity (a brand or proper noun may
map to itself). Never wrap protocol or vocabulary: schema.org `@type`/`@id`, URLs, `sameAs`, the
`email`, `addressCountry: "PL"`, `inLanguage`/`knowsLanguage`, and MIME/Open Graph enum values. The
same split applies to page copy: `STATIC_PAGES[...].copy` is `msg` sources, while `mdHref`, paths and
images are not.

### The error path

A 404 or 503 publishes one localized title and description, `noindex, follow`, canonical on 503 only
(nothing to canonicalize on a 404), and **no JSON-LD** — a `Person`/`Organization` graph on a failure
document marks up content no reader can see. The not-found page and its head read the same two
sources, so the crawler summary and the visible page cannot disagree.

### Enforcement

- `src/features/__tests__/translation-coverage.test.ts` — every registered source exists in `pl`,
  only an explicit identity allowlist may be untranslated, and `translateFor("pl")` resolves each one
  (a stale hash fails here).
- `src/features/__tests__/localization-enforcement.test.ts` — a PL head/JSON-LD must not contain
  English sentinels and must contain Polish ones; error heads publish no JSON-LD; machine surfaces
  stay English with no locale `Vary`.
- `src/testing/translations.ts` primes every served language for tests that read `head()`
  synchronously (`await initializeTranslations()`).

## Enforcement and tests

- The import graph is not policed by a test: features keep to the conventions above by review.
  Production means everything outside `__tests__` directories and `*.test.ts(x)`.
- Tests are exempt: comparing two features' output is what an integration test is for. Cross-surface
  tests live in `src/features/__tests__`, and their sample records/copy live in
  `src/testing/fixtures.ts` (test-only; no production module imports it).
- A feature's own tests and test helpers live beside it, and readers stay with the format they read:
  JSON-LD graph readers in `jsonld/domain/__tests__`, meta-tag readers in `document-head/domain/__tests__`.

## Adding a new surface

1. Put the model with the feature it is about; promote it to `src/domain` only when it is site-wide
   vocabulary that unrelated features share.
2. Add the output as its own feature under `src/features/<output>/`.
3. Keep the production import graph acyclic and pointing in the conventions above.
4. Add a reader/helper with the format, and a cross-surface test in `src/features/__tests__` when the
   new output must agree with an existing one.
