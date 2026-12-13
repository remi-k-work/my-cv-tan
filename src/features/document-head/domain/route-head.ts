// services, features, and other libraries
import { canonicalLink } from "@/domain/links";
import { identityMeta, pageHead } from "./page-head";

// types
import type { LinkTag } from "@/domain/links";
import type { Localizer } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { RouteMatchState } from "./route-matches";
import type { MetaTag, PageHead } from "./page-head";
import type { PageAddressFor, PageContent, PageHeadInput } from "./page-content";

// A known Page carries the address its own Page content owns; only an unavailable Page needs a route-supplied address
export type RouteHeadSpec = { readonly page: PageHeadInput } | { readonly page: null | undefined; readonly address: PageAddress };

export interface RouteHeadInput<Content extends PageContent> {
  readonly page: Content | null | undefined;
  readonly address: PageAddressFor<Content>;
  readonly state: RouteMatchState;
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
  ...SOCIAL_LINKS.map((href): LinkTag => ({ rel: "me", href })),
  AI_INDEX_LINK,
];

const NOT_FOUND_ROUTE_HEAD: PageHead = { meta: [], links: [] };

// DocumentHead retains one projection per resolved localizer; immutable metadata is built lazily and shared by its requests
export const localizedHeads = (localizer: Localizer) => {
  const { translate } = localizer;
  let defaultRoot: PageHead | undefined;
  let notFoundRoot: PageHead | undefined;
  let unavailableMeta: ReadonlyArray<MetaTag> | undefined;
  const contactKey = {};
  const pageHeads = new WeakMap<object, { readonly canonical: string; readonly twinUrl: string; readonly head: PageHead }>();

  const buildRoot = (copy: { readonly title: string; readonly description: string }): PageHead => ({
    meta: [...SHELL_META, ...identityMeta(translate(copy.title), translate(copy.description), NOINDEX_FOLLOW)],
    links: ROOT_LINKS,
  });

  // The root head publishes the conservative directive; a leaf must explicitly replace it before its page can be indexed
  const root = ({ notFound }: RouteMatchState): PageHead => {
    if (notFound) return (notFoundRoot ??= buildRoot(NOT_FOUND_COPY));
    return (defaultRoot ??= buildRoot({ title: HOME_TITLE, description: SITE_DESCRIPTION }));
  };

  // An unavailable page retains its request-specific canonical while sharing localized fallback metadata
  const unavailable = (canonical: string): PageHead => ({
    meta: (unavailableMeta ??= identityMeta(translate(UNAVAILABLE_COPY.title), translate(UNAVAILABLE_COPY.description), NOINDEX_FOLLOW)),
    links: [canonicalLink(canonical)],
  });

  // Loaded collections and Experience records are stable runtime data; weak keys retain each graph only while its content is live
  const indexable = (input: PageHeadInput): PageHead => {
    const key =
      input.type === "overview"
        ? input.experienceList
        : input.type === "education"
          ? input.educationList
          : input.type === "experience"
            ? input.experience
            : contactKey;
    const cached = pageHeads.get(key);
    if (cached?.canonical === input.address.canonical && cached.twinUrl === input.address.twinUrl) return cached.head;

    const head = pageHead(input, localizer);
    pageHeads.set(key, { canonical: input.address.canonical, twinUrl: input.address.twinUrl, head });
    return head;
  };

  const route = (spec: RouteHeadSpec, state: RouteMatchState): PageHead => {
    if (state.notFound) return NOT_FOUND_ROUTE_HEAD;
    if (spec.page === null || spec.page === undefined) return unavailable(spec.address.canonical);
    if (state.robots === NOINDEX_FOLLOW) return unavailable(spec.page.address.canonical);

    return indexable(spec.page);
  };

  return { root, route } as const;
};
