// services, features, and other libraries
import { Array, Record } from "effect";

// types
import type { DiscoveryCatalog } from "./catalog";
type SitemapEntry = { readonly canonical: string; readonly images?: ReadonlyArray<string> };

const XML_ENTITIES: Record.ReadonlyRecord<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };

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
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
      ...Array.flatMap([...pages, ...documents, ...experiences], urlElement),
      "</urlset>",
    ],
    "\n"
  );

export const SITEMAP_UNAVAILABLE_XML = '<?xml version="1.0" encoding="UTF-8"?><error>Sitemap is temporarily unavailable.</error>';
