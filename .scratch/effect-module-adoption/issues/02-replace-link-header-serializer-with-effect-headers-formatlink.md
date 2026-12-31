# 02: Replace the hand-rolled link header serializer with Effect's Link formatter

Part of the [effect-module-adoption spec](../spec.md).

**What to build:** HTTP `Link` headers on **Negotiated HTML** and **Machine document** responses are serialized by Effect's RFC 8288 link formatter (`Headers.formatLink`) behind the existing `joinLinkHeader` seam. The shared link tag type stays the domain vocabulary; `joinLinkHeader` keeps its signature and becomes a thin adapter mapping each link tag to Effect's link input (target = href, single-element relation array, params in media-type-then-title order, absent values omitted). The hand-rolled quote, parameter, and serializer helpers are deleted, the unused parser half of the Effect module is not imported, and the shared AI index link header constant stays computed from the single AI index link declaration. Output stays byte-identical for every existing link (including quoted-title escaping and the pinned AI index header); non-ASCII parameter values upgrade to RFC 8187 extended parameters.

**Blocked by:** 01 (ADR-0008 amendment)

**Status:** ready-for-agent

- [ ] The hand-rolled quote, parameter, and serializer helpers are deleted from the link header module.
- [ ] `joinLinkHeader` keeps its signature and maps the shared link tag type to Effect's link input, preserving rel → media type → title parameter order and omitting absent values.
- [ ] The shared link tag type remains the pure domain vocabulary shared by HTML links, HTTP headers, discovery documents, and **Twin** navigation; the domain does not import the HTTP module.
- [ ] Effect's link parser is not imported or used.
- [ ] All existing link header tests pass unmodified, including the pinned AI index link header and quoted-title escaping.
- [ ] Response-level **Machine document** and **Negotiated HTML** header assertions still pass; non-ASCII parameter values produce RFC 8187 extended parameters.
- [ ] Lint, typecheck, and tests are green before the commit; the commit is independently revertible with no stability-tier justification required.
