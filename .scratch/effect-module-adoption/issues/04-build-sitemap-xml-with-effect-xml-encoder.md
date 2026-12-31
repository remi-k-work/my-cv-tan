# 04: Build sitemap XML with Effect's XML encoder

Part of the [effect-module-adoption spec](../spec.md).

**What to build:** The sitemap **Discovery document** is built as an XML element tree and encoded through Effect's XML encoder (`encoding/Xml`) in the existing synchronous builder (`Effect.runSync` at the string boundary), keeping the **Machine document** cache render contract synchronous. The tree is a `urlset` carrying the sitemap and image namespaces with one `url` per **Discovery entry** page, **Downloadable document**, and **Experience** (each with `loc`, and **Experience** entries also with `image:image` / `image:loc` children); the declaration event comes first and matches the current declaration byte-for-byte; the body is single-line minified; the unavailable sitemap goes through the same path with an empty `urlset`. The custom entity table, XML escaper, and URL sanitizer are deleted from the sitemap domain: URL hygiene stays solely with the **Page address** codecs and XML escaping and validity belong to the encoder. XML-invalid characters from direct callers throw the encoder's error (fail-loud). The hostile-input test is rewritten to pin encoder escaping of markup-significant XML-valid characters and loud rejection of XML-invalid characters; assertions for the declaration and single-line body are added.

**Blocked by:** 01 (ADR-0008 amendment)

**Status:** ready-for-agent

- [ ] The custom XML entity table, XML escaper, and URL-text sanitizer are deleted from the sitemap domain; no custom XML escaping remains.
- [ ] The sitemap module builds an XML element tree (`urlset` with sitemap and image namespaces; `url`, `loc`, `image:image`, `image:loc`) and encodes it through Effect's XML string encoder with the declaration emitted first.
- [ ] The builder stays synchronous at the **Machine document** cache seam, running the encoder synchronously at the string boundary.
- [ ] The XML declaration is byte-identical to today; the body is a single line with no inserted whitespace.
- [ ] Every **Canonical URL** and image location is present and unchanged; the unavailable sitemap is built through the same encoder path as an empty `urlset`.
- [ ] The hostile-input test pins (a) markup-significant but XML-valid characters are escaped by the encoder and (b) XML-invalid characters (NUL, lone surrogate) throw instead of being silently repaired.
- [ ] Existing sitemap tests (catalog laziness, shared canonical path encoding, unavailable equals empty document) and discovery coverage assertions stay green; machine-document cache content-type pin is unchanged.
- [ ] Assertions for the XML declaration and single-line body are added.
- [ ] Lint, typecheck, and tests are green before the commit; the commit is independently revertible with no stability-tier justification required.
