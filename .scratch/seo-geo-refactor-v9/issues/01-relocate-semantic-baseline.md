# 01 — Relocate the semantic baseline

Type: task
Status: resolved
Phase: 1

## Task

Make the temporary semantic-freeze guard permanent and move its baselines out of
`.scratch/` into the test tree, before any production code changes.

## Changes

1. Move the test:

   `src/features/__tests__/__semantic-freeze-v8.test.ts` →
   `src/testing/__tests__/semantic-freeze.test.ts`

2. Move the 27 baseline files:

   `.scratch/seo-geo-refactor-v8/baseline/` → `src/testing/baselines/`

   Keep the `heads/` and `twins/` subdirectories and every filename unchanged.

3. Update the test:

   - Change the header from “Temporary refactor guard” to a permanent semantic
     baseline statement.
   - Resolve the baseline root from `process.cwd()` + `src/testing/baselines`
     instead of `.scratch/seo-geo-refactor-v8/baseline`.
   - Keep `SEO_BASELINE_CAPTURE=1`, the capture branch, and the
     `compared === 27` coverage assertion.
   - Keep the test in the default `npm test` run; no separate script.

4. Remove the now-empty `.scratch/seo-geo-refactor-v8/` directory. This is a move,
   not a copy.

## Acceptance

- `src/testing/__tests__/semantic-freeze.test.ts` passes from its new location.
- The test has no `.scratch` path reference and compares exactly 27 files.
- `.scratch/seo-geo-refactor-v8/` no longer contains the baselines.
- `SEO_BASELINE_CAPTURE=1 npm test -- --run` writes to `src/testing/baselines/`
  (do not run capture as part of the commit unless a baseline change is intended).
- `npm test`, `npm run type-check`, `npm run lint`, and `npm run gt:check` green.
- One commit containing only the move and path/header updates.

## Comments

Moved in `0ce01c6`. The test resolves `src/testing/baselines`, still compares exactly 27
files, and runs in the default suite. `src/testing/baselines/**` was added to the
formatter ignore list because `vp check --fix` rewrites trailing newlines and would have
changed the byte-exact fixtures. `.scratch/seo-geo-refactor-v8/` is gone.
