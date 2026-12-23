Type: task
Status: resolved

## Question

Refactor `employmentDates` in `src/features/experience/domain/page-projection.ts` to use idiomatic `Option` operations instead of `=== undefined` checks, `Option.isNone` checks, and the `undefined as string | undefined` cast.

Per ADR-0008, `Option` owns nullish/optional value operations — no optional chaining, no `=== undefined`, no `undefined as` casts. The function remains pure (ADR-0003).

Current problems:
- Line 78: `if (Option.isNone(endYearOption)) return { startDate, endDate: undefined as string | undefined };` — `Option.isNone` check + unsafe cast
- Line 84: `Option.filter(({ startDate, endDate }) => endDate === undefined || startDate <= endDate)` — `=== undefined`
- Line 87: `onSome: ({ startDate, endDate }) => (endDate === undefined ? { startDate } : { startDate, endDate })` — `=== undefined`

Behavior must be preserved; verified by existing tests at `src/features/experience/domain/__tests__/page-projection.test.ts`.

## Answer

Kept `endDate` as `Option<string>` flowing through `yield*` so a failed `isoDate` (invalid end month) fails the gen and yields `{}`. Used `Option.fromNullishOr(endYear)` with `Option.match` — `onNone` publishes `undefined` (start date only), `onSome` runs `isoDate` which may fail the gen. Replaced `=== undefined` checks in `Option.filter` and `Option.match` with `Option.fromNullishOr` + `Option.match` at the boundaries. Removed the `undefined as string | undefined` cast.

Verified: all 9 existing page-projection tests pass, typecheck clean, lint clean, full suite (230 tests) passes.

## Decisions so far

- `employmentDates`: `Option` owns optional end-date handling; `yield*` on `isoDate` preserves the fail-fast behavior for invalid end months; `Option.fromNullishOr` converts nullable to `Option` at filter/match boundaries.
