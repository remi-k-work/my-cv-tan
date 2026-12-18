// services, features, and other libraries
import { Record } from "effect";
import { experienceScreenshotUrls } from "@/features/experience/domain/images";

// types
import type { DiscoveryProjection } from "./catalog";

// constants
const XML_ENTITIES: Record.ReadonlyRecord<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;" };
const XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>';
const URLSET_OPEN = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">';

// URL locations cannot carry raw C0 controls, including tab, LF and CR that XML itself permits
// eslint-disable-next-line no-control-regex
const URL_CONTROL_CHARACTERS = /[\u0000-\u001F]/g;

// Shared projections normally encode locations first; keep direct inputs XML-safe and raw URL controls percent-encoded
const escapeXml = (value: string) =>
  value
    .toWellFormed()
    .replace(URL_CONTROL_CHARACTERS, (character) => encodeURIComponent(character))
    .replace(/[&<>]/g, (character) => XML_ENTITIES[character] ?? character);

// Google supports image:loc; image:title and the other descriptive tags are deprecated
const appendUrl = (elements: string[], canonical: string, images: ReadonlyArray<string> = []) => {
  elements.push("<url>", `<loc>${escapeXml(canonical)}</loc>`);
  for (const src of images) elements.push("<image:image>", `<image:loc>${escapeXml(src)}</image:loc>`, "</image:image>");
  elements.push("</url>");
};
const urlSet = (elements: ReadonlyArray<string>) => [XML_DECLARATION, URLSET_OPEN, ...elements, "</urlset>"].join("\n");

export const buildSitemapXml = ({ pages, documents, experiences }: DiscoveryProjection) => {
  const elements: string[] = [];
  for (const { canonical } of pages) appendUrl(elements, canonical);
  for (const { canonical } of documents) appendUrl(elements, canonical);
  // Only the sitemap needs every screenshot; Twins and the AI index never pay for this projection
  for (const { address, experience } of experiences) appendUrl(elements, address.canonical, experienceScreenshotUrls(experience.imageName));

  return urlSet(elements);
};

// A 503 remains a parseable sitemap without advertising placeholder URLs
export const SITEMAP_UNAVAILABLE_XML = urlSet([]);
