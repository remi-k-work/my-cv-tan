# SEO/GEO refactor v9

Status: implemented
Scope: the four SEO/GEO features (`document-head`, `jsonld`, `markdown`, `discovery`), the
`src/domain` and `src/lib` modules they read, the `src/testing` baseline harness, and the
SEO route/loader wiring.

This pass follows the completed v7/v8 work and the two audits. It is deliberately small:
no new service, no new SEO signal, no registry, no rewrite. The goal is internal clarity
and idiomatic Effect v4 while every published byte stays frozen.

## 1. Objective

Audit, refactor, and optimize the SEO/GEO implementation: remove boilerplate, dead code,
and redundant abstractions; rearrange/split/rename files only where readability improves;
cull tests contract-first; and encapsulate behaviour in Effect services only where a
service is justified. Clarity and maintainability first — no speculative caches,
benchmarks, bundle surgery, or new SEO signals.

## 2. Contract

- **Semantic freeze.** Same URLs, statuses, headers, tags, JSON-LD values, and
  Markdown/robots/sitemap/llms bytes. Internal-only ordering or fields may change only
  when they are not published; the permanent baseline test is the arbiter.
- One URL per page; language is negotiated, never addressed (ADR-0001).
- Twins, `llms.txt`, `sitemap.xml`, and `robots.txt` remain fixed English source
  documents with `Content-Language: en` and no locale `Vary` (ADR-0002).
- HTML and JSON-LD remain localized.
- Effect services own I/O, state, and runtime boundaries; pure projections stay pure
  (ADR-0003).
- Effect is used where a value is composed; plain TypeScript is used where a value is
  read (ADR-0004).
- Machine documents stay with their family services; no path registry and no shared
  cross-family lifecycle runner (ADR-0005).
- The six existing services stay: `Data`, `Translations`, `DocumentHead`,
  `HtmlUnavailableFallback`, `TwinDocuments`, `DiscoveryDocuments`. No seventh service.
- Known accepted limitations stay recorded and unfixed: the date-less `EmployeeRole`
  edge and Googlebot's English-only view of negotiated HTML.

## 3. Decisions

| ID | Decision |
| --- | --- |
| Q1 | Strict semantic freeze; optimization means internal clarity, Effect idiom, and maintainability. |
| Q2 | Clarity first; no speculative caches, benchmarks, bundle surgery, or new SEO signals; use functional/Effect modules where they simplify. |
| Q3 | Keep the six services and rewrite them idiomatically for Effect v4 (`Context.Service`, `Service.of`, `Effect.fn`/`Effect.fnUntraced`, `Effect.gen`). Only consider a new `SourceData` service if it genuinely strengthens ADR-0002. |
| Q4 | Contract-first test culling; keep the golden test permanently and relocate it beside its baselines. |
| Q5 | Merge/split/rename across the four SEO features, `src/domain`, `src/lib`, and the SEO route/loader wiring, following ADR-0004. GLOSSARY changes only for genuine term changes. |
| Q6 | New v9 spec with numbered phase issues, one green commit per phase, and the four gates below. ADR-0003/0005 stay binding unless a concrete new lifecycle argument is recorded in a new ADR. |
| Q7 | Small, surgical pass; no large rewrite or semantic change. |
| Q8 | No test-count target. The suite is already culled; relocate the golden test and merge only where it reduces places to look. |
| Q9 | Keep `entries.ts`; deep-pass Q14 (“no `entries.ts`”) is superseded. It feeds both `sitemap.ts` and `ai-index.ts`. |
| Q10 | Reject the `SourceData` split; keep `Data` as the structural English guarantee. See §4.1. |
| Q11 | Make the semantic-freeze test permanent at `src/testing/__tests__/semantic-freeze.test.ts`, with its 27 baselines at `src/testing/baselines/`. It runs in the default `npm test`. |
| Q12 | Fold the single-use `schoolSubgraph` into `educationGraph`. |
| Q13 | Apply the Effect service idiom pass: keep the inferred-shape object returns (`Service.of` inside an inferred-shape `make` is circular; verified), use `Effect.gen` + `Effect.fnUntraced` in `DocumentHead`, use `Effect.gen` for the `TwinDocuments`/`DiscoveryDocuments` service bodies and `Effect.fnUntraced` for the Twin experience lookup, keep `Effect.sync` where it is the honest constructor, and add no new spans. |
| Q14 | Keep `src/lib/http.ts` as one response-policy module; record the audit split proposal as rejected. |
| Q15 | Extract `serveTwin` inside `TwinDocuments` and delete `recoverTwin`, aligning the code with ADR-0005 without adding a cross-family runner. |
| Q16 | Rename the two duplicate `document-routes.test.ts` files to `twin-routes.test.ts` and `discovery-routes.test.ts`; keep both. |
| Q17 | No other file moves: keep `page-head.ts`, `route-head.ts`, `nodes.ts`, `serialize.ts`, `entries.ts`, `format.ts`, `twins.ts`, and `http.ts`; keep `StaticPagePath` in `src/domain/models.ts` and `readers.ts` local. |
| Q18 | Six phases in the order below, one green commit per phase. |

