# 06 — Final verification

Type: task
Status: resolved
Phase: 6

## Task

Prove the semantic freeze and close the pass. No production changes in this phase except
recording the verification result in the spec.

## Checks

1. Run all four gates from a clean tree:

   - `npm test`
   - `npm run type-check`
   - `npm run lint`
   - `npm run gt:check`

2. Prove the baselines did not move after phase 1:

   - `git diff --exit-code -- src/testing/baselines`

3. Confirm the final suite count is 38 files / 192 tests and record it in the spec.

4. Manual wire spot-check against the local dev server:

   - EN/PL home, one experience page, one 404;
   - `sitemap.xml`, `llms.txt`, `index.md`, one experience `.md`, `robots.txt`;
   - on each: `Link`, `Content-Language`, `Vary`, and `Cache-Control`;
   - machine documents: no locale `Vary`, `Content-Language: en`;
   - HTML: one canonical, one `text/markdown` alternate, one JSON-LD block,
     `Vary: Cookie, Accept-Language`, `Cache-Control: private, no-cache`;
   - 404: `noindex, follow`, no canonical, no Markdown alternate, no JSON-LD.

5. Update `.scratch/seo-geo-refactor-v9/spec.md`:

   - set `Status: implemented`;
   - add the verification result and spot-check note;
   - mark every issue resolved in the §10 table.

6. Mark this issue and the other phase issues `Status: resolved`; append a short result
   under each `## Comments` heading.

## Acceptance

- All four gates green.
- `git diff --exit-code -- src/testing/baselines` green.
- The spot-check result is recorded in the spec.
- The spec and issue statuses are updated.
- One final commit containing only the spec/issue status updates.

## Comments

All four gates green at `e0db273`; 38 files / 192 tests. The baseline diff is clean, and
the wire spot-check matched the contract (spec §11). Post-review, `experienceTwin` moved
to `Effect.fnUntraced` in `3ec742f`; the gates were rerun and stayed green. The final
commit contains only the spec and issue status updates.
