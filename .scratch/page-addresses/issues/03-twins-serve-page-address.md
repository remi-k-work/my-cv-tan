# 03: Twins lifecycle serves from a Page address

**What to build:** The one **Twin** lifecycle takes a **Page address**, so the success canonical and `Content-Location` come from one source and the private twin/canonical pairing disappears.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] `serveTwin` takes a **Page address** and an effect yielding an optional **Twin**; it uses `address.canonical` for the success canonical and `address.twinUrl` for `Content-Location` on success, 404, and 503.
- [ ] The private `{ twin, canonical }` pairing is removed; Static Twins use `staticPageAddress`, and the Experience Twin uses `experiencePageAddress` from the parsed slug before reading the Experience dataset.
- [ ] A valid unknown Experience slug keeps its 404 `Content-Location`; malformed or nested paths keep none; the Twin route and Twin document suites pass with published Twin output unchanged.
