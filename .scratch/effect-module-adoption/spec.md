# Effect module adoption: link headers, Twin frontmatter, and sitemap XML

Status: ready-for-agent
Date: 2026-12-31

## Problem Statement

The site hand-rolls several small serialization and escaping layers on its SEO/GEO **Surfaces** even though the installed Effect package now ships modules that do those jobs: an RFC 8288 `Link` header serializer for **Negotiated HTML** and **Machine document** responses, a YAML emitter for **Twin** frontmatter, and an XML encoder for the sitemap **Discovery document**. Each custom helper duplicates behavior Effect maintains, and each carries its own edge-case defects: the hand-rolled frontmatter emitter silently corrupts lone surrogates through the shared text encoder, and the hand-rolled link serializer emits non-ASCII parameter values raw.

The repository's own standard (ADR-0008) says Effect modules own value operations and that a custom helper must not be written when an Effect module provides the required semantics. The decision record is, however, silent about Effect modules whose API surface is annotated experimental or unstable, so contributors and reviewers hesitate and keep the custom code. From the site owner's perspective, the site should use every applicable Effect module on merit, regardless of its stability annotation, and keep custom code only where no Effect module exists for the job.

## Solution

Adopt three Effect modules where they beat the owned code, and make the adoption stance explicit in the decision record:

- Replace the hand-rolled RFC 8288 link header serializer with Effect's link formatter, behind the existing shared **Link** tag vocabulary and the existing `joinLinkHeader` seam. Output stays byte-identical for every current link; non-ASCII parameter values upgrade to RFC 8187 extended parameters.
- Replace the hand-rolled **Twin** frontmatter emitter with Effect's YAML serializer. Frontmatter keeps its two `---` delimiter lines and key order but becomes idiomatic YAML (plain scalars where safe, literal blocks for multi-line values, escaped lone surrogates). Tests pin the decoded value and structure, not quote or escape spelling.
- Replace the hand-rolled sitemap XML escaping and sanitizing with Effect's XML encoder. The sitemap becomes a tree encoded in one pass: byte-identical declaration, minified single-line body, all escaping and XML validity owned by the encoder. URL hygiene stays where it already lives, at the **Page address** codecs. XML-invalid characters from direct callers are rejected loudly instead of silently repaired.
- Amend ADR-0008 in place: any module an Effect package exports, including experimental and unstable tiers, is adoptable whenever it provides the required semantics; API churn is absorbed by upgrades and pinned behavior tests, never by withholding adoption or re-implementing the module.

Everything else stays custom because no Effect module exists for the job: the Markdown generator that feeds **Twin** bodies and the **AI index**, the **Machine document** envelope with its conditional-request and ETag handling, the **Crawl policy**, the **Structured-data graph** builders, and the robots file.

## User Stories

