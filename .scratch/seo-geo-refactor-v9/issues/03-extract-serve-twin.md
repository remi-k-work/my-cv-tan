# 03 — Extract `serveTwin`

Type: task
Status: open
Phase: 3

## Task

Align `TwinDocuments` with ADR-0005 by giving the Twins one lifecycle helper. This is a
module-private helper inside `TwinDocuments`, not a shared cross-family runner.

## Current duplication

`src/features/markdown/services/twin-documents.ts` has:

- `staticTwin`, which maps a `Twin` effect to a success response, recovers unavailable
  data, and attaches `TwinDocuments.staticPage`;
- the `experience` body, which does the same map/recover and attaches
  `TwinDocuments.experience`;
- `recoverTwin`, a wrapper around `recoverUnavailableDocument` used by both.

## Changes

Add a module-private helper with this shape:

```ts
const serveTwin = (
  canonical: string,
  twinPath: string,
  requestPath: string,
  twin: Effect.Effect<Twin, RequiredDataError>
): Effect.Effect<Response> =>
  twin.pipe(
    Effect.map((value) => twinResponse(value, canonical, twinPath)),
    recoverUnavailableDocument(`[${requestPath}]`, () =>
      machineDocumentResponse({
        kind: "twin",
        outcome: "unavailable",
        body: UNAVAILABLE_TWIN_BODY,
        contentLocation: absoluteUrl(twinPath),
      })
    )
  );
```

- `staticTwin` resolves `{ canonical, twinPath }` from `staticPage(path, SOURCE_LOCALIZER)`
  and delegates to `serveTwin(canonical, twinPath, twinPath, twin)`, then attaches
  `Effect.withSpan("TwinDocuments.staticPage")`.
- `experience` keeps its slug parsing and not-found branches unchanged; after it finds
  the item and builds `identity`, it delegates to
  `serveTwin(identity.canonical, identity.twinPath, urlPathname(request.url), Effect.succeed(buildExperienceTwin(identity)))`
  and attaches `Effect.withSpan("TwinDocuments.experience")`.
- Delete `recoverTwin`.
- Keep `notFoundResponse` and `contentLocation`; not-found responses still use the
  optional content location and are not recovered.
- Keep `twinResponse` if it still makes the success construction clearer; otherwise
  inline it into `serveTwin`.

## Acceptance

- The unavailable body, `Content-Location`, log prefix, and span names are unchanged.
- Unknown slugs and unrepresentable paths still return the same 404 responses.
- `twin-documents.test.ts` and `document-routes.test.ts` (the markdown one) pass
  without modification.
- The semantic baseline passes.
- `npm test`, `npm run type-check`, `npm run lint`, and `npm run gt:check` green.
- One commit.

## Comments
