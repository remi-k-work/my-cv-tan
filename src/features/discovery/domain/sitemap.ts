// services, features, and other libraries
import { Array, Option, String, flow, pipe } from "effect";
import { discoveryEntries, isPageEntry } from "./helpers";
import { isCrawlablePath } from "./robots";
import { experienceIdentity, experienceScreenshot } from "@/features/experience/domain/page-identity";
import { absoluteUrl } from "@/domain/urls";

// types
import type { ExperienceList } from "@/features/experience/domain/models";
import type { ImageFacts } from "@/domain/models";

// constants
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { GLOBAL_SOCIAL_IMAGE } from "@/domain/site";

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
export const escapeXml = flow(String.replace(XML_INVALID_CHARACTERS, ""), replaceXmlEntities);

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

// Reuses each page's SEO identity so sitemap URLs and image metadata cannot drift from HTML or Twins
export const buildSitemapXml = (experiences: ExperienceList) => {
  const experienceEntries = Array.map(experiences, (experience) => {
    const identity = experienceIdentity(experience, SOURCE_LOCALIZER);

    return {
      path: identity.path,
      loc: identity.canonical,
      images: experienceImages(identity.title, experienceScreenshot(experience.imageName)),
    };
  });

  // Static entries win collisions, and disallowed paths are excluded using the same policy as robots.txt
  const entries = pipe(
    discoveryEntries(SOURCE_LOCALIZER),
    Array.map((entry) =>
      isPageEntry(entry)
        ? { path: entry.path, loc: entry.canonical, images: imageElements(entry.title, GLOBAL_SOCIAL_IMAGE.src) }
        : { path: entry.path, loc: absoluteUrl(entry.path), images: Array.empty<string>() }
    ),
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