1. As a future maintainer, I want ADR-0008 to state that any module an Effect package exports is adoptable regardless of its stability annotation, so that I neither hesitate to use it nor re-litigate the question in every change.
2. As an agent contributor, I want the policy to carry no module allowlist and no named modules, so that it stays true as Effect evolves.
3. As a reviewer, I want API churn treated as upgrade work guarded by pinned behavior tests, so that adoption is judged on semantics rather than on a stability tag.
4. As a site owner, I want Effect modules preferred over owned helpers wherever Effect provides the required semantics, so that custom code keeps shrinking.
5. As a future maintainer, I want the ADR amendment dated and attached to the existing decision record rather than a separate record, so that the history of the rule is one document.
6. As a crawler or AI fetcher, I want every **Negotiated HTML** and **Machine document** response to keep publishing the same `Link` discovery relations (AI index, **Twin** alternate, canonical), so that discovery behavior does not change.
7. As a crawler or AI fetcher, I want those `Link` headers formatted by Effect's RFC 8288 formatter, so that their serialization is maintained upstream.
8. As a site owner, I want every current `Link` header value to come out byte-identical after the swap, so that no consumer observes a change.
9. As a visitor of a site whose link metadata carries non-ASCII text, I want parameter values emitted as RFC 8187 extended parameters, so that header values are never mangled raw bytes.
10. As a future maintainer, I want the shared **Link** tag vocabulary kept as domain vocabulary that feeds HTML links, HTTP headers, **Discovery documents**, and **Twin** navigation from one declaration, so that the single inventory stays single.
11. As a future maintainer, I want the hand-rolled quote, parameter, and serializer helpers deleted, so that one formatter owns link serialization.
12. As a future maintainer, I want the existing link header tests to pass unmodified, so that the swap itself proves byte compatibility.
13. As a future maintainer, I want the unused link parser half of the Effect module not imported, so that no dead weight enters the worker bundle.
14. As a reader of a **Twin**, I want its frontmatter to remain valid YAML delimited by exactly two `---` lines with the existing key order, so that every existing consumer keeps working.
15. As a reader of a **Twin**, I want idiomatic YAML with plain scalars where safe, so that the frontmatter is predictable and readable.
16. As a reader of a **Twin**, I want multi-line values represented as literal blocks and special characters escaped, so that authored content can never break out of the frontmatter.
17. As a site owner, I want a lone surrogate in authored content escaped rather than silently replaced during encoding, so that the published **Twin** does not silently mutate data.
18. As a future maintainer, I want the hand-rolled frontmatter quoting, unsafe-character matching, and emitter code deleted, so that the YAML serializer is the only YAML writer.
19. As a future maintainer, I want the serializer's failure path handled as total by construction, with no fallback emitter, so that the removed custom code is not kept alive for an unreachable path.
20. As a future maintainer, I want the frontmatter tests rewritten to decode the emitted frontmatter and compare it with the input facts plus structural invariants, so that a cosmetic change in quote or escape spelling does not break tests for no reason.
21. As a future maintainer, I want the cross-surface identity and discovery coverage tests to stay green, so that the **Twin** head, body, and address relations still agree.
22. As a search crawler, I want the sitemap **Discovery document** to remain valid XML 1.0 with the same declaration and namespaces, so that it is still accepted everywhere it was before.
23. As a search crawler, I want every **Canonical URL** and image location present in the sitemap unchanged, so that indexing coverage does not regress.
24. As a site owner, I want the sitemap body minified to a single line with a byte-identical declaration, so that the document is smaller and needs no pretty-printing contract.
25. As a site owner, I want URL hygiene (percent-encoding raw control characters, repairing malformed text) owned solely by the **Page address** codecs, so that there is one owner and no redundant second guard.
26. As a site owner, I want XML escaping and XML validity owned by Effect's XML encoder, so that the entity table is not hand-maintained.
27. As a future maintainer, I want the sitemap builder to stay synchronous at the **Machine document** cache seam, with the encoder run synchronously at the string boundary, so that the cache contract and its tests are untouched.
28. As a future maintainer, I want direct callers passing XML-invalid characters (such as NUL or a lone surrogate) to be rejected loudly rather than silently repaired, so that a broken address contract surfaces immediately.
29. As a future maintainer, I want the sitemap's hostile-input test rewritten to pin encoder escaping of markup-significant valid characters and loud rejection of XML-invalid characters, so that the new contract is the one enforced.
30. As a future maintainer, I want assertions for the XML declaration and single-line output added, so that the encoder's output shape is pinned.
31. As a future maintainer, I want the unavailable sitemap built through the same encoder path as any other sitemap, so that the fallback cannot drift from the real document.
32. As a future maintainer, I want the custom XML entity table, escaper, and URL sanitizer deleted from the sitemap domain, so that the sitemap module only builds a tree and runs the encoder.
33. As a site owner, I want the Markdown generator for **Twin** bodies and the **AI index** kept custom, because Effect's Markdown stack parses and renders to Effect UI and has no text-to-Markdown escaping equivalent.
34. As a site owner, I want the **Machine document** conditional-request, ETag, and response envelope logic kept custom, because no Effect module provides content-hash ETags or `If-None-Match` handling.
35. As a site owner, I want the **Crawl policy**, the **Structured-data graph** builders, the robots file, and the **AI index** generation kept custom, because no Effect module exists for them.
36. As a site owner, I want no Effect UI dependency or framework adoption introduced, so that the React and TanStack stack is untouched.
37. As a site owner, I want no new dependency, no schema change, and no URL or content change for visitors, so that the adoption is invisible to users and crawlers.
38. As a reviewer, I want the policy amendment first and each of the three swaps as its own independently revertible commit, so that a problem in one swap cannot block or undo another.
39. As a reviewer, I want lint, typecheck, and tests green before each commit, so that every step lands verified.

