// services, features, and other libraries
import { Array, Option, Record, String, pipe } from "effect";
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
// The per-match callbacks are a platform boundary: String.replace substitutes fixed text and cannot model them
const escapeXml = (value: string) =>
  String.toWellFormed(value)
    .replace(URL_CONTROL_CHARACTERS, (character) => encodeURIComponent(character))
    .replace(/[&<>]/g, (character) =>
      pipe(
        Record.get(XML_ENTITIES, character),
        Option.getOrElse(() => character)
      )
    );

// Google supports image:loc; image:title and the other descriptive tags are deprecated
const imageElements = (src: string) => ["<image:image>", `<image:loc>${escapeXml(src)}</image:loc>`, "</image:image>"];
const urlElements = (canonical: string, images: ReadonlyArray<string> = []) => [
  "<url>",
  `<loc>${escapeXml(canonical)}</loc>`,
  ...Array.flatMap(images, imageElements),
  "</url>",
];
const urlSet = (elements: ReadonlyArray<string>) => Array.join([XML_DECLARATION, URLSET_OPEN, ...elements, "</urlset>"], "\n");

export const buildSitemapXml = ({ pages, documents, experiences }: DiscoveryProjection) =>
  urlSet([
    ...Array.flatMap(pages, ({ canonical }) => urlElements(canonical)),
    ...Array.flatMap(documents, ({ canonical }) => urlElements(canonical)),
    // Only the sitemap needs every screenshot; Twins and the AI index never pay for this projection
    ...Array.flatMap(experiences, ({ address, experience }) => urlElements(address.canonical, experienceScreenshotUrls(experience.imageName))),
  ]);

// A 503 remains a parseable sitemap without advertising placeholder URLs
export const SITEMAP_UNAVAILABLE_XML = urlSet([]);
