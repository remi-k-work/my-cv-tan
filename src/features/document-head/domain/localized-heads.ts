// services, features, and other libraries
import { Array, Equal, HashMap, Option, pipe } from "effect";
import { canonicalLink } from "@/domain/links";
import { identityMeta } from "@/domain/page-head";
import { indexablePageHead } from "./page-head";

// types
import type { LinkTag } from "@/domain/links";
import type { Localizer } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { MetaTag, PageHead } from "@/domain/page-head";
import type { RouteMatchState } from "./route-matches";
import type { PageContent, RouteHeadInput } from "./page-content";

interface PageHeadCacheKey {
  readonly type: PageContent["type"];
  readonly canonical: string;
  readonly twinUrl: string;
}

interface CachedPageHead {
  readonly content: PageContent;
  readonly head: PageHead;
}

// constants
import { AI_INDEX_LINK, SITEMAP_URL } from "@/domain/links";
import { AVATAR, HOME_TITLE, NOT_FOUND_COPY, SITE_DESCRIPTION, SITE_NAME, SOCIAL_LINKS, UNAVAILABLE_COPY } from "@/domain/site";
import { NOINDEX_FOLLOW } from "@/domain/indexing";

const SHELL_META: ReadonlyArray<MetaTag> = [
  { charSet: "utf-8" },
  { name: "viewport", content: "width=device-width, initial-scale=1" },
  { name: "theme-color", content: "#1d2549" },
  { name: "author", content: SITE_NAME },
];

const ROOT_LINKS: ReadonlyArray<LinkTag> = [
  { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
  { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: AVATAR.src },
  { rel: "sitemap", href: SITEMAP_URL },
  ...Array.map(SOCIAL_LINKS, (href): LinkTag => ({ rel: "me", href })),
  AI_INDEX_LINK,
];

const NOT_FOUND_ROUTE_HEAD: PageHead = { meta: [], links: [] };

// DocumentHead retains one projection per resolved localizer; immutable metadata is built lazily and shared by its requests
export const localizedHeads = (localizer: Localizer) => {
  const { translate } = localizer;
  let defaultRoot: PageHead | undefined;
  let notFoundRoot: PageHead | undefined;
  let unavailableMeta: ReadonlyArray<MetaTag> | undefined;
  let pageHeads = HashMap.empty<PageHeadCacheKey, CachedPageHead>();

  const buildRoot = (copy: { readonly title: string; readonly description: string }): PageHead => ({
    meta: [...SHELL_META, ...identityMeta(translate(copy.title), translate(copy.description), NOINDEX_FOLLOW)],
    links: ROOT_LINKS,
  });

  // The root head publishes the conservative directive; a leaf must explicitly replace it before its page can be indexed
  const root = ({ notFound }: RouteMatchState): PageHead =>
    notFound ? (notFoundRoot ??= buildRoot(NOT_FOUND_COPY)) : (defaultRoot ??= buildRoot({ title: HOME_TITLE, description: SITE_DESCRIPTION }));

  // Only localized copy is reusable: dynamic route addresses are fresh objects and must not be retained
  const unavailable = (address: PageAddress): PageHead => ({
    meta: (unavailableMeta ??= identityMeta(translate(UNAVAILABLE_COPY.title), translate(UNAVAILABLE_COPY.description), NOINDEX_FOLLOW)),
    links: [canonicalLink(address.canonical)],
  });

  const route = <Content extends PageContent>({ page, address, state }: RouteHeadInput<Content> & { readonly state: RouteMatchState }): PageHead => {
    if (state.notFound) return NOT_FOUND_ROUTE_HEAD;

    // Routes deliver possibly unavailable content; only present, indexable content may publish a page head
    return pipe(
      Option.fromNullishOr(page),
      Option.match({
        onNone: () => unavailable(address),
        onSome: (content) => {
          if (!state.indexable) return unavailable(address);

          const key: PageHeadCacheKey = { type: content.type, canonical: address.canonical, twinUrl: address.twinUrl };
          const cached = pipe(
            HashMap.get(pageHeads, key),
            Option.filter((entry) => Equal.equals(entry.content, content))
          );

          return pipe(
            cached,
            Option.match({
              onNone: () => {
                // Allocate the paired input only on a miss; the generic route seam preserves the content/address relationship
                const head = indexablePageHead<Content>(localizer, { ...content, address });
                pageHeads = HashMap.set(pageHeads, key, { content, head });
                return head;
              },
              onSome: (cached) => cached.head,
            })
          );
        },
      })
    );
  };

  return { root, route } as const;
};
