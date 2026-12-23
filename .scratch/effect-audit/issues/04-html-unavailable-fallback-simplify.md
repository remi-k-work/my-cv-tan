Type: task
Status: claimed

## Simplify HtmlUnavailableFallback service

The `HtmlUnavailableFallback` service uses imperative patterns that can be simplified:
- `mark` wraps a plain `WeakSet.add` in `Effect.sync` — over-wrapping a sync side effect
- `Effect.tapError(...).pipe(Effect.ensuring(mark(...)))` is convoluted
- `as const` cast on the return value works around type inference
- HTML content-type check is duplicated between `start.ts` and `apply`

Goal: Make `mark` a plain function, simplify the error-handling composition, extract a shared `isHtmlResponse` helper, and preserve all existing behavior.
