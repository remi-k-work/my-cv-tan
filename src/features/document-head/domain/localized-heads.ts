// services, features, and other libraries
import { Array, Option, pipe } from "effect";
import { canonicalLink } from "@/domain/links";
import { identityMeta, indexablePageHead } from "./page-head";

// types
import type { LinkTag } from "@/domain/links";
import type { Localizer } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { RouteMatchState } from "./route-matches";
import type { MetaTag, PageHead } from "./page-head";
import type { PageContent, RouteHeadInput } from "./page-content";
import type { ExperienceList } from "@/features/experience/domain/models";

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

const pageHeadCacheKey = (page: PageContent, address: PageAddress): object => {
  switch (page.type) {
    case "overview":
      return page.portfolio;
    case "education":
      return page.educationList;
    case "experience":
      return page.experience;
    case "contact":
      return address;
  }
};

interface CachedPageHead {
  readonly canonical: string;
  readonly twinUrl: string;
  readonly overviewEmployment: ExperienceList | undefined;
  readonly head: PageHead;
}

// DocumentHead retains one projection per resolved localizer; immutable metadata is built lazily and shared by its requests
export const localizedHeads = (localizer: Localizer) => {
  const { translate } = localizer;
  let defaultRoot: PageHead | undefined;
  let notFoundRoot: PageHead | undefined;
  let unavailableMeta: ReadonlyArray<MetaTag> | undefined;
  const pageHeads = new WeakMap<object, CachedPageHead>();

  const buildRoot = (copy: { readonly title: string; readonly description: string }): PageHead => ({
    meta: [...SHELL_META, ...identityMeta(translate(copy.title), translate(copy.description), NOINDEX_FOLLOW)],
    links: ROOT_LINKS,
  });

  // The root head publishes the conservative directive; a leaf must explicitly replace it before its page can be indexed
  const root = ({ notFound }: RouteMatchState): PageHead => {
    if (notFound) {
      return Option.fromNullishOr(notFoundRoot).pipe(
        Option.getOrElse(() => {
          notFoundRoot = buildRoot(NOT_FOUND_COPY);
          return notFoundRoot;
        })
      );
    }
    return Option.fromNullishOr(defaultRoot).pipe(
      Option.getOrElse(() => {
        defaultRoot = buildRoot({ title: HOME_TITLE, description: SITE_DESCRIPTION });
        return defaultRoot;
      })
    );
  };

  // Only localized copy is reusable: dynamic route addresses are fresh objects and must not be retained
  const unavailable = (address: PageAddress): PageHead => ({
    meta: Option.fromNullishOr(unavailableMeta).pipe(
      Option.getOrElse(() => {
        const meta = identityMeta(translate(UNAVAILABLE_COPY.title), translate(UNAVAILABLE_COPY.description), NOINDEX_FOLLOW);
        unavailableMeta = meta;
        return meta;
      })
    ),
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

          // Weak keys retain each graph only while its loaded content or fixed route address is live
          const key = pageHeadCacheKey(content, address);
          const overviewEmployment = content.type === "overview" ? content.employment : undefined;
          const cached = pipe(
            Option.fromNullishOr(pageHeads.get(key)),
            Option.filter(
              (entry) => entry.canonical === address.canonical && entry.twinUrl === address.twinUrl && entry.overviewEmployment === overviewEmployment
            )
          );

          return pipe(
            cached,
            Option.match({
              onNone: () => {
                // The portfolio weak key and employment identity together invalidate either changed overview group
                // Allocate the paired input only on a miss; the generic route seam preserves the content/address relationship
                const head = indexablePageHead<Content>(localizer, { ...content, address });
                pageHeads.set(key, { canonical: address.canonical, twinUrl: address.twinUrl, overviewEmployment, head });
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
