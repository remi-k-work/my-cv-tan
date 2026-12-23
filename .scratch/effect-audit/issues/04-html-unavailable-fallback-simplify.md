Type: task
Status: resolved

## Simplify HtmlUnavailableFallback service

The `HtmlUnavailableFallback` service uses imperative patterns that can be simplified:
- `mark` wraps a plain `WeakSet.add` in `Effect.sync` — over-wrapping a sync side effect
- `Effect.tapError(...).pipe(Effect.ensuring(mark(...)))` is convoluted
- `as const` cast on the return value works around type inference
- HTML content-type check is duplicated between `start.ts` and `apply`

Goal: Make `mark` a plain function, simplify the error-handling composition, extract a shared `isHtmlResponse` helper, and preserve all existing behavior.

## Answer

Simplified `HtmlUnavailableFallback` service:
- `mark()` is now a plain `(request, error) => void` function instead of returning `Effect.sync(() => WeakSet.add(...))` — no need to wrap a sync side effect in Effect
- Extracted `isHtmlResponse()` helper, eliminating the duplicated HTML content-type check between `start.ts` middleware and `apply()`
- `start.ts` now imports and uses `isHtmlResponse` instead of inline `Option.pipe` logic
- Removed unnecessary `as const` cast on the service return value
- Behavior preserved: all 230 tests pass, typecheck and lint clean
