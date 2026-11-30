# 04 — Prove the full experience catalogue reaches every surface

Status: resolved
Type: task
Finding: F3

## Work

Add one real-data test to
`src/features/__tests__/machine-readable-identity.test.ts` using
`src/assets/data/en/experience.json`:

- build the sitemap, `llms.txt` and the home twin from the real list;
- for every experience, assert its canonical HTML URL appears exactly once in the
  sitemap and its Markdown twin URL appears exactly once in the AI index and in the
  home twin;
- assert the three extracted sets are equal to the authored slug set, so a dropped
  or duplicated experience fails rather than silently disappearing.

Use `experienceSourceIdentity` for the expected URLs; do not hand-build paths.

## Acceptance

- The test fails if any one surface drops or duplicates an experience.
- No production change.

## Comments

Applied. The real EN catalogue is decoded through `ExperienceList` (which also
exercises the reserved-slug schema) and its canonical/twin URL sets are compared
across the sitemap, the AI index and the home twin.
