Type: task
Status: resolved

## Replace unsafe Option .value unwraps in route-matches.ts

`hasIndexablePageIdentity` read `params.value` and `page.value` directly after `Option.isNone` guards — unsafe unwraps the previous audit pass (4c45e80) intended to eliminate but missed in this file.

- Replaced `Option.fromNullishOr(params.value)` with `Option.flatMap` over `params`, keeping the `Option.isNone(params)` guard (malformed params must stay non-indexable).
- Replaced `const decoded = page.value` + `Option.match` folding to booleans with `Option.exists(page, ...)`, which returns `false` for `None` and folds the earlier `isNone(page)` guard into the same fold.
- Behavior preserved: `params.value`/`page.value` were already guarded, so `Option.exists`/`flatMap` are equivalent; `isHtmlResponse`-style guard for malformed params retained.

Verified by existing tests at `src/features/document-head/domain/__tests__/route-matches.test.ts`. `tsc --noEmit`, `vp lint`, and vitest (56 files / 230 tests) all clean.