## Implementation Decisions

### Policy

- Amend ADR-0008 in place; do not create a new ADR.
- Add a dated amendment note to the status header (`Amended: 2026-12-31`).
- Decision addition: "Stability annotations never gate adoption. Any module an Effect package exports — including `experimental` and `unstable` tiers — is adoptable when it provides the required semantics. API churn is absorbed by upgrades and pinned behavior tests, never by withholding adoption or re-implementing the module."
- Consequences addition: "Modules from any stability tier may be imported; no commit justification for the tier is required."
- No module allowlist and no naming of the three adopted modules in the ADR.

### Link header serialization

- The shared link tag type stays the domain vocabulary (relation, href, optional media type, optional title); it is not replaced by Effect's link input type, so the pure domain does not import the HTTP module and HTML links keep the same declaration.
- `joinLinkHeader` remains the seam and keeps its signature; it becomes a thin adapter mapping each link tag to Effect's link input with `target` equal to the href, `rel` as a single-element array, and `params` built in the order media type then title, omitting absent values.
- The hand-rolled quote, parameter, and serializer helpers are deleted.
- Effect's link formatter (`Headers.formatLink`) does all serialization; its parser half is not used.
- The shared AI index link header constant stays computed from the single AI index link declaration.
- Output is byte-identical for every current link, including the pinned AI index header and quoted-title escaping; only non-ASCII parameter values differ, becoming RFC 8187 extended parameters.

### Twin frontmatter

- The Twin document module's private frontmatter builder wraps the YAML serializer's output (which ends with a newline) between two `---` delimiter lines.
- The input is a flat record of string values with keys from a fixed inventory; the serializer input is total by construction, so the serialization result is unwrapped with `Result.getOrThrow` and a comment stating why failure is unreachable.
- No fallback emitter and no fallback formatting remain; the previous quoting, unsafe-character matching, and emitter code are deleted.
- Emitted YAML is the serializer's idiomatic output: plain scalars where safe, literal blocks for multi-line values, escaped lone surrogates, numeric-looking strings kept quoted to preserve string type, keys in insertion order, trailing newline before the closing delimiter.
- The emitted byte shape is not a contract; valid YAML carrying the same values is.

### Sitemap XML

