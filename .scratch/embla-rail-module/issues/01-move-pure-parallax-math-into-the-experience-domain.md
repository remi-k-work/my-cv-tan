# 01: Move pure parallax math into the experience domain

Part of the [embla-rail-module spec](../spec.md).

**What to build:** The parallax tween helper and its maximum-offset constant move out of the Embla parallax hook into the experience domain, following the repository's domain layering convention. The parallax hook imports the domain helper, and the existing parallax math test moves to the experience domain test seam so the route-surface suite keeps only rendered surface assertions. Visitor-visible behaviour, SSR markup, parallax offsets, and runtime output are unchanged; domain and route-surface tests stay green.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The parallax tween helper and maximum-offset constant live in the experience domain, not the Embla parallax hook module.
- [ ] The parallax hook uses the domain helper and keeps the existing parallax layer attribute shared through the experience domain.
- [ ] The existing parallax math test runs at the experience domain test seam; the route-surface tests retain only surface assertions and stay green.
- [ ] Existing parallax offsets, SSR markup, and runtime behaviour are unchanged.
- [ ] Typecheck, lint, and tests are green.
