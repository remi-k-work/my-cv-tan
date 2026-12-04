# 03 — Extract `serveTwin`

Type: task
Status: resolved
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

Add a module-private result type and lifecycle helper:

```ts
interface TwinDocument {
  readonly twin: Twin;
  readonly canonical: string;
  readonly twinPath: string;
}

const serveTwin = (
  twinPath: Option.Option<string>,
  requestPath: string,
  document: Effect.Effect<Option.Option<TwinDocument>, RequiredDataError>
): Effect.Effect<Response> =>
  document.pipe(
    Effect.map(
      Option.match({
        onNone: () => notFoundResponse(twinPath),
        onSome: ({ twin, canonical, twinPath }) => twinResponse(twin, canonical, twinPath),
      })
    ),
    recoverUnavailableDocument(`[${requestPath}]`, () =>
      machineDocumentResponse({
        kind: "twin",
        outcome: "unavailable",
        body: UNAVAILABLE_TWIN_BODY,
        contentLocation: contentLocation(twinPath),
      })
    )
  );
```

- `staticTwin` resolves `{ canonical, twinPath }` from `staticPage(path, SOURCE_LOCALIZER)`
  and delegates with an effect that wraps the built Twin in `Option.some`; then attaches
  `Effect.withSpan("TwinDocuments.staticPage")`.
- `experience` resolves the slug and `twinPath` as today. If the slug is absent, it
  returns `notFoundResponse(twinPath)` under `Effect.withSpan("TwinDocuments.experience")`.
  Otherwise it delegates to `serveTwin` with an effect that reads
  `data.sourceExperienceList`, finds the item, logs the existing missing-slug error, and
  returns `Option.none()` or the built `TwinDocument`.
- Delete `recoverTwin`.
- Keep `notFoundResponse` and `contentLocation`; the recovery still uses the optional
  content location.
- Keep `twinResponse`; `serveTwin` uses it for the success response.

## Acceptance

- The unavailable body, `Content-Location`, log prefix, and span names are unchanged.
- Unknown slugs and unrepresentable paths still return the same 404 responses.
- `twin-documents.test.ts` and `document-routes.test.ts` (the markdown one) pass
  without modification.
- The semantic baseline passes.
- `npm test`, `npm run type-check`, `npm run lint`, and `npm run gt:check` green.
- One commit.

## Comments

Implemented in `784e84f` as `serveTwin` plus `TwinDocument`. The helper owns the
found/not-found/unavailable lifecycle, including the dataset read for experience Twins;
the first draft only wrapped the success mapping and would have let a read failure escape
recovery. Span names, 404s, the 503 body, and `Content-Location` are unchanged.
