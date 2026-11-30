# 03 — One description, one truncation policy

Status: resolved
Type: task
Finding: F2 (Q9)

## Work

1. In `src/features/experience/domain/seo.ts`, export
   `experienceDescription(experience)` = `excerpt(inlineText(txt), META_DESCRIPTION_LENGTH)`.
   Use it in `experienceSeo`/`experienceSourceSeo`.
2. In `src/features/markdown/domain/catalogue.ts`, build the list summary from
   `experienceDescription(experience)` plus the authored year; delete
   `LIST_EXCERPT_LENGTH` and the direct `excerpt` import.
3. Keep the year suffix and the Markdown escaping exactly as they are.

## Acceptance

- The same experience prose is truncated once, at 160 characters, for meta,
  JSON-LD, `llms.txt` and both twin lists.
- `LIST_EXCERPT_LENGTH` no longer exists.
- Existing link/canonical/description assertions stay green; only list summaries
  may grow by up to 20 characters.

## Comments

Applied. `LIST_EXCERPT_LENGTH` is deleted; `experienceDescription` is now the one
prose truncation used by meta, JSON-LD, `llms.txt` and both twin lists.
