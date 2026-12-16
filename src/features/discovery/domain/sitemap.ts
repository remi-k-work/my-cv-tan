// services, features, and other libraries
import { experienceScreenshotUrls } from "@/features/experience/domain/images";

// types
import type { DiscoveryCatalog } from "./catalog";

// constants
const XML_ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" } as const;
const XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>';
const URLSET_OPEN = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">';

// Canonical paths and image names are URL-encoded by their shared projections before XML escaping
const escapeXml = (value: string) => value.replace(/[&<>"']/g, (character) => XML_ENTITIES[character as keyof typeof XML_ENTITIES]);

// Google supports image:loc; image:title and the other descriptive tags are deprecated
const appendUrl = (elements: string[], canonical: string, images: ReadonlyArray<string> = []) => {
  elements.push("<url>", `<loc>${escapeXml(canonical)}</loc>`);
  for (const src of images) elements.push("<image:image>", `<image:loc>${escapeXml(src)}</image:loc>`, "</image:image>");
  elements.push("</url>");
};
const urlSet = (elements: ReadonlyArray<string>) => [XML_DECLARATION, URLSET_OPEN, ...elements, "</urlset>"].join("\n");

export const buildSitemapXml = ({ pages, documents, experiences }: DiscoveryCatalog) => {
  const elements: string[] = [];
  for (const { canonical } of pages) appendUrl(elements, canonical);
  for (const { canonical } of documents) appendUrl(elements, canonical);
  // Only the sitemap needs every screenshot; Twins and the AI index never pay for this projection
  for (const { address, experience } of experiences) appendUrl(elements, address.canonical, experienceScreenshotUrls(experience.imageName));

  return urlSet(elements);
};

// A 503 remains a parseable sitemap without advertising placeholder URLs
export const SITEMAP_UNAVAILABLE_XML = urlSet([]);
