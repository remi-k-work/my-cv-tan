# 04: Sitemap and AI index read Page addresses

**What to build:** Sitemap and **AI index** use the **Page address** for page canonical and **Twin** facts, while **Downloadable documents** keep their own path-based sitemap entry and labels and summaries stay explicit.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Sitemap entry construction takes the canonical path and **Canonical URL** from the address; **Static pages** and **Experiences** supply a Page address, **Downloadable documents** supply their own path and Canonical URL, and crawl-policy filtering and deduplication still use `path`.
- [ ] The AI index uses `staticPageAddress` plus the fixed settings for Static pages and the **Experience listing** for Experience links; labels and `indexSummary` stay explicit, and the document remains English-only.
- [ ] Discovery document and Discovery route suites pass with sitemap and AI index bytes unchanged.
