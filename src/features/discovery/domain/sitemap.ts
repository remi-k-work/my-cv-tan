// services, features, and other libraries
import { Array, pipe } from "effect";
import { isCrawlablePath } from "./crawl-policy";
import { experienceScreenshots } from "@/features/experience/domain/images";
import { experiencePageAddress } from "@/features/experience/domain/page-identity";
import { absoluteUrl } from "@/domain/urls";
import { staticPageAddress } from "@/domain/pages";

// types
import type { PageAddress } from "@/domain/page-addresses";
import type { ExperienceList } from "@/features/experience/domain/models";

interface SitemapEntry {
  readonly path: string;
  readonly loc: string;
  readonly images: ReadonlyArray<string>;
}

// constants
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { STATIC_PAGE_PATHS } from "@/domain/pages";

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

// Page families own their address facts; Downloadable documents have no Twin, so they pair their own path and URL
const sitemapEntry = ({ path, canonical }: Pick<PageAddress<string>, "path" | "canonical">, images: ReadonlyArray<string> = []): SitemapEntry => ({
  path,
  loc: canonical,
  images,
});
const FIXED_SITEMAP_ENTRIES = [
  ...Array.map(STATIC_PAGE_PATHS, (path) => sitemapEntry(staticPageAddress(path))),
  ...Array.map(DOWNLOADABLE_DOCUMENTS, ({ path }) => sitemapEntry({ path, canonical: absoluteUrl(path) })),
];

// Shares the path codec and Image facts with HTML and Twins without translating unused titles
export const buildSitemapXml = (experiences: ExperienceList) => {
  const experienceEntries = Array.map(experiences, (experience) =>
    sitemapEntry(
      experiencePageAddress(experience.slug),
      experienceScreenshots(experience.imageName).map(({ src }) => src)
    )
  );

  // Static entries win collisions, and disallowed paths are excluded using the same policy as robots.txt
  const entries = pipe(
    FIXED_SITEMAP_ENTRIES,
    Array.appendAll(experienceEntries),
    Array.filter(({ path }) => isCrawlablePath(path)),
    Array.dedupeWith((left, right) => left.path === right.path)
  );

  const urlElement = ({ loc, images }: SitemapEntry) => ["<url>", `  <loc>${escapeXml(loc)}</loc>`, ...Array.flatMap(images, imageElements), "</url>"];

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
