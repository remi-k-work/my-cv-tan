# 01 — Dead weight and route factory

Type: task
Status: claimed
Phase: 1

## Task

Remove the unused generality and the copy-pasted route files, without changing any
published value.

## Delete

1. **`TwinOptions.includeNavigation`** — declared `= true` in
   `markdown/domain/models.ts` and `markdown/domain/twins.ts`; no caller in production
   or in tests ever passes `false`. Every twin ships its navigation. Remove the option,
   the `TwinOptions` interface, and the four `includeNavigation ? … : ""` ternaries.
   `PAGE_DOCUMENT_CONTENT`-adjacent spread sites collapse to plain arguments.
2. **`markdown/domain/__tests__/page-documents.test.ts`** — a single `it` asserting
   that a three-line dispatcher table dispatches. Phase 4 removes the dispatcher
   itself; delete the test now so it does not have to be rewritten.
3. **Duplicated `it` blocks** asserting the advertised-twin-URL round-trip:
   - `discovery-documents.test.ts:88` ("every twin URL the index advertises is the
     address the twin routes answer on")
   - `document-routes.test.ts:159` ("the detail twin the home page links to is the
     document the detail route answers on")

   Keep `machine-readable-identity.test.ts:239` as the canonical cross-surface owner.
4. **`markdown-responses.test.ts:106`** ("required-content failures map to
   non-cacheable 503s and valid missing slugs map to 404s") — already covered by
   `markdown/services/__tests__/markdown.test.ts:49`.
5. **`-seo-geo.test.ts:217`** ("every public machine-readable route supports GET and
   HEAD through the same handler") — the factory below makes this structural.

## Build

Add a route-config factory to `src/lib/server-route.ts` that takes a document Effect
and returns the `server.handlers` object with `GET` and `HEAD` bound to the same
handler, so the pairing cannot be spelled twice:

```ts
// src/lib/server-route.ts
export const machineRoute = (
  document: (request: Request) => Effect.Effect<Response, never, ServerServices>
) => ({ server: { handlers: { GET: documentRoute(document), HEAD: documentRoute(document) } } })
```

(`documentRoute` keeps returning the promise-returning handler it returns today; the
factory wraps it and names the invariant.)

Then collapse the seven machine routes:

| File | Before | After |
| --- | --- | --- |
| `routes/robots[.]txt.ts` | 10 lines | `createFileRoute("/robots.txt")(machineRoute(DiscoveryDocuments.use((d) => d.robots)))` |
| `routes/sitemap[.]xml.ts` | 10 lines | ditto for `d.sitemap` |
| `routes/llms[.]txt.ts` | 11 lines | ditto for `d.llms` |
| `routes/index[.]md.ts` | 13 lines | ditto for `Markdown.use((m) => m.pages[HOME_PATH])` |
| `routes/education[.]md.ts` | ~13 lines | ditto for `m.pages[EDUCATION_PATH]` |
| `routes/contact[.]md.ts` | ~13 lines | ditto for `m.pages[CONTACT_PATH]` |
| `routes/{$slug}[.]md.ts` | 10 lines | ditto for `(request) => Markdown.use((m) => m.experience(request))` |

Keep the `createFileRoute(...)` call and the `export const Route =` line; only the
handler plumbing disappears. Keep each file's existing header comment.

## Guard

- The three discovery routes must still bind distinct service fields.
- No route changes its path, its accepted methods, or its response.
- `routeHandlers`-based tests still find `GET === HEAD`.

## Acceptance

- `npm test`, `npm run type-check`, `npm run lint` green.
- No file under `src/` imports `TwinOptions` after this phase.

## Comments