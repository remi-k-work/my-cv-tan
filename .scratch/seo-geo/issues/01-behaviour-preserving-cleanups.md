# 01 — Behaviour-preserving cleanups

Status: resolved
Type: task
Finding: F7 (Q13)

## Work

1. `src/features/document-head/domain/route-head.ts`: replace the boolean
   `Match.value(hasNotFound(...))` with an early return; drop the now-unused
   `Match` import.
2. `src/features/discovery/domain/robots.ts`: build `ROBOTS_TXT` as one template
   literal while still interpolating `ROBOTS_DISALLOW_PATHS`, `CONTENT_SIGNAL`,
   `LLMS_TXT_INDEX.url` and `SITEMAP_INDEX.url`. The bytes must not change.
3. `src/features/document-head/domain/root-head.ts`: type `ROOT_HEAD` as a full
   `PageHead` with `scripts: []`; keep the per-call fresh `meta`/`links` arrays.
4. Rename `AI_INDEXES` to `AI_DISCOVERY_INDEXES` in `src/domain/discovery.ts`,
   `src/domain/links.ts` and `src/features/markdown/domain/twin-nav.ts`.
5. `src/features/markdown/services/responses.ts`: route the success
   `Content-Location` through `locationHeader(absoluteUrl(...))`.

## Acceptance

- No output changes.
- `npm test` and `npm run type-check` green.
- `robots.txt` byte-for-byte identical to the pre-change body.

## Comments

Applied. `npm test` 58/402 green, type-check and lint clean; the local wire check
confirmed the `robots.txt` body is unchanged.
