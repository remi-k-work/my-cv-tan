# 05: Prove the cross-surface address contract and remove residual derivations

**What to build:** One existing high seam proves that every **Surface** publishes the same **Page address** facts for both page families, and no duplicate address derivation remains.

**Blocked by:** 02, 03, 04

**Status:** ready-for-agent

- [ ] The cross-surface identity suite consumes `staticPageAddress` and `experiencePageAddress` and asserts `path`, `canonical`, `twinPath`, and `twinUrl` agree across **Page head**, **Twin**, sitemap, and **AI index** for every **Static page** and the sample **Experience**.
- [ ] The suite covers the home `/index.md` exception and proves address facts stay identical under Polish and English projections while localized title and language differ.
- [ ] Residual duplicate address derivations and unused imports are removed; the full verification plan passes: tests, type-check, lint, `gt:validate`, `gt:check`, build, and `git diff --check`.
