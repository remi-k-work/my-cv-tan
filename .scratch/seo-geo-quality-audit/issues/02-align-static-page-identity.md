# 02 — Align static page identity

Type: task
Status: complete
Phase: 2

## Task

Use each static page's localized title as its visible HTML H1 and metadata/JSON-LD page name; use the same English source title in the English Twin H1. Remove the redundant heading property and its unused English/Polish translations.

## Acceptance

- `StaticPageProjection` carries one page title instead of distinct `heading` and `title` fields.
- Routes use that localized title for their H1, and Twins use its English source value.
- Existing title strings and translations are reused; no new `msg()` text is introduced.
- Cross-surface coverage asserts title consistency.
- Update only the semantic baselines affected by changed Twin headings.

## Result

- Removed `heading` from `StaticPageCopySource` and `StaticPageProjection` and reused each page's existing localized title in its route and Twin.
- Updated cross-surface and English-source assertions. Generated catalogs removed the unused “My Resume” and “Contact Me” entries; “My Education” remains referenced by another surface.
- Regenerated the semantic freeze. Exactly three static Twin H1 lines changed; the other 24 baselines are unchanged.

