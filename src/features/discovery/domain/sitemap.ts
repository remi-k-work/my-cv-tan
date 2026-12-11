// services, features, and other libraries
import { Array, Record, pipe } from "effect";
import { experienceScreenshots } from "@/features/experience/domain/images";
import { experiencePageAddress } from "@/domain/experience-address";

// types
import type { ExperienceList } from "@/features/experience/domain/models";

interface SitemapEntry {
  readonly canonical: string;
  readonly images: ReadonlyArray<string>;
}

// constants
import { DISCOVERY_ENTRIES } from "./entries";

const XML_ENTITIES: Record.ReadonlyRecord<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };

// Fixed paths contain no XML syntax; schema-authored slugs and image names are URL-encoded first
const escapeXml = (value: string) => value.replace(/[&<>"']/g, (character) => XML_ENTITIES[character] ?? character);

// Google supports image:loc; image:title and the other descriptive tags are deprecated
const imageElements = (src: string) => ["<image:image>", `<image:loc>${escapeXml(src)}</image:loc>`, "</image:image>"];

// Fixed entries come from the Discovery entry projections; experience entries carry their own screenshots
const FIXED_SITEMAP_ENTRIES: ReadonlyArray<SitemapEntry> = pipe(
  DISCOVERY_ENTRIES.pages,
  Array.appendAll(DISCOVERY_ENTRIES.documents),
  Array.map(({ canonical }) => ({ canonical, images: [] }))
);

const urlElement = ({ canonical, images }: SitemapEntry) => ["<url>", `<loc>${escapeXml(canonical)}</loc>`, ...Array.flatMap(images, imageElements), "</url>"];

// Shares the path codec and Image facts with HTML and Twins without translating unused titles
export const buildSitemapXml = (experiences: ExperienceList) => {
  const experienceEntries: ReadonlyArray<SitemapEntry> = Array.map(experiences, (experience) => ({
    canonical: experiencePageAddress(experience.slug).canonical,
    images: Array.map(experienceScreenshots(experience.imageName), ({ src }) => src),
  }));

  // Every source entry is public; static entries win canonical collisions
  const entries = pipe(
    FIXED_SITEMAP_ENTRIES,
    Array.appendAll(experienceEntries),
    Array.dedupeWith((left, right) => left.canonical === right.canonical)
  );

  return Array.join(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
      ...Array.flatMap(entries, urlElement),
      "</urlset>",
    ],
    "\n"
  );
};

// The document's own unavailable fallback body, owned beside the builder rather than the response envelope
export const SITEMAP_UNAVAILABLE_XML = '<?xml version="1.0" encoding="UTF-8"?><error>Sitemap is temporarily unavailable.</error>';
