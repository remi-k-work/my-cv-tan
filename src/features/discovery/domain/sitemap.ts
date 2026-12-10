// services, features, and other libraries
import { Array, pipe } from "effect";
import { isCrawlablePath } from "./discovery";
import { experienceScreenshots } from "@/features/experience/domain/images";
import { experiencePageAddress } from "@/features/experience/domain/page-projection";

// types
import type { ExperienceList } from "@/features/experience/domain/models";

interface SitemapEntry {
  readonly path: string;
  readonly canonical: string;
  readonly images: ReadonlyArray<string>;
}

// constants
import { DISCOVERY_ENTRIES } from "./discovery";

const XML_ENTITIES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

// Fixed paths contain no XML syntax; schema-authored slugs and image names are URL-encoded first
const escapeXml = (value: string) => value.replace(/[&<>"']/g, (character) => XML_ENTITIES[character] ?? character);

// Google supports image:loc; image:title and the other descriptive tags are deprecated
const imageElements = (src: string) => ["  <image:image>", `    <image:loc>${escapeXml(src)}</image:loc>`, "  </image:image>"];

// Fixed entries come from the Discovery entry projections; experience entries carry their own screenshots
const FIXED_SITEMAP_ENTRIES: ReadonlyArray<SitemapEntry> = pipe(
  DISCOVERY_ENTRIES.pages,
  Array.appendAll(DISCOVERY_ENTRIES.documents),
  Array.map(({ path, canonical }) => ({ path, canonical, images: [] }))
);

const urlElement = ({ canonical, images }: SitemapEntry) => [
  "<url>",
  `  <loc>${escapeXml(canonical)}</loc>`,
  ...Array.flatMap(images, imageElements),
  "</url>",
];

// Shares the path codec and Image facts with HTML and Twins without translating unused titles
export const buildSitemapXml = (experiences: ExperienceList) => {
  const experienceEntries: ReadonlyArray<SitemapEntry> = Array.map(experiences, (experience) => {
    const { path, canonical } = experiencePageAddress(experience.slug);
    return { path, canonical, images: Array.map(experienceScreenshots(experience.imageName), ({ src }) => src) };
  });

  // Static entries win collisions, and disallowed paths are excluded using the same policy as robots.txt
  const entries = pipe(
    FIXED_SITEMAP_ENTRIES,
    Array.appendAll(experienceEntries),
    Array.filter(({ path }) => isCrawlablePath(path)),
    Array.dedupeWith((left, right) => left.path === right.path)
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
