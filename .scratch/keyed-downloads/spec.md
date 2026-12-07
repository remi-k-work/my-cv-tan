# Keyed Downloadable documents

Status: ready-for-agent
Date: 2026-12-07
Scope: Give each **Downloadable document** a stable key, expose its path through that key, and leave the label as presentation. The published download set, paths, labels, order, and every machine **Surface** stay unchanged.

## Problem Statement

The education page links to the certificates PDF by comparing the document's display copy: it searches the shared inventory for the entry whose label equals `"Certificates"` and uses that entry's path. A copy edit silently turns the anchor into a link with no destination. The lookup depends on presentation text, not on the document's identity.

The same inventory also holds the two CV paths, but the header does not read it. The header resolves the CV path from a second, private source keyed by site language. Two sources must agree on the same two paths, and nothing makes them.

Across the site there are four consumers of the same three files — the education page, the header, the **Twin**, the **AI index**, and the sitemap (the sitemap reads paths only) — and no shared, stable name for a document. The fixed English copy that machine documents publish is serving double duty as a lookup key, so a presentation change can change behavior.

## Solution

Name each **Downloadable document** once with a stable key, and resolve its path through that key. The label becomes presentation only.

- The inventory stays one ordered list, now carrying a `key` beside `label` and `path`.
- An accessor maps a key to its document and is total: a missing document is a programming error the types prevent, not a runtime branch the UI must handle.
- The education page reads the `certificates` document by key, so the link cannot depend on copy.
- The header's language-aware CV helper is derived from the same inventory, so the private CV-path source disappears.
- The **Twin**, the **AI index**, and the sitemap keep reading the ordered list; their published bytes are unchanged.

This is behavior-preserving. **Negotiated HTML**, **Twin**, and **Discovery document** output, URLs, labels, and order remain the same.

## User Stories

1. As a visitor, I want the education page's certificates link to open the certificates PDF even after the link copy is edited, so the link never silently breaks.

2. As a visitor, I want the header's PDF link to open the CV in the site's current language, so the download matches the page I am reading.

3. As a maintainer, I want each **Downloadable document** identified by a stable key, so a copy edit cannot change which file a **Surface** links to.

4. As a maintainer, I want one inventory that names every **Downloadable document**, so I do not maintain a second list of CV paths that can disagree.

5. As a header owner, I want the CV link for the current language to come from the shared inventory, so the header and machine documents cannot disagree about a CV path.

6. As a machine-document author, I want to list **Downloadable documents** in a stable published order, so the **Twin** and **AI index** output does not move when the inventory is refactored.

7. As a sitemap owner, I want to read each document's path from the shared inventory, so a corrected path reaches every **Surface** at once.

8. As a contributor, I want adding a **Downloadable document** to touch one declaration, so I cannot forget a **Surface**.

9. As a contributor, I want removing a document's key to fail the type-check at its call sites, so no **Surface** silently keeps a dead reference.

10. As a contributor, I want adding a site language to fail the compile until its CV document exists, so a language cannot ship without its download.

11. As a reader of the code, I want the accessor to be total, so a missing document is a programming error rather than a silently missing link.

12. As a test author, I want to assert key uniqueness, stable order, and key-to-path resolution at the domain boundary, so the inventory contract is proven without rendering a component.

13. As a reviewer, I want the published download set, paths, labels, and order to remain byte-identical, so this refactor changes no machine **Surface**.

14. As a maintainer, I want the document label to remain the registered English copy that machine documents publish, so nothing about **Source language** copy changes here.

15. As a future contributor, I want the key to be a distinct term from **Page identity**, so the glossary is not overloaded.

## Implementation Decisions

- The inventory remains one ordered list of documents; each entry carries a stable `key`, a display `label`, and a `path`. The list is the single source of truth.

- The key union is derived from the list rather than hand-written, so no separate declaration can drift from the documents that exist. Deleting a document's key breaks its call sites at type-check.

- A total accessor maps a key to its document record, so callers read the `label` and `path` they need. A missing key is a hard error that the types make unreachable; there is no `Option` and no `undefined` branch at the call site.

- The header's language-aware CV helper is reimplemented over the keyed inventory, using the site-language key form. The header's call site is unchanged; the private CV-path map is deleted. Adding a site language makes the derived key fail to compile until a matching CV document exists.

- The education page's certificates anchor resolves the `certificates` document by key. The label comparison, the search, and the `undefined` fallback are removed, so the anchor always has a destination.

- The **Twin**, the **AI index**, and the sitemap continue to read the ordered list and the `path` field. Their output is unchanged.

- Labels remain the registered English copy used by machine documents. Whether those labels should stay registered for translation is not decided here.

- No new glossary term and no ADR. "Key" is the field name; the report's word "identity" is not adopted because the glossary already reserves "identity" for **Page identity**.

## Testing Decisions

A good test asserts behavior through the seam callers cross: the downloads module's public interface, not how it builds its lookup. Tests should prove the contract that every **Surface** depends on and stay independent of component rendering.

- **Inventory contract tests** at the domain boundary: every key is unique, the published order is stable, and every key resolves to the document whose path it names.
- **Language-aware CV test**: the CV helper returns the English and Polish CV paths for their languages.
- **Certificates link test**: the `certificates` key resolves to the published certificates path, which is the value the education anchor now reads.
- **Existing cross-surface contract**: the machine-readable-identity suite that enumerates the inventory across the sitemap, the **AI index**, and the education **Twin** stays and now guards the keyed inventory's paths.
- **Prior art**: the existing domain suites under the repo's domain test folders and the machine-readable-identity suite; the same Effect test style.
- **Residual gap**: there is no component render harness for the animated certificates component. Its link is a one-line accessor call covered by the domain seam and the type-check; adding a render harness is out of scope.

### Verification plan

- `npm test -- --run`
- `npm run type-check`
- `npm run lint`
- `npm run gt:validate`
- `npm run gt:check` (labels unchanged; catalogs unchanged)
- `npm run build`
- `git diff --check`

## Out of Scope

- Deciding whether the **Downloadable document** labels should remain registered for translation, and any change to the translation catalogs.
- Changing the published download set, paths, labels, order, sitemap entries, **AI index**, or **Twin** bodies.
- A new glossary term or an ADR.
- A new React render harness for the certificates component.
- Any change to **Discovery document** lifecycles or to the static-page record; those are separate candidates.

## Further Notes

- The report called this a document "identity"; the code term is `key`, which keeps the glossary's **Page identity** distinct.
- The old label comparison worked because the message helper returns the literal string. This change removes the latent fragility rather than fixing a live broken link.
- Adding a third **Source language** is the interesting failure mode: the language-aware key form makes the compiler require the new CV document before the build succeeds.
- The change is behavior-preserving and contained to the downloads module, the header, the education page, and their tests.
