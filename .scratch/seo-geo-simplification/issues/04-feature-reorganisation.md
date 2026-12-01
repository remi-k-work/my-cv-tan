# 04 — Feature reorganisation

Type: task
Status: resolved
Phase: 4

## Task

Flatten the feature folders, adopt the `experience/domain` file convention, and merge
the two parallel `PagePath` maps. No published value changes.

## Layout

Each of the four features becomes one folder with `constants.ts`, `models.ts`,
`helpers.ts` where they earn their keep, plus role-named builders. No `domain/` layer;
`services/` only where an Effect service lives.

| Feature | Before | After |
| --- | --- | --- |
| `document-head` | `domain/{models, route-head, root-head, page-head, social, error-head}.ts` | `{constants, models, route-head, root-head, page-head, social, error-head}.ts` |
| `jsonld` | `domain/{models, nodes, site-nodes, page-graphs, serialize}.ts` | `{constants, models, nodes, graphs, serialize}.ts` |
| `markdown` | `domain/{format, escape, catalogue→index-entries, twin-nav, twins, models, fallback}.ts` + `services/{pages, request, markdown}.ts` | `{constants, models, format, twins, request, escape→folded, fallback→folded, twin-nav→folded}.ts` + `services/markdown.ts` |
| `discovery` | `domain/{robots, sitemap, llms}.ts` + `services/documents.ts` | `{constants, robots, sitemap, llms}.ts` + `services/documents.ts` |

Concretely:

1. **`escape.ts` folds into `format.ts`** — both are the Markdown emission
   vocabulary, and every `format.ts` consumer already imports both.
2. **`fallback.ts` folds into `twins.ts`** — its two constants are consumed only by
   the not-found and 503 twin documents the service builds.
3. **`twin-nav.ts` folds into `twins.ts`** — the "Related documents" section belongs
   beside the builders that emit it.
4. **`jsonld/domain/models.ts` merges into a `constants.ts`? No** — `models.ts` stays
   (16 lines of contracts); the five-file folder collapses to four by merging
   `site-nodes.ts` into `nodes.ts`, both being the node vocabulary.
5. **`services/pages.ts` folds into `services/markdown.ts`** — it exists only to feed
   the `Markdown` service (Q18 makes the record the single source).
6. **`services/request.ts` moves to the feature root** — it is a pure projection, not
   a service.
7. New **`src/domain/helpers.ts`** holds `inlineText`, lifted from
   `experience/domain/helpers.ts` because `markdown` and `jsonld` both read it and
   the vocabulary is domain-level. `excerpt` stays with `experience`; only that
   feature reads it.
8. Feature-local constants move to each feature's `constants.ts`: `SCREENSHOT_ALT` and
   `GLOBAL_SOCIAL_IMAGE_ALT` (already beside their builders), `XML_ENTITIES` and the
   XML character classes in `sitemap.ts`, `AI_NOTES`/`REUSE_NOTE` in `llms.ts`.
   `src/domain/constants.ts` stays put — the router and all four features read it.

## Merge the two `PagePath` maps

`PAGE_DOCUMENT_BUILDERS` (in `twins.ts`, the pure builder per page) and `PAGE_TWINS`
(in `services/pages.ts`, the pipeline per page) become one record per page holding
`{ entry, read, build }`, declared in one place, so adding a page is one edit instead
of two and the dispatcher disappears with it.

```ts
interface PageTwin {
  readonly entry: AIIndexEntry;
  readonly read: (datasets: Datasets["Service"]) => Effect.Effect<PageTwinContent, RequiredDataError>;
  readonly build: (content: PageTwinContent) => MarkdownTwin;
}
```

`PageDocumentContent` and `PageDocumentBuilder` disappear. `Markdown.pages` is built
from this record, and `buildPageDocument` goes with them.

## Acceptance

- `npm test`, `npm run type-check`, `npm run lint` green.
- No `import … from "@/features/*/domain/` remains.
- `ls src/features/{document-head,jsonld,markdown,discovery}` shows no nested folders
  except `services/` where a service lives.
- The compiler still refuses a new `PagePath` that is not registered.

## Comments