// services, features, and other libraries
import { canonicalLink } from "@/domain/links";
import { staticPageIdentity } from "@/domain/pages";
import { experiencePageIdentity } from "@/features/experience/domain/page-projection";
import { pageGraph } from "./page-graphs";
import { socialCardMeta } from "./social-card";

// types
import type { LinkTag } from "@/domain/links";
import type { Localizer } from "@/domain/models";
import type { PageHeadInput } from "./page-content";
import type { JsonLdObject } from "./page-graphs";
import type { RobotsDirective } from "@/domain/indexing";

export type MetaTag =
  | { readonly charSet: "utf-8" }
  | { readonly title: string }
  | { readonly name: string; readonly content: string }
  | { readonly property: string; readonly content: string }
  | { readonly "script:ld+json": JsonLdObject };

// Flat head elements consumed by TanStack Router route head() functions
export interface PageHead {
  readonly meta: ReadonlyArray<MetaTag>;
  readonly links: ReadonlyArray<LinkTag>;
}

// constants
import { MARKDOWN_MEDIA_TYPE } from "@/domain/links";
import { INDEXABLE_ROBOTS } from "@/domain/indexing";
import { BRANDED_TITLE } from "@/domain/site";

// Every HTML page advertises the single English Twin, whatever language the page serves
// hreflang belongs on distinct localized HTML URLs, not on this alternate media type
const twinLink = (href: string): LinkTag => ({ rel: "alternate", type: MARKDOWN_MEDIA_TYPE, href });

// The three identity tags every head publishes; only the robots directive differs between the root, fallback and indexable heads
export const identityMeta = (title: string, description: string, robots: RobotsDirective): ReadonlyArray<MetaTag> => [
  { title: BRANDED_TITLE(title) },
  { name: "description", content: description },
  { name: "robots", content: robots },
];

export const pageHead = (input: PageHeadInput, localizer: Localizer): PageHead => {
  // The pair narrows the Page content and the Page address together, so the static arm reads its own path literal
  const identity =
    input.type === "experience" ? experiencePageIdentity(input.address, input.experience, localizer) : staticPageIdentity(input.address, localizer);

  return {
    meta: [
      ...identityMeta(identity.title, identity.description, INDEXABLE_ROBOTS),
      ...socialCardMeta(input, identity, localizer),
      {
        "script:ld+json": pageGraph({ ...localizer, ...identity }, input),
      },
    ],
    links: [canonicalLink(input.address.canonical), twinLink(input.address.twinUrl)],
  };
};
