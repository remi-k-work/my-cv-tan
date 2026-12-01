# 02 — Vocabulary

Type: task
Status: resolved
Phase: 2

## Task

Rename the overloaded terms and split the two-valued modes. No published value
changes; only identifiers, file names and the glossary move.

## Renames

1. **`AI_DISCOVERY_*` → `AI_INDEX_*`** in `src/domain/links.ts` and every importer:
   - `AI_DISCOVERY_LINKS` → `AI_INDEX_LINKS`
   - `AI_DISCOVERY_LINK_HEADER` → `AI_INDEX_LINK_HEADER`
   - `aiDiscoveryLinkHeader` → `aiIndexLinkHeader`

   Rationale: "discovery" already names the three discovery documents (glossary
   "Discovery document"); the glossary names `llms.txt` the **AI index**, so the link
   and header vocabulary should say `AI_INDEX_*`. Importers: `src/lib/http.ts`,
   `document-head/domain/root-head.ts`, and the `links` and `root-head` tests.
2. **`markdown/domain/catalogue.ts` → `markdown/domain/index-entries.ts`.** The module
   builds the *index entries* for `llms.txt` and the twin lists; the authored
   catalogue is `STATIC_PAGES` in `src/domain/pages.ts`. Importers: `llms.ts`,
   `services/pages.ts`, `catalogue.test.ts`, `pages.test.ts`.
3. **`IndexEntry` → `AIIndexEntry`**, with `pageEntry` → `pageIndexEntry` and
   `PAGE_ENTRIES` → `AI_INDEX_PAGE_ENTRIES`, so the type's name matches its module and
   its reader.
4. **`experienceLines({ experiences, mode })` → two functions.** The `"twin"` and
   `"index"` branches share only the identity lookup and the summary line; every
   call site asks for exactly one.
   - `twinLines(experiences)` → the twin's bullet list of `[title](twin-url): summary`
   - `indexLines(experiences)` → the `llms.txt` bullet list of `mdIndexEntry` lines
   - `ExperienceLinesInput` disappears.

   Importers: `markdown/domain/twins.ts` (twice, once per kind), `llms.ts` (twice,
   once per kind).
5. **`Document` → `TwinHandler`**, **`DocumentBody` → `TwinBody`** in
   `markdown/services/markdown.ts`. `Document` collides with the *discovery*
   documents the sibling service owns.
6. **`documentName`** collapses to plain TypeScript per Q9 — it is a three-line
   `Option` chain over `decodeUrlOption` with no branch.

## Glossary

Restate `GLOSSARY.md`:

- Add **Experience** — one authored career or project record, the unit the whole
  catalogue is built from.
- Add **Employment** — an experience held at an employer (`type` is employment); the
  JSON-LD subject is an `EmployeeRole` with no date bounds, which is a recorded
  limitation, not a claim.
- Add **Portfolio project** — a self-directed experience; the JSON-LD subject is a
  `SoftwareSourceCode` or a `CreativeWork`.
- Restate **Localizer**, **Source projection**, **Catalogue**, **Twin**, **Surface**
  and **AI index** without file paths or type names.

## Acceptance

- `npm test`, `npm run type-check`, `npm run lint` green.
- `grep -r "AI_DISCOVERY\|IndexEntry\|experienceLines\|documentName" src/` returns only
  the two glossary words, not the old identifiers.
- `npm run gt:check` clean: no `msg()` source string is touched.

## Comments