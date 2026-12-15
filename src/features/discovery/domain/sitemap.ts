// services, features, and other libraries
import { Array } from "effect";
import { experienceScreenshots } from "@/features/experience/domain/images";

// types
import type { DiscoveryCatalog } from "./catalog";

// constants
const XML_ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" } as const;
const XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>';
const URLSET_OPEN = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">';

// Canonical paths and image names are URL-encoded by their shared projections before XML escaping
const escapeXml = (value: string) => value.replace(/[&<>"']/g, (character) => XML_ENTITIES[character as keyof typeof XML_ENTITIES]);

// Google supports image:loc; image:title and the other descriptive tags are deprecated
const imageElements = (src: string) => ["<image:image>", `<image:loc>${escapeXml(src)}</image:loc>`, "</image:image>"];
const urlElement = (canonical: string, images: ReadonlyArray<string> = []) => [
  "<url>",
  `<loc>${escapeXml(canonical)}</loc>`,
  ...Array.flatMap(images, imageElements),
  "</url>",
];
const urlSet = (elements: ReadonlyArray<string>) => Array.join([XML_DECLARATION, URLSET_OPEN, ...elements, "</urlset>"], "\n");

export const buildSitemapXml = ({ pages, documents, experiences }: DiscoveryCatalog) =>
  urlSet([
    ...Array.flatMap(pages, ({ canonical }) => urlElement(canonical)),
    ...Array.flatMap(documents, ({ canonical }) => urlElement(canonical)),
    // Only the sitemap needs every screenshot; Twins and the AI index never pay for this projection
    ...Array.flatMap(experiences, ({ canonical, experience }) =>
      urlElement(
        canonical,
        Array.map(experienceScreenshots(experience.imageName), ({ src }) => src)
      )
    ),
  ]);

// A 503 remains a parseable sitemap without advertising placeholder URLs
export const SITEMAP_UNAVAILABLE_XML = urlSet([]);
