// services, features, and other libraries
import { Array, String, flow, pipe } from "effect";
import { isCrawlablePath } from "./robots";
import { experiencePageReference, experienceScreenshots } from "@/features/experience/domain/page-identity";
import { absoluteUrl } from "@/domain/urls";

// types
import type { ExperienceList } from "@/features/experience/domain/models";

interface SitemapEntry {
  readonly path: string;
  readonly loc: string;
  readonly images: ReadonlyArray<string>;
}

// constants
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { STATIC_PAGE_PATHS } from "@/domain/pages";

const XML_ENTITIES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

// oxlint-disable-next-line no-control-regex -- the ranges are the XML 1.0 character production, not accidental control characters
const XML_INVALID_CHARACTERS = /[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;
const XML_SPECIAL_CHARACTERS = /[&<>"']/g;

const replaceXmlEntities = (value: string) => value.replace(XML_SPECIAL_CHARACTERS, (character) => XML_ENTITIES[character] ?? character);

// XML 1.0 cannot represent these controls or lone surrogates, even as entity references
const escapeXml = flow(String.replace(XML_INVALID_CHARACTERS, ""), replaceXmlEntities);

// Google supports image:loc; image:title and the other descriptive tags are deprecated
const imageElements = (src: string) => ["  <image:image>", `    <image:loc>${escapeXml(src)}</image:loc>`, "  </image:image>"];

const sitemapEntry = (path: string, images: ReadonlyArray<string> = []): SitemapEntry => ({ path, loc: absoluteUrl(path), images });
const FIXED_SITEMAP_ENTRIES = [...STATIC_PAGE_PATHS, ...DOWNLOADABLE_DOCUMENTS.map(({ path }) => path)].map((path) => sitemapEntry(path));

// Reuses each Page identity so sitemap URLs and Image facts cannot drift from HTML or Twins
export const buildSitemapXml = (experiences: ExperienceList) => {
  const experienceEntries = Array.map(experiences, (experience) => {
    const reference = experiencePageReference(experience, SOURCE_LOCALIZER);

    return sitemapEntry(
      reference.path,
      Array.flatMap(experienceScreenshots(experience.imageName), ({ src }) => imageElements(src))
    );
  });

  // Static entries win collisions, and disallowed paths are excluded using the same policy as robots.txt
  const entries = pipe(
    FIXED_SITEMAP_ENTRIES,
    Array.appendAll(experienceEntries),
    Array.filter(({ path }) => isCrawlablePath(path)),
    Array.dedupeWith((left, right) => left.loc === right.loc)
  );

  const urlElement = ({ loc, images }: (typeof entries)[number]) => ["<url>", `  <loc>${escapeXml(loc)}</loc>`, ...images, "</url>"];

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
