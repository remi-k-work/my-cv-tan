// services, features, and other libraries
import { Array, String, flow } from "effect";

// constants
import { ROBOTS_DISALLOW_PATHS, XML_ENTITIES, XML_INVALID_CHARACTERS, XML_SPECIAL_CHARACTERS } from "./constants";

// Shared crawl policy predicate so robots.txt and sitemap.xml can never disagree on disallowed paths
export const isCrawlablePath = (path: string): boolean => Array.every(ROBOTS_DISALLOW_PATHS, (prefix) => !String.startsWith(prefix)(path));

const replaceXmlEntities = (value: string) => value.replace(XML_SPECIAL_CHARACTERS, (character) => XML_ENTITIES[character] ?? character);

// XML 1.0 cannot represent these controls or lone surrogates, even as entity references
export const escapeXml = flow(String.replace(XML_INVALID_CHARACTERS, ""), replaceXmlEntities);