## 4. What changes

### 4.1 No `SourceData` split

ADR-0002 explicitly makes `Data` the structural English guarantee: it exposes required
`sourceExperienceList` and `sourceEducationList` effects fixed to the authored English
content. A separate `SourceData` service would require amending ADR-0002 and adding a
seventh service, contrary to ADR-0003/0005.

The split is also not clean. `Data` needs both English and Polish to build
`localizedExperienceAsset`; it would either duplicate English decoding or depend on
`SourceData`'s required effects, which would make the whole `Data` layer fail when
English is missing. Today, Polish localized reads can still succeed while machine
documents return 503. Machine services already consume only the `source*` effects and
never take a language parameter; the localization-enforcement test guards the bytes.

Record this evaluation and rejection; no ADR is added.

### 4.2 Permanent semantic baseline

Move the temporary guard and its 27 files:

- `src/features/__tests__/__semantic-freeze-v8.test.ts` →
  `src/testing/__tests__/semantic-freeze.test.ts`
- `.scratch/seo-geo-refactor-v8/baseline/` → `src/testing/baselines/`

The test keeps `SEO_BASELINE_CAPTURE=1` for intentional recapture, keeps the
`compared === 27` coverage assertion, and resolves the baseline directory from
`process.cwd()` + `src/testing/baselines`. The header stops calling itself temporary.
The `.scratch` copy is moved, not copied. The test runs in the default `npm test`.
`src/testing/baselines/**` is added to the formatter ignore list so `vp check --fix`
cannot rewrite the byte-exact fixtures.

### 4.3 Fold `schoolSubgraph`

`schoolSubgraph` in `src/features/jsonld/domain/page-graphs.ts` is used only by
`educationGraph`. Inline its `Array.match` body into `educationGraph` and delete the
helper. Node order stays identical: page graph, school nodes, then the person edge.

### 4.4 One Twin lifecycle

ADR-0005 says each machine-document family has one lifecycle helper, but the code
currently has `staticTwin`, inline experience logic, and `recoverTwin`. Extract a
module-private `serveTwin(twinPath, requestPath, document)` inside `TwinDocuments`, where
`document` is an `Effect<Option<{ twin, canonical, twinPath }>, RequiredDataError>`. It
maps `Some` to the success response, `None` to the 404, and `RequiredDataError` to the
503. `staticTwin` resolves the static page identity and delegates; `experience` resolves
the slug and delegates, with the no-slug path returning the same 404 under the same span.
Callers keep the existing span names (`TwinDocuments.staticPage`,
`TwinDocuments.experience`). Delete `recoverTwin`. This is a helper inside one family
service, not a shared cross-family runner.

### 4.5 Effect service idiom

- Keep the object-literal returns. `Service.of` is only available without a circular
  type when the service declares an explicit `Shape`; these six services infer `Shape`
  from `make`, so `Service.of` inside `make` fails with TS2506/TS7024. Adding six shape
  interfaces would be boilerplate for no runtime gain.
