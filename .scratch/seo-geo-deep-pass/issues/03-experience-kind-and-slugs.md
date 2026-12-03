# 03 — Experience kind and slug grammar

Type: task
Status: open
Phase: 3

## Task

Make the Experience record speak the glossary: replace the wire codes `"e"` / `"p"`
with `"employment"` / `"portfolio"`, delete the `isEmployment` translation layer, and
replace the reserved-slug denylist with an allowlist grammar plus four root names.

## Steps

1. `src/features/experience/domain/models.ts`:
   - change the schema field to
     `kind: Schema.Literals(["employment", "portfolio"])`;
   - derive `ExperienceSection` from the schema’s `kind`;
   - replace `RESERVED_SLUGS` with `RESERVED_ROOT_SLUGS`, derived from
     `Object.keys(STATIC_PAGES)`, the home Twin path (`/index.md` → `index`), and the
     literal legacy `exp` prefix;
   - replace `ExperienceSlug` with
     `Schema.Trim.check(Schema.isPattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), Schema.makeFilter((slug) => !RESERVED_ROOT_SLUGS.has(slug), ...))`.
2. Update `src/assets/data/en/experience.json` and `pl/experience.json`:
   `"type": "e"` → `"kind": "employment"`, `"type": "p"` → `"kind": "portfolio"`
   (16 entries each).
3. Delete `isEmployment`; replace call sites in `page-identity.ts`, `page-graphs.ts`,
   `twins.ts`, and `partitionExperiences` with `kind === "employment"` or the
   partition helper.
4. Update `src/testing/fixtures.ts` and every test fixture.
5. `models.test.ts`:
   - keep the exact-name route test (`education`, `contact`, `index`, `exp`);
   - add a `public/` root-file test: read the root files in `public/` and assert each
     is rejected as an Experience slug;
   - keep the `imageName` surrogate test;
   - remove the dot/`.`/`..`/`.md`/slug-surrogate tests; the grammar test owns them;
   - keep a few accepted kebab-case examples, including all real slugs or a
     representative sample.
6. Confirm the published output is unchanged: Twin `type:` is still
   `work-experience` / `project`; the article section is still `employment` /
   `portfolio`; JSON-LD still chooses `EmployeeRole` / `CreativeWork` /
   `SoftwareSourceCode`.

## Acceptance

- All 16 authored slugs decode in both languages.
- `education`, `contact`, `index`, `exp`, every root `public/` file, every download,
  and every machine-document name are rejected.
- No `isEmployment` reference remains.
- `npm test`, `npm run type-check`, `npm run lint`, `npm run gt:check` green.
- Baseline head/graph/twin outputs unchanged.

## Comments
