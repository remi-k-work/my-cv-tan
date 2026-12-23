# Replace unsafe Option .value unwraps in experience page-projection dates

## Type
task

## Status
resolved

## Answer
Rewrote `employmentDates` in `src/features/experience/domain/page-projection.ts` to remove the four unsafe `Option.value` unwraps (each preceded by an `Option.isNone` guard) that remained after the earlier document-head/navigation cleanup.

The function now uses `Option.gen` do-notation (`yield*` unwraps `Some` and short-circuits `None` to `{}`), `Option.isNone` for the "end year absent → start date only" branch, `Option.filter` to reject backwards ranges, and `Option.match` to collapse to `{}` / `{ startDate }` / `{ startDate, endDate }`. The module remains pure (ADR-0003); only value operations changed (ADR-0008). Behavior is preserved and verified by `page-projection.test.ts` and `page-graphs.test.ts`.

## Verification
- `tsc --noEmit`: clean
- `oxlint` on the file: clean
- `page-projection.test.ts` + `page-graphs.test.ts`: 19/19 passed
