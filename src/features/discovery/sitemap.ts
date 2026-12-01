// services, features, and other libraries
import { Array, Option, String, flow, pipe } from "effect";
import { isCrawlablePath } from "./robots";
import { experienceScreenshot, experienceSourceIdentity } from "@/features/experience/domain/seo";
import { absoluteUrl } from "@/domain/urls";

// types
import type { ExperienceList } from "@/features/experience/domain/models";
import type { ImageFacts } from "@/domain/models";

// constants
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/public-documents";
import { STATIC_PAGE_PATHS, sourceStaticPage } from "@/domain/pages";
import { GLOBAL_SOCIAL_IMAGE } from "@/domain/site";

// The five characters XML reserves, mapped to their entity references; a plain Map keeps the lookup
// a direct `get ?? character` instead of a HashMap + Option round-trip
const XML_ENTITIES = new Map([
  ["&", "&amp;"],
  ["<", "&lt;"],
  [">", "&gt;"],
  ['"', "&quot;"],
  ["'", "&apos;"],
]);

// oxlint-disable-next-line no-control-regex -- the ranges are the XML 1.0 character production, not accidental control characters
const XML_INVALID_CHARACTERS = /[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;
const XML_SPECIAL_CHARACTERS = /[&<>"']/g;

const replaceXmlEntities = (value: string) => value.replace(XML_SPECIAL_CHARACTERS, (character) => XML_ENTITIES.get(character) ?? character);

// XML 1.0 cannot represent these controls or lone surrogates, even as entity references
const escapeXml = flow(String.replace(XML_INVALID_CHARACTERS, ""), replaceXmlEntities);

const imageElements = (title: string, src: string) => [
  "  <image:image>",
  `    <image:loc>${escapeXml(src)}</image:loc>`,
  `    <image:title>${escapeXml(title)}</image:title>`,
  "  </image:image>",
];

const experienceImages = (title: string, screenshot: Option.Option<ImageFacts>) =>
  pipe(
    screenshot,
    Option.map(({ src }) => imageElements(title, src)),
    Option.getOrElse(Array.empty<string>)
  );

// The catalogue half of the sitemap is immutable: re-deriving the same page identities and image
// elements for every request only repeats work, so it is built once at module load
const CATALOGUE_ENTRIES = [
  ...Array.map(STATIC_PAGE_PATHS, (path) => {
    const { canonical: loc, title } = sourceStaticPage(path);
    return {
      path,
      loc,
      // Resolve the same page identity as HTML and Markdown before projecting its verified image
      images: imageElements(title, GLOBAL_SOCIAL_IMAGE.src),
    };
  }),
  ...pipe(
    DOWNLOADABLE_DOCUMENTS,
    Array.map(({ path }) => ({ path, loc: absoluteUrl(path), images: Array.empty<string>() }))
  ),
];

// Reuses each page's SEO identity so sitemap URLs and image metadata cannot drift from HTML or Markdown
export const buildSitemapXml = (experiences: ExperienceList) => {
  const experienceEntries = Array.map(experiences, (experience) => {
    const identity = experienceSourceIdentity(experience);
    return {
      path: identity.path,
      loc: identity.canonical,
      images: experienceImages(identity.title, experienceScreenshot(experience.imageName)),
    };
  });

  // Catalogue entries win collisions, and disallowed paths are excluded using the same policy as robots.txt
  const entries = pipe(
    CATALOGUE_ENTRIES,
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
