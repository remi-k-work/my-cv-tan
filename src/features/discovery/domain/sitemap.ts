// services, features, and other libraries
import { Array, Record } from "effect";
import { experienceScreenshots } from "@/features/experience/domain/images";

// types
import type { DiscoveryCatalog } from "./catalog";
type SitemapEntry = { readonly canonical: string; readonly images?: ReadonlyArray<string> };

const XML_ENTITIES: Record.ReadonlyRecord<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };
const XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>';
const URLSET_OPEN = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">';

// Canonical paths and image names are URL-encoded by their shared projections before XML escaping
const escapeXml = (value: string) => value.replace(/[&<>"']/g, (character) => XML_ENTITIES[character] ?? character);

// Google supports image:loc; image:title and the other descriptive tags are deprecated
const imageElements = (src: string) => ["<image:image>", `<image:loc>${escapeXml(src)}</image:loc>`, "</image:image>"];
const urlElement = ({ canonical, images = [] }: SitemapEntry) => [
  "<url>",
  `<loc>${escapeXml(canonical)}</loc>`,
  ...Array.flatMap(images, imageElements),
  "</url>",
];

export const buildSitemapXml = ({ pages, documents, experiences }: DiscoveryCatalog) =>
  Array.join(
    [
      XML_DECLARATION,
      URLSET_OPEN,
      ...Array.flatMap(pages, urlElement),
      ...Array.flatMap(documents, urlElement),
      // Only the sitemap needs every screenshot; Twins and the AI index never pay for this projection
      ...Array.flatMap(experiences, ({ canonical, experience }) =>
        urlElement({ canonical, images: Array.map(experienceScreenshots(experience.imageName), ({ src }) => src) })
      ),
      "</urlset>",
    ],
    "\n"
  );

// A 503 remains a parseable sitemap without advertising placeholder URLs
export const SITEMAP_UNAVAILABLE_XML = [XML_DECLARATION, URLSET_OPEN, "</urlset>"].join("\n");
