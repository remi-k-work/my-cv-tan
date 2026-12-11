# Summarize an Experience for list surfaces by its first sentence

Status: implemented
Date: 2026-12-11
Scope: Split the one Experience summary policy into two: keep the SERP-sized snippet for the **Page head** and **Structured-data graph**, and give **Experience listing** surfaces (**Twin**, **AI index**) a whole first sentence. Published meta descriptions, JSON-LD, URLs, and Twin frontmatter are unchanged.

## Problem Statement

`experienceListing` is the shared projection of an **Experience** for list surfaces: the home **Twin** and the **AI index**. It builds its summary from `experienceDescription`, the same 160-character word-bounded excerpt the **Page head** `description` and the JSON-LD node use.

That reuse conflates two audiences. A `<meta name="description">` is a SERP snippet: short, and allowed to trail off. A list-surface summary is prose that helps a reader or an LLM decide whether to fetch the page, and trailing off mid-clause reads as a defect. Every authored **Experience** opens with a complete 139–150 character sentence, then runs to 867–1592 characters, so the 160-character budget trims the first sentence roughly to its end and leaves a fragment such as `…a RAG AI assistant. For a` in both list surfaces.

The published data is otherwise correct, and the two policies have different reasons to change, so they should not share one constant.

## Solution

- Add `experienceSummary`, the list-surface policy: return the **first complete sentence** of the normalized `txt` when it fits `LIST_SUMMARY_LENGTH`; otherwise fall back to `excerpt(text, LIST_SUMMARY_LENGTH)` so a long or unpunctuated description still word-bounds with the existing ellipsis.
- Keep `experienceDescription` (the 160-character `excerpt`) for `experiencePageIdentity`, `experiencePageProjection`, and the JSON-LD node.
- `experienceListing` appends the normalized `year` to `experienceSummary` exactly as it appended it to `experienceDescription`.

`excerpt` stays the shared primitive it always was; the new policy composes it rather than replacing it.

## Implementation Decisions

- `experienceSummary` lives in `src/features/experience/domain/page-projection.ts` beside `experienceDescription`, its sibling, because only this module publishes list summaries. `excerpt` stays in `domain/helpers.ts`.
- The sentence boundary is `[.!?]` followed by whitespace or end of input. The terminator must be followed by whitespace, so `ASP.NET`, `2.0`, `C#`, and `1.5` never split a sentence.
- Fit is decided by `excerpt(sentence, LIST_SUMMARY_LENGTH) === sentence`, so the boundary check reuses `excerpt`'s own grapheme counting and suffix budget instead of re-implementing grapheme length.
- The fallback reuses `excerpt(text, LIST_SUMMARY_LENGTH)`, so a first sentence that overruns the budget, or a description with no terminator, degrades to the existing word-bounded, suffixed output.
- No Effect service is added: the projection is pure in accordance with ADR-0003 and ADR-0004.
- No new glossary term and no ADR: **Experience listing** already names the surface, and its summary policy was previously unspecified.
- `LIST_SUMMARY_LENGTH` is 320 characters. Every authored first sentence is 139–150 characters, so all 15 experiences publish a whole sentence, and the fallback only guards future data.

## Testing Decisions

The test seam is `experienceListing`, the interface the **Twin** and **AI index** actually call. Tests assert the published `summary`, not a private helper.

- A multi-sentence fixture proves the whole first sentence is kept and the second sentence is dropped. The fixture's first sentence is long enough that the 160-character snippet would have continued into the second sentence, so the case fails against the old policy.
- A fixture containing `ASP.NET 2.0` proves the dot inside a product name and a version does not split the sentence.
- An over-budget, single-sentence fixture proves the fallback word-bounds and ends with the existing ellipsis.
- `page-projection.test.ts` keeps its snippet assertions unchanged; `helpers.test.ts` keeps every `excerpt` case unchanged.

## Verification

`npm run type-check`, `npm test -- --run`, `npm run lint`, `npm run gt:validate`, `npm run gt:check`, `npm run build`, and `git diff --check`.
