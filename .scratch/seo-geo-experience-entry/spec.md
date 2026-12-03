# Spec: One Experience listing for the Twin and the AI index

**Status:** resolved (ticket 01 implemented)
**Source:** improve-codebase-architecture review (candidate 5), grilling rounds 1–2, all settled.

## Problem Statement

The two English documents that list **Experiences** — the home **Twin** and the **AI index** — rebuild the same listing in their own syntax. Each calls the English-source identity builder, derives the Twin URL, composes the same summary, and escapes it, then differs only in whether the canonical HTML citation follows. Nothing but a cross-surface test notices a disagreement, and that test has to parse one surface's output back out to compare it with the other. A developer answering "how is an **Experience** listed?" has to read two builders and diff them in their head.

## Solution

One **Experience listing** module in the Markdown domain composes the shared line from the Experience's English-source identity, Twin URL, and summary, and takes a required decision about whether to cite canonical HTML. The home **Twin** asks for the uncited line; the **AI index** asks for the cited line. The Markdown format module gains the shared linked-entry lead, so the cited and uncited forms are one prefix plus the citation rather than two assemblies. The cross-surface test shrinks to the surface contract, and a focused listing test pins both modes. Every published byte stays the same.

## User Stories

1. As the developer maintaining the **Twin** and **AI index**, I want one **Experience listing** builder, so that the two surfaces cannot describe the same **Experience** differently.
2. As the developer, I want the listing to take a required citation decision, so that each surface states whether it cites canonical HTML rather than inheriting a default.
3. As the developer, I want the **Twin** to request the uncited listing, so that a standalone document does not link to the HTML representation it describes.
4. As the developer, I want the **AI index** to request the cited listing, so that a fetcher still receives the clean canonical citation target.
5. As the developer, I want the English-source **Localizer** closed over inside the listing, so that no caller can hand the machine document a visitor-localized projection.
6. As the developer, I want the linked-entry lead in the Markdown format module, so that the retrieval link, separator, and escaped summary have one definition.
7. As the developer, I want the existing index-entry helper rebuilt on that lead, so that static page entries and **Experience listings** share the same link grammar.
8. As the developer, I want the glossary to name an **Experience listing**, so that the shared projection has one word instead of "entry" or "item".
9. As the developer, I want the empty-list policy to stay with each surface, so that the **Twin** keeps its `_No entries._` marker and the **AI index** keeps omitting an empty section.
10. As the developer, I want every existing document to remain byte-identical, so that the existing suite proves the fold without new behavioural expectations.
11. As the reviewer, I want a focused test for both citation modes, so that the one-builder contract is pinned at its seam.
12. As the reviewer, I want the old cross-surface test to compare only the surface contract, so that it stops reconstructing a summary now that there is no second assembly to drift.
13. As a future agent, I want the answer to "how is an **Experience** listed?" in one module, so that reading either surface is a single read.
14. As the developer, I want no new ADR, so that the fold applies the repo's recorded source-projection and builder-placement rules rather than inventing a pattern.

## Implementation Decisions

- **One new pure builder in the Markdown domain.** The listing module exports `experienceListing(experience, { cite })` and no other production function. It renders Markdown, so the Experience domain stays rendering-free and neither surface imports the other.
- **`cite` is required, with no default.** `true` appends the canonical HTML citation; `false` omits it. The two consumers make the choice explicitly, and a forgotten citation is a compile error rather than a silently uncited **AI index**.
- **The listing closes over the English-source Localizer.** Both consumers are English-only machine documents under ADR-0002, and the listing has no localized consumer, so the English guarantee is structural rather than a call-site convention.
- **The listing reuses the existing projections rather than re-deriving them.** Title and URLs come from the Experience identity builder, and the summary is the existing description excerpt followed by the escaped year. The listing adds no new truncation, headline, or year rule.
- **The listing returns one entry's content, without the bullet prefix.** Both surfaces keep their own bullet list wrapper, and their empty-list policies stay where they are.
- **The cited form reuses the existing index-entry helper; the uncited form reuses a new linked-entry helper.** The Markdown format module gains `mdLinkedEntry`, the linked lead: the escaped label link, the `:` separator, and the escaped summary when one is present. A follow-on citation joins after the summary, or after the separator when there is none. `mdIndexEntry` is reimplemented as that lead plus the canonical citation, preserving its output exactly, including the blank-summary form.
- **The two surface builders lose their local identity, summary, and escape code.** Their imports are pruned; grouping, section names, order, and empty-list behaviour do not move.
- **The glossary gains an Experience listing term.** It sits with the domain records and projections, after the Experience kinds: the shared projection of an Experience for list surfaces (title, canonical URL, Twin URL, and summary), with the Twin omitting the HTML citation and the AI index adding it. The avoided words remain "entry", "list item", and "experience entry".
- **No new ADR and no change to an existing one.** The change applies ADR-0003's pure-projection rule, ADR-0002's English-source rule, and ADR-0004's subject-specific builder placement.

## Testing Decisions

- **Good tests here assert the published documents, not the builder's internals.** The highest existing seams are the home Twin and the AI index themselves; the new listing seam is tested directly because it is the one place the two documents now share.
- **A focused listing test pins both modes.** It renders the shared employment fixture through `experienceListing` with `cite: false` and `cite: true`, asserting the exact uncited line and the same line plus the canonical HTML citation. The assertion covers the identity-derived title, the escaped summary, and the year; a second case uses an authored slug with reserved characters to prove the Twin URL stays one encoded path segment in both links.
- **The format tests gain the shared lead.** `mdLinkedEntry` is covered with a summary and with none, including the whitespace-only case, proving the `mdIndexEntry` composition stays byte-identical to today's output.
- **The cross-surface test shrinks to the surface contract.** It builds the **AI index** and the home **Twin** from one list, reads the home **Twin**'s own listing line back, and requires the index's line to be that line plus the canonical HTML citation. The old summary read-back and the restated full lines are gone, so the test compares the surfaces rather than repeating the fixture copy.
- **The coverage set comparison stays unchanged.** The cross-surface identity test continues to prove that every authored **Experience** reaches the sitemap, the **AI index**, and the home **Twin** exactly once; the listing module does not replace that coverage.
- **The grouping tests stay unchanged.** The home Twin's partition test still proves each **Experience** appears once under its own kind, and the **AI index**'s section tests still prove an empty kind omits its section.
- **Prior art:** the page-head fold (unique assertions moved to the public seam), the response-envelope fold (byte-identical output proven by the existing suite), the format module's exact-string tests, and the cross-surface identity set comparisons.
- **Verification gate:** type-check, full test suite, and lint — all green before the change is done.

## Out of Scope

- Changing the listing's visible facts, summary source, truncation, or year formatting.
- Changing grouping, section names, document order, or empty-list policy on either surface.
- The static page entries' shape; they keep the index-entry helper and their authored summaries.
- The sitemap, JSON-LD, page heads, response envelope, and every other architecture candidate.
- A new ADR, a change to ADR-0002/0003/0004, or any other glossary term.

## Further Notes

- The listing is a **Source projection** by construction: it closes over the English-source Localizer, so machine bytes remain language-invariant for every visitor.
- This is the third architecture-review candidate to land; the machine-document registry remains held because it reopens ADR-0003's service enumeration, and the head runtime bridge remains parked as speculative.
- Grilling settled: a rendered line rather than a data-only projection, the English source closed over, the glossary term added, the Markdown domain as the module's home, the shared lead added to the format module, and a required `{ cite }` object over a positional boolean. The test seams were settled with them.
