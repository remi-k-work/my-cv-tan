// services, features, and other libraries
import { canonicalLink } from "@/domain/links";
import { identityMeta, pageHead } from "../domain/page-head";

// types
import type { LinkTag } from "@/domain/links";
import type { Localizer } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { RouteMatchState } from "../domain/route-matches";
import type { MetaTag, PageHead } from "../domain/page-head";
import type { PageAddressFor, PageContent, PageHeadInput } from "../domain/page-content";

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
  const buildPageHead = pageHead(localizer);
  let defaultRoot: PageHead | undefined;
  let notFoundRoot: PageHead | undefined;
  let unavailableMeta: ReadonlyArray<MetaTag> | undefined;
  const unavailableHeads = new WeakMap<object, PageHead>();
  const pageHeads = new WeakMap<object, { readonly canonical: string; readonly twinUrl: string; readonly head: PageHead }>();

  const buildRoot = (copy: { readonly title: string; readonly description: string }): PageHead => ({
    meta: [...SHELL_META, ...identityMeta(translate(copy.title), translate(copy.description), NOINDEX_FOLLOW)],
    links: ROOT_LINKS,
  });

  // The root head publishes the conservative directive; a leaf must explicitly replace it before its page can be indexed
  const root = ({ notFound }: RouteMatchState): PageHead =>
    notFound ? (notFoundRoot ??= buildRoot(NOT_FOUND_COPY)) : (defaultRoot ??= buildRoot({ title: HOME_TITLE, description: SITE_DESCRIPTION }));

  // Fixed route addresses share their fallback; dynamic addresses stay weakly held with their request
  const unavailable = (address: PageAddress): PageHead => {
    const cached = unavailableHeads.get(address);
    if (cached !== undefined) return cached;

    const head = {
      meta: (unavailableMeta ??= identityMeta(translate(UNAVAILABLE_COPY.title), translate(UNAVAILABLE_COPY.description), NOINDEX_FOLLOW)),
      links: [canonicalLink(address.canonical)],
    };
    unavailableHeads.set(address, head);
    return head;
  };

  // Weak keys retain each graph only while its loaded content or fixed route address is live
  const indexable = (input: PageHeadInput): PageHead => {
    const key =
      input.type === "contact"
        ? input.address
        : input.type === "overview"
          ? input.experienceList
          : input.type === "education"
            ? input.educationList
            : input.experience;
    const cached = pageHeads.get(key);
    if (cached?.canonical === input.address.canonical && cached.twinUrl === input.address.twinUrl) return cached.head;

    const head = buildPageHead(input);
    pageHeads.set(key, { canonical: input.address.canonical, twinUrl: input.address.twinUrl, head });
    return head;
  };

  const route = <Content extends PageContent>({ page, address, state }: RouteHeadInput<Content>): PageHead => {
    if (state.notFound) return NOT_FOUND_ROUTE_HEAD;
    if (page === null || page === undefined || state.robots === NOINDEX_FOLLOW) return unavailable(address);

    // The generic route seam pairs the content and address; its concrete callers preserve that relationship
    return indexable({ ...page, address } as PageHeadInput);
  };

  return { root, route } as const;
};