- `DocumentHead.make`: `Effect.gen`, `yield* Translations`, `Effect.fnUntraced` for
  `root` and `page`, then return the object literal.
- `TwinDocuments.make` and `DiscoveryDocuments.make`: `Effect.gen`, `yield* Data`, then
  return the object literal; keep their internal family helpers. `TwinDocuments` uses
  `Effect.fnUntraced` for the experience lookup, so it follows the Effect guide without
  adding a span.
- `Translations.make`: keep `Effect.gen`; leave `localizerFor` as one `Effect.map`; return
  the object literal.
- `Data.make` and `HtmlUnavailableFallback.make`: keep `Effect.sync`; do not add a fake
  `Effect.gen`.
- No new tracing spans. `Effect.fnUntraced` is the library recommendation for service
  functions that do not need a tracing boundary.

### 4.6 Test filenames

Rename the two duplicate test filenames, without merging them:

- `src/features/markdown/services/__tests__/document-routes.test.ts` →
  `twin-routes.test.ts`
- `src/features/discovery/services/__tests__/document-routes.test.ts` →
  `discovery-routes.test.ts`

They cover different machine-document families and route handlers. `-surfaces.test.ts`
stays the HTML route-surface owner. The cross-feature tests stay in
`src/features/__tests__`.

## 5. Rejected audit proposals

These were considered and are not part of v9:

- `SourceProjector` service.
- `MachineDocumentResponder` service.
- Deleting `-surfaces.test.ts`, `server-route.test.ts`, or `gt-translations.test.ts`.
- Folding `serialize.ts` into `nodes.ts`.
- Renaming `PageHead` to `DocumentHead`.
- Replacing `map → getSomes` with `Array.filterMap`; Effect v4 `Array.filterMap` is
  `Result`-based, not `Option`-based.
- Claims that `headLanguage` still has a four-stage pipeline or that `routeHead` has a
  redundant `matchStatus === "error"` branch.
- Splitting `src/lib/http.ts` into separate HTML and machine-header modules; the two
  halves share `BASE_HEADERS`, `UNAVAILABLE_HEADERS`, and `NOINDEX_FOLLOW`.
- Adding `SourceData`; see §4.1.

The audits produced no concrete lifecycle argument that reopens ADR-0003/0005 and no test
whose contract lacks a surviving owner.

## 6. Phases

1. **Relocate the semantic baseline** — move the test and 27 baselines; update the path
   and header; remove the empty `.scratch` directory. Test-only.
2. **Fold `schoolSubgraph`** — inline into `educationGraph`.
3. **Extract `serveTwin`** — one Twin lifecycle; delete `recoverTwin`.
4. **Effect service idiom pass** — `Effect.gen`, `Effect.fnUntraced`, honest constructors.
5. **Rename the two route tests** — `twin-routes.test.ts`, `discovery-routes.test.ts`.
6. **Final verification** — gates, baseline diff, wire spot-check, spec results.

## 7. Test policy

No test is deleted in this pass; the suite is already culled. The only test changes are
the golden-test relocation and the two filename renames. Keep:

- cross-surface identity (`machine-readable-identity.test.ts`);
- localization enforcement (`localization-enforcement.test.ts`);
- translation coverage (`translation-coverage.test.ts`);
- HTML route surfaces (`-surfaces.test.ts`);
- machine-document route envelopes (`twin-routes.test.ts`, `discovery-routes.test.ts`);
- 404/503/HEAD and security/escaping tests;
- the semantic baseline.

Starting point: 38 test files / 192 tests. Expected endpoint: 38 files / 192 tests. No
test-count target.

## 8. Out of scope

New schema types, new artifacts, URL changes, `hreflang`, `/pl/` URLs, sitemap `lastmod`,
the legacy `/exp/*` redirect routes, the other six features, deployment, on-page copy
rewrites, and the two strategic limitations recorded by the earlier passes.

## 9. Acceptance

- After every phase: `npm test`, `npm run type-check`, `npm run lint`, and
  `npm run gt:check` green; one commit per phase.
- No `msg()` source string is added, removed, or edited, and no file containing `msg()`
  moves; `gt:check` is expected to stay green without a dictionary reorder.