- The sitemap module builds an XML element tree: a `urlset` element carrying the sitemap and image namespaces, containing one `url` element per **Discovery entry** page, **Downloadable document**, and **Experience**, each with a `loc` child and, for **Experience** entries, `image:image` children with `image:loc` children.
- The declaration event (version 1.0, UTF-8) is emitted first, matching the current declaration byte-for-byte.
- The tree is expanded to XML events and encoded through Effect's XML string encoder, run synchronously inside the existing synchronous builder (`Effect.runSync` at the string boundary); the **Machine document** cache render contract stays synchronous.
- The unavailable sitemap is built through the same encoder path with an empty `urlset`.
- The custom entity table, XML escaper, and URL-text sanitizer are deleted from the sitemap domain.
- URL hygiene (percent-encoding control characters, repairing malformed text) is owned exclusively by the **Page address** codecs; no sanitizer is kept in the sitemap domain.
- XML-invalid characters reaching the encoder throw (the encoder's invalid-event error); this is accepted as fail-loud behavior for direct callers bypassing the address codecs.
- XML escaping of text content is the encoder's responsibility (`&`, `<`, `>`, and carriage return escaping); namespaces and names are written as provided by the tree.
- Output shape: byte-identical declaration, single-line minified body with no inserted whitespace.

### Scope boundary (unchanged)

- Keep custom: the Markdown generator used for **Twin** bodies and the **AI index**, the **Machine document** envelope (ETag list parsing, 304 and HEAD handling, `Content-Location`, `Link` assembly, robots headers), the **Crawl policy**, the **Structured-data graph** builders, the robots file body, and the **AI index** builder.
- Do not adopt Effect UI, the Markdown document model, the Markdown parser, the Markdown Vite plugin, or the chat Markdown helper; they parse or render Markdown into a framework this project does not use.

### Sequencing

- Commit order: (1) ADR-0008 amendment, (2) link header swap, (3) **Twin** frontmatter swap, (4) sitemap XML swap.
- Each swap is its own commit and independently revertible; the ADR amendment is first and gates the rest only as the agreed policy-first order.
- Lint, typecheck, and tests must pass before each commit.

## Testing Decisions

- **Good test:** assert external behavior through the existing module seams, not implementation details; prefer the highest existing seam and add no new test infrastructure. Where an output format becomes an upstream implementation detail (YAML quoting and escape spelling), assert the decoded value and structural invariants instead of exact bytes. Where a format is a real wire contract (HTTP `Link` headers, the sitemap declaration and escaped output, the frontmatter delimiter structure), pin the behavior at the seam that owns it.
- **Seams:** all three swaps are tested at existing exported seams; no new seam is introduced and no private helper is exported for testing.
  - Link headers: the existing `joinLinkHeader` seam, the shared AI index header constant, and the existing response-level machine-document header assertions. Tests stay unchanged.
  - **Twin** frontmatter: the existing `twinDocument` seam (the full **Twin** document text). Tests extract the frontmatter block, decode it with Effect's YAML parser, compare values with the input facts, and assert structural invariants (exactly two delimiter lines, key order). The hostile-content case must stay inside the frontmatter and round-trip to the original value. The existing cross-surface identity and discovery coverage assertions are updated from exact-quoted canonical pins to structural or decoded assertions.
  - Sitemap: the existing `buildSitemapXml` and `SITEMAP_UNAVAILABLE_XML` seams. Existing catalog laziness, shared path encoding, and empty-document equality tests stay green. The hostile-input test is rewritten to pin (a) markup-significant but XML-valid characters are escaped by the encoder and (b) XML-invalid characters (NUL, lone surrogate) are rejected loudly (throw). New assertions pin the declaration and the single-line body. The machine-document cache content-type pin stays unchanged.
- **Prior art:** the existing link header tests, **Twin** document tests, sitemap tests, cross-surface identity tests, discovery coverage tests, and machine-document cache tests are the models; the rewritten frontmatter tests use the same value-level style as the existing cross-surface equality checks.
- **ADR amendment:** documentation only; no test seam.

## Out of Scope

- Adopting or evaluating Effect UI, Effect's Markdown document model, Markdown parser, Markdown Vite plugin, or chat Markdown helper.
- Replacing the Markdown generator, the **Machine document** envelope and conditional-request handling, the **Crawl policy**, the **Structured-data graph** builders, the robots file, or the **AI index**.
- A repository-wide audit for other Effect module swaps outside the SEO/GEO surfaces.
- Any change to emitted URLs, content, **Canonical URL**s, SEO/GEO semantics, ETag semantics, or caching behavior.
- Stability-tier gating, stability notes in commits, or module allowlists.
- Any new dependency, test framework, schema change, or Effect runtime boundary in pure projections.

## Further Notes

- Evidence base: the research report `_scratchpad/seo-geo-effect-modules-research.md` (scratchpad, not committed) contains the module-by-module source analysis, the byte-level execution checks against the installed Effect package, the exact list of assertions that change for frontmatter, and the churn and workerd-fit audit.
- Stability annotations are treated as an open API surface, a churn risk to absorb, never a rejection reason. The amended ADR-0008 records this stance.
- Accepted output deltas: frontmatter becomes idiomatic YAML (six pinned assertions change across two test files; all other frontmatter assertions become semantic); sitemap body becomes single-line minified with an identical declaration; link headers are byte-identical on every existing input.
- `Headers.formatLink` was byte-verified against every existing link header input, including parameter order and quote escaping. `Yaml.stringify` on every real frontmatter payload produces valid YAML with numeric-looking strings kept quoted. The XML encoder's throw path is unreachable through every public input path; the only exposure is direct callers bypassing the address codecs, which the rewritten hostile-input test covers.
- Commit trailers or messages need no stability-tier justification per the amended ADR.
