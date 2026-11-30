# 01 — Remove dead weight

Status: resolved
Type: task
Decision: Q3, Q4, Q6

## Work

1. Delete `src/services/localized-copy.ts`. Move `primeLocalizedCopy` to
   `src/lib/gt-translations.ts` as a direct `Effect.runPromise(resolveTranslate(language))`.
   Update `src/router.tsx`, `src/routes/__root.tsx`, `src/testing/translations.ts` and
   `src/features/document-head/domain/__tests__/document-head.test.ts`.
   Delete `src/services/__tests__/localized-copy.test.ts`; priming is already covered by
   `gt-translations.test.ts` and the head tests.
2. Delete `AI_DISCOVERY_INDEXES` from `src/domain/discovery.ts` and its unpublished
   `summary` fields. Point `src/domain/links.ts` and
   `src/features/markdown/domain/twin-nav.ts` directly at `LLMS_TXT_INDEX`.
3. Remove the unused `keepsVisitorState` parameter and property from
   `src/lib/server-route.ts`; a machine document always strips middleware `Set-Cookie`.
   Update the discovery and markdown handler tests that call the property, or defer them to
   the phase that deletes those handlers.

## Acceptance

- No public URL, tag, header or document body changes.
- `npm test` and `npm run type-check` green.

## Verification

Commit `574b8c9`. `type-check` and the full suite green; the discovery and
characterization snapshots confirm no public value moved.
