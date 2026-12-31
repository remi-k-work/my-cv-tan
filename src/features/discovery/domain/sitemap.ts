// services, features, and other libraries
import { Array, Effect, Record, Stream } from "effect";
import { Xml } from "effect/encoding";
import { experienceScreenshotUrls } from "@/features/experience/domain/images";

// types
import type { DiscoveryProjection } from "./catalog";

// constants
const XML_DECLARATION: Xml.Event = { _tag: "Declaration", version: "1.0", encoding: "UTF-8" };
const URL_SET_ATTRIBUTES = {
  xmlns: "http://www.sitemaps.org/schemas/sitemap/0.9",
  "xmlns:image": "http://www.google.com/schemas/sitemap-image/1.1",
};

const element = (name: string, children: ReadonlyArray<Xml.Element | string>, attributes: Record.ReadonlyRecord<string, string> = {}): Xml.Element => ({
  name,
  attributes,
  children,
});

// Google supports image:loc; image:title and the other descriptive tags are deprecated
const imageElement = (src: string) => element("image:image", [element("image:loc", [src])]);
const urlElement = (canonical: string, images: ReadonlyArray<string> = []) => element("url", [element("loc", [canonical]), ...Array.map(images, imageElement)]);
const urlSet = (urls: ReadonlyArray<Xml.Element>) =>
  Effect.runSync(
    Stream.fromIterable([XML_DECLARATION, ...Xml.toEvents(element("urlset", urls, URL_SET_ATTRIBUTES))]).pipe(
      Stream.pipeThroughChannel(Xml.encodeString()),
      Stream.mkString
    )
  );

export const buildSitemapXml = ({ pages, documents, experiences }: DiscoveryProjection) =>
  urlSet([
    ...Array.map(pages, ({ canonical }) => urlElement(canonical)),
    ...Array.map(documents, ({ canonical }) => urlElement(canonical)),
    // Only the sitemap needs every screenshot; Twins and the AI index never pay for this projection
    ...Array.map(experiences, ({ address, experience }) => urlElement(address.canonical, experienceScreenshotUrls(experience.imageName))),
  ]);

// A 503 remains a parseable sitemap without advertising placeholder URLs
export const SITEMAP_UNAVAILABLE_XML = urlSet([]);
