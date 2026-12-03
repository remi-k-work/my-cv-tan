# 01 — Baseline and vocabulary

Type: task
Status: resolved
Phase: 1

## Task

Capture the current published output as the semantic-freeze baseline, then restate the
glossary and comments so the pass starts from honest language. No runtime behavior
changes in this phase.

## Steps

1. Create an untracked baseline directory at `.scratch/seo-geo-deep-pass/baseline/`.
   Capture, for fixed fixtures:
   - the four content heads: home, education, contact, one employment, one portfolio;
   - the 404 head and the 503 unavailable head;
   - `sitemap.xml`, `llms.txt`, `robots.txt`;
   - the three static Twins and one experience Twin.
   Store each as its serialized form (head JSON, document text). These are diff
   fixtures for phase 5, not committed snapshots.
2. Edit `GLOSSARY.md`:
   - remove **Catalogue**;
   - **Downloadable document**: published by the site and listed by discovery
     documents and navigation surfaces;
   - **Page identity**: remove “and image”; state that images, screenshots, and card
     facts belong to the representation that publishes them;
   - **Surface**: one published representation for a consumer — the HTML document
     (including its head and JSON-LD graph), its Markdown **Twin**, a **Discovery
     document**, or the HTTP envelope that carries any of them;
   - **Experience**: state that its `kind` is **Employment** or **Portfolio project**;
   - add **Lead**: the authored sentence published below a static page’s heading in
     its Markdown **Twin**; supporting copy, distinct from the rotating
     **Page highlights** intro and from the SEO description;
   - add **Experience kind**: whether an **Experience** is an **Employment** or a
     **Portfolio project**;
   - add **Static page**: one of the site’s three fixed HTML pages (`/`,
     `/education`, `/contact`) with authored copy and a Markdown **Twin**.
3. Update comments that say “catalogue” to say “static pages and downloadable
   documents” where that is what they mean, deferring code renames to phase 2. Do not
   rewrite ADR-0005’s body; it is a historical record.
4. Run the gates.

## Acceptance

- Baseline files exist and are untracked.
- `GLOSSARY.md` has no **Catalogue** entry and no stale image claim in **Page
  identity**.
- `npm test`, `npm run type-check`, `npm run lint`, `npm run gt:check` green.
- No source behavior changed.

## Comments

- Baseline captured from the real builders under `.scratch/seo-geo-deep-pass/baseline/`
  (ignored by git): 7 heads × EN/PL, full/empty `sitemap.xml` and `llms.txt`,
  `robots.txt`, and 7 Twins.
- Glossary: **Catalogue** removed; **Page identity** image claim removed; **Surface**
  redefined; **Lead**, **Experience kind**, and **Static page** added.
- Comments and test names updated. `catalogueDocument` remains for Phase 2.
- Gates: 38 files / 278 tests; `type-check`, `lint`, `gt:check` green.
