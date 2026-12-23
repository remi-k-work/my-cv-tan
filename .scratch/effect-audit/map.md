# Effect TS Audit — page-graphs Option modernization

## Notes
Slice: `src/features/document-head/domain/page-graphs.ts` — a pure JSON-LD graph builder.
Per ADR-0008, replaced optional chaining (`?.`) and native `=== undefined` reads with `Option` (from `effect`). The module remains pure (ADR-0003: stays unwrapped in Effect); only value operations changed. Behavior preserved, verified by existing tests at `src/features/document-head/domain/__tests__/page-graphs.test.ts`.

## Decisions so far
- Used `pipe(Option.fromNullishOr(x), Option.match({...}))` for optional-field conditional spreads.
- Used `pipe(Option.fromNullishOr(x), Option.filter(Array.isReadonlyArrayNonEmpty), Option.match({...}))` for optional non-empty array spreads.
- `repository` is already `Option.Option<string>`; used `Option.match` directly.
- Effect v4.2.1 has no `Option.fromNullable`; used `Option.fromNullishOr` instead.

## Tickets
- 01-replace-optional-chaining.md: resolved
- 02-replace-undefined-checks.md: resolved
- 03-verify-tests-pass.md: resolved
- 04-html-unavailable-fallback-simplify.md: resolved
- 05-route-matches-option-value-cleanup.md: resolved
- 06-employment-dates-option-cleanup.md: resolved
- 07-machine-document-cache-string-keys.md: resolved
