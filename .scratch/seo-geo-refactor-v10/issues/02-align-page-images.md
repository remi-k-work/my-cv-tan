# 02 — Align page image metadata

Type: task
Status: resolved
Phase: 2

## Task

Keep the global Open Graph image for static social cards, remove it from static
page primary-image and sitemap claims, and publish the three rendered screenshot
variants for each experience page in the image sitemap. Keep other HTML images
out of the sitemap inventory.

## Acceptance

- Static page graphs omit the global social card as `primaryImageOfPage`.
- Static sitemap URLs carry no social-card image entries.
- Each experience URL lists its `a`, `b`, and `c` screenshots.
- The **Image facts** glossary definition reflects that social-card imagery can
  differ from visible page imagery.

## Answer

Static page social cards remain in OG/Twitter metadata; static JSON-LD and sitemap
entries no longer identify that image as page content. Experience sitemap entries
include screenshot variants `a`, `b`, and `c`. Other rendered images remain exposed
through their HTML. Sitemap and semantic-baseline contracts pass.
