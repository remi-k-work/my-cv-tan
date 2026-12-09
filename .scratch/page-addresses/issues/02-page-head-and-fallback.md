# 02: Page head and Unavailable fallback read one Page address

**What to build:** **Page head** builds its canonical link, `og:url`, and **Twin** link from one **Page address**, and the **Unavailable fallback** receives the **Canonical URL** from that address instead of absolutizing a bare route path.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] `pageHead` takes a **Page address** and a social card; the social card no longer carries `canonical`; `og:url` and the canonical link both use `address.canonical`, and the Twin link uses `address.twinUrl`.
- [ ] `canonicalLink` and `twinLink` both take absolute URLs; `twinLink` no longer calls the URL codec.
- [ ] `RouteHeadSpec` names `canonical` instead of `pagePath`; `unavailableHead` uses the supplied **Canonical URL** and no longer calls the URL codec; route definitions pass the canonical from the Static or Experience constructor.
- [ ] Page-head and route-head tests cover the address-driven head and fallback; page-head, route-head, route-surface, and Twin route suites pass with published output unchanged.
