// services, features, and other libraries
import type { LinkTag } from "@/domain/links";

const quoteParam = (value: string) => value.replaceAll(/["\\]/g, "\\$&");
const parameter = (key: string, value: string | undefined) => (value === undefined ? undefined : `${key}="${quoteParam(value)}"`);

// Serializes one link tag in RFC 8288 parameter order: rel, type, title
const linkHeader = ({ href, rel, type, title }: LinkTag) =>
  `<${href}>; ${[parameter("rel", rel), parameter("type", type), parameter("title", title)].filter((value) => value !== undefined).join("; ")}`;

export const joinLinkHeader = (links: ReadonlyArray<LinkTag>) => links.map(linkHeader).join(", ");
