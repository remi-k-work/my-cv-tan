// services, features, and other libraries
import { Array, Record } from "effect";
import { discoveryCatalog } from "./catalog";

// types
import type { ExperienceList } from "@/features/experience/domain/models";
type SitemapEntry = readonly [canonical: string, images: ReadonlyArray<string>];

const XML_ENTITIES: Record.ReadonlyRecord<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };

// Canonical paths and image names are URL-encoded by their shared projections before XML escaping
const escapeXml = (value: string) => value.replace(/[&<>"']/g, (character) => XML_ENTITIES[character] ?? character);

// Google supports image:loc; image:title and the other descriptive tags are deprecated
const imageElements = (src: string) => ["<image:image>", `<image:loc>${escapeXml(src)}</image:loc>`, "</image:image>"];
const urlElement = ([canonical, images]: SitemapEntry) => ["<url>", `<loc>${escapeXml(canonical)}</loc>`, ...Array.flatMap(images, imageElements), "</url>"];

// The Map preserves publication order, deduplicates in linear time, and lets static entries win canonical collisions
export const buildSitemapXml = (experienceList: ExperienceList) => {
  const { pages, documents, experiences } = discoveryCatalog(experienceList);
  const entries = new Map<string, ReadonlyArray<string>>(Array.map([...pages, ...documents], ({ canonical }) => [canonical, []]));

  for (const { canonical, images } of experiences) {
    if (!entries.has(canonical)) entries.set(canonical, images);
  }

  return Array.join(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
      ...Array.flatMap(Array.fromIterable(entries), urlElement),
      "</urlset>",
    ],
    "\n"
  );
};

export const SITEMAP_UNAVAILABLE_XML = '<?xml version="1.0" encoding="UTF-8"?><error>Sitemap is temporarily unavailable.</error>';
