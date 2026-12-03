# 01: One Experience listing for the Twin and the AI index

**What to build:** The home Twin and the AI index render every Experience through one Markdown-domain
listing builder that closes over the English source and takes a required `{ cite }` decision. The
builder composes the identity, Twin URL, and summary once; `cite: false` renders the Twin's line
without an HTML link, and `cite: true` adds the canonical citation the AI index needs. The Markdown
format module gains the shared linked-entry lead, with the index-entry helper rebuilt on it, and the
glossary names Experience listing. Both documents stay byte-identical, and the tests move to the new
seam: the listing is pinned in both modes, while the old cross-surface test shrinks to the surface
contract and stops reconstructing the summary.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] `experienceListing(experience, { cite })` exists in the Markdown domain, closes over the English
      source, and renders one entry's content without the bullet prefix; `cite` is required with no
      default.
- [x] The home Twin calls it with `cite: false`, the AI index calls it with `cite: true`; both lose
      their local identity/summary/escape code and unused imports, while grouping, order, and
      empty-list policy stay unchanged.
- [x] `mdLinkedEntry` renders the linked lead with its escaped summary or the separator alone;
      `mdIndexEntry` composes it with the canonical HTML citation and stays byte-identical, including
      the blank-summary form.
- [x] A focused listing test asserts both exact modes; the format tests cover the shared lead; the
      cross-surface test asserts the index citation and the Twin's absence of it without reading the
      summary back; the coverage and partition tests are unchanged.
- [x] The glossary gains **Experience listing** with the agreed definition and avoided words.
- [x] Type-check, full test suite, and lint are green, with every published document byte-identical.

## Comments

Applied. `experienceListing(experience, { cite })` lives in the Markdown domain and closes over the
English source localizer; it composes the identity, Twin URL, and summary once and selects the cited
or uncited form. The home Twin asks for `cite: false`; the AI index asks for `cite: true`. Both
builders lost their local identity/summary/escape code and unused imports; grouping, order, and
empty-list policy are unchanged.

`mdLinkedEntry` is the new shared linked lead in the format module; `mdIndexEntry` is rebuilt on it
and remains byte-identical, including the blank-summary form. The glossary gained **Experience
listing**.

Tests: a focused listing test pins both exact modes; the format tests cover the lead with a summary,
without one, and with whitespace only; the cross-surface test now asserts the index citation and the
Twin's absence of it without reading the summary back. The coverage set comparison and the home
Twin's partition test are unchanged.

Gate: type-check clean, full suite 38 files / 278 tests, lint clean. No published byte changed.

Code review accepted two coverage fixes. The listing test now proves the absolute Twin URL stays one
encoded path segment for a reserved-character slug. The cross-surface test now reads the home Twin's
own line back and requires the index line to be that line plus the canonical HTML citation, instead
of restating both full lines. Declined: renaming `mdLinkedEntry` (generic file-list vocabulary, not
the Experience projection), injecting the localizer (Q2 settled the English-source closure), and
replacing the `{ cite }` object with a positional boolean or string tag (Q6 settled it).
