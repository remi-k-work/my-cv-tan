// services, features, and other libraries
import { Array, Record } from "effect";
import { experienceScreenshots } from "@/features/experience/domain/images";
import { experiencePageAddress } from "@/domain/experience-address";

// types
import type { ExperienceList } from "@/features/experience/domain/models";

// constants
import { DISCOVERY_ENTRIES } from "./entries";

type SitemapEntry = readonly [canonical: string, images: ReadonlyArray<string>];

const XML_ENTITIES: Record.ReadonlyRecord<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };

// Fixed paths contain no XML syntax; schema-authored slugs and image names are URL-encoded first
const escapeXml = (value: string) => value.replace(/[&<>"']/g, (character) => XML_ENTITIES[character] ?? character);

// Google supports image:loc; image:title and the other descriptive tags are deprecated
const imageElements = (src: string) => ["<image:image>", `<image:loc>${escapeXml(src)}</image:loc>`, "</image:image>"];

const urlElement = ([canonical, images]: SitemapEntry) => ["<url>", `<loc>${escapeXml(canonical)}</loc>`, ...Array.flatMap(images, imageElements), "</url>"];

// Fixed entries come from the Discovery entry projections and carry no page-content images
const FIXED_SITEMAP_ENTRIES: ReadonlyArray<SitemapEntry> = Array.map(Array.appendAll(DISCOVERY_ENTRIES.pages, DISCOVERY_ENTRIES.documents), ({ canonical }) => [
  canonical,
  [],
]);

// The Map keeps publication order, deduplicates in linear time, and lets static entries win canonical collisions
export const buildSitemapXml = (experiences: ExperienceList) => {
  const entries = new Map<string, ReadonlyArray<string>>(FIXED_SITEMAP_ENTRIES);

  for (const experience of experiences) {
    const { canonical } = experiencePageAddress(experience.slug);
    if (!entries.has(canonical)) {
      entries.set(
        canonical,
        Array.map(experienceScreenshots(experience.imageName), ({ src }) => src)
      );
    }
  }

  return Array.join(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
      ...Array.flatMap(Array.fromIterable(entries), urlElement),
      "</urlset>",
    ],
    "\n"
  );
};

// The document's own unavailable fallback body, owned beside the builder rather than the response envelope
export const SITEMAP_UNAVAILABLE_XML = '<?xml version="1.0" encoding="UTF-8"?><error>Sitemap is temporarily unavailable.</error>';