- The 27 baseline files are committed in phase 1 and do not change afterward:
  `git diff --exit-code -- src/testing/baselines` at the end.
- One manual wire spot-check at the end: EN/PL home, one experience page, one 404,
  `sitemap.xml`, `llms.txt`, `index.md`, one experience `.md`, and `robots.txt`, checking
  `Link`, `Content-Language`, `Vary`, and `Cache-Control` on each.
- The spec records the final test counts and the spot-check result.

## 10. Issues

| File | Phase | Status |
| --- | --- | --- |
| `issues/01-relocate-semantic-baseline.md` | 1 | resolved |
| `issues/02-fold-school-subgraph.md` | 2 | resolved |
| `issues/03-extract-serve-twin.md` | 3 | resolved |
| `issues/04-effect-service-idioms.md` | 4 | resolved |
| `issues/05-rename-route-tests.md` | 5 | resolved |
| `issues/06-final-verification.md` | 6 | resolved |

## 11. Verification

Gates were last run on the post-review code tree at `3ec742f`; the final commit changes
only this spec and the issue statuses. Post-review, `experienceTwin` moved to
`Effect.fnUntraced`; behavior and published bytes are unchanged.

- `npm test`: 38 files / 192 tests passed.
- `npm run type-check`: clean.
- `npm run lint`: clean.
- `npm run gt:check`: clean; no `src/_gt` diff.
- `git diff --exit-code -- src/testing/baselines`: clean; the 27 baselines have not
  changed since phase 1.

### Wire spot-check

Local dev server (`npm run dev -- --port 5173`), with and without
`Accept-Language: pl`.

| Request | Status | Content-Language | Vary | Cache-Control | Canonical / Markdown / JSON-LD |
| --- | --- | --- | --- | --- | --- |
| `/` | 200 | `en` | `Cookie, Accept-Language` | `private, no-cache` | 1 / 1 / 1 |
| `/` + `Accept-Language: pl` | 200 | `pl` | `Cookie, Accept-Language` | `private, no-cache` | 1 / 1 / 1 |
| `/<experience>` | 200 | `en` | `Cookie, Accept-Language` | `private, no-cache` | 1 / 1 / 1 |
| `/<experience>` + `Accept-Language: pl` | 200 | `pl` | `Cookie, Accept-Language` | `private, no-cache` | 1 / 1 / 1 |
| `/no-such-page` | 404 | `en` | `Cookie, Accept-Language` | `private, no-cache` | 0 / 0 / 0; `X-Robots-Tag: noindex, follow` |
| `/robots.txt` | 200 | `en` | `Origin` | `public, max-age=3600, stale-while-revalidate=86400` | — |
| `/sitemap.xml` | 200 | `en` | `Origin` | `public, max-age=3600, stale-while-revalidate=86400` | — |
| `/llms.txt` | 200 | `en` | `Origin` | `public, max-age=3600, stale-while-revalidate=86400` | — |
| `/index.md` | 200 | `en` | `Origin` | `public, max-age=3600, stale-while-revalidate=86400` | canonical via `Link` |
| `/<experience>.md` | 200 | `en` | `Origin` | `public, max-age=3600, stale-while-revalidate=86400` | canonical via `Link` |

In the dev-server capture, every machine document carries `Content-Language: en` and
`Vary: Origin`; that `Vary` is a Vite dev-server CORS artifact, not application behaviour.
The application envelope emits no `Vary` (ADR-0001), and the machine-route tests assert
that. There is no locale `Vary`. `robots.txt`, `sitemap.xml`, `llms.txt`, and both `.md`
documents carry `Content-Location`. `llms.txt` omits the self-referential `Link`; the
other machine documents link `llms.txt` as `describedby`. The HTML responses carry one
canonical, one `text/markdown` alternate, one JSON-LD block, `Vary: Cookie,
Accept-Language`, and `Cache-Control: private, no-cache`. The 404 carries
`X-Robots-Tag: noindex, follow` and no canonical, Markdown alternate, or JSON-LD.
