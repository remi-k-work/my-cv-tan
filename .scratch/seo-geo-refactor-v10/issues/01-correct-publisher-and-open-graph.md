# 01 — Correct publisher and Open Graph identity

Type: task
Status: resolved
Phase: 1

## Task

Use the existing `Person` as publisher throughout the site and portfolio graph.
Remove the synthetic site-wide `Organization` node, but keep authored employer
organizations. Classify experience pages as Open Graph `website` objects and
remove `article:*` metadata.

## Acceptance

- Website and portfolio `publisher` references use the person node.
- Employer organization nodes remain.
- Experience pages emit `og:type=website` and no `article:*` properties.
- Canonical, localized, and social-card identity remains unchanged.

## Answer

Website and project publisher references now point to the existing `Person`; the
synthetic site-wide `Organization` was removed while employer organizations remain.
Experience pages publish `og:type=website` without `article:*` properties. Type,
lint, test, and production build gates pass.
