// services, features, and other libraries
import { Array, Equal, Option, Predicate, Schema, pipe } from "effect";
import { experiencePageAddress } from "@/domain/experience-address";
import { FALLBACK_LANGUAGE, SiteLanguage } from "@/domain/language";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/page-paths";
import { staticPageAddress } from "@/domain/pages";
import { ExperienceSlug } from "@/features/experience/domain/models";

// types
import type { PageAddress } from "@/domain/page-addresses";
import type { PageIdentity } from "@/domain/models";
import type { StaticPagePath, StaticPageTypeOfPath } from "@/domain/pages";
import type { EducationList } from "@/features/education/domain/models";
import type { Experience, ExperienceList, ExperiencePageMetadata } from "@/features/experience/domain/models";

type RouteStatus = "pending" | "success" | "error" | "notFound";

// SSR can expose the router-private flag before the public status reaches the render boundary
export type MatchChain = ReadonlyArray<{
  readonly routeId?: unknown;
  readonly fullPath?: unknown;
  readonly loaderData?: unknown;
  readonly params?: unknown;
  readonly status?: RouteStatus;
  readonly _notFound?: boolean;
}>;

export interface RouteMatchState {
  readonly language: SiteLanguage;
  readonly notFound: boolean;
  readonly indexable: boolean;
}

// constants
const OPTIONAL_PAGE_ROUTE_ID = "/{-$slug}";

const decodeRootLoaderData = Schema.decodeUnknownOption(Schema.Struct({ language: SiteLanguage }));

// Indexing checks list shapes and object identity without decoding or copying values that Page head construction reads later
const OverviewContent = Schema.Unknown.pipe(
  Schema.refine(
    (value): value is { readonly type: "overview"; readonly employment: ExperienceList; readonly portfolio: ExperienceList } =>
      Predicate.isObject(value) && value.type === "overview" && Array.isArray(value.employment) && Array.isArray(value.portfolio)
  )
);

const EducationContent = Schema.Unknown.pipe(
  Schema.refine(
    (value): value is { readonly type: "education"; readonly educationList: EducationList } =>
      Predicate.isObject(value) && value.type === "education" && Array.isArray(value.educationList)
  )
);

const ContactContent = Schema.Unknown.pipe(
  Schema.refine((value): value is { readonly type: "contact" } => Predicate.isObject(value) && value.type === "contact")
);

const isExperienceSlug = Schema.is(ExperienceSlug);

const ExperienceContent = Schema.Unknown.pipe(
  Schema.refine(
    (value): value is { readonly type: "experience"; readonly experience: Experience } =>
      Predicate.isObject(value) && value.type === "experience" && Predicate.isObject(value.experience) && isExperienceSlug(value.experience.slug)
  )
);

export const PageContent = Schema.Union([OverviewContent, EducationContent, ContactContent, ExperienceContent]);
export type PageContent = typeof PageContent.Type;

// Content loaded for each Page type; overview groups have already passed the shared Experience publication policy
type PageAddressFor<Content extends PageContent> = Content extends { readonly type: "experience" }
  ? PageAddress
  : {
      [Path in StaticPagePath]: Content extends { readonly type: StaticPageTypeOfPath<Path> } ? PageAddress<Path> : never;
    }[StaticPagePath];

// Generic callers preserve Content without distributing it; the public input then distributes into correlated arms
export type PageHeadInputFor<Content extends PageContent> = Content & { readonly address: PageAddressFor<Content> };
export type PageHeadInput<Content extends PageContent = PageContent> = Content extends unknown ? PageHeadInputFor<Content> : never;

// Social metadata and Structured data consume one identified projection; only Experience content carries article metadata
export type PageProjection =
  | (Exclude<PageContent, { readonly type: "experience" }> & { readonly identity: PageIdentity })
  | (Extract<PageContent, { readonly type: "experience" }> & { readonly identity: PageIdentity & ExperiencePageMetadata });

// Routes supply possibly unavailable content and its owned address; each runtime adds either match state or the match chain
export interface RouteHeadInput<Content extends PageContent> {
  readonly page: Content | null | undefined;
  readonly address: PageAddressFor<Content>;
}

export type DocumentHeadInput<Content extends PageContent> = RouteHeadInput<Content> & { readonly matches: MatchChain };

type ContentOfType<Type extends PageContent["type"]> = Extract<PageContent, { readonly type: Type }>;

// A recognized route family owns its Page address even when the leaf content is unavailable or malformed
export type RoutePage =
  | {
      readonly type: "overview";
      readonly address: PageAddress<typeof HOME_PATH>;
      readonly content?: ContentOfType<"overview">;
    }
  | {
      readonly type: "education";
      readonly address: PageAddress<typeof EDUCATION_PATH>;
      readonly content?: ContentOfType<"education">;
    }
  | {
      readonly type: "contact";
      readonly address: PageAddress<typeof CONTACT_PATH>;
      readonly content?: ContentOfType<"contact">;
    }
  | {
      readonly type: "experience";
      readonly address: PageAddress;
      readonly content?: ContentOfType<"experience">;
    };

export interface RoutePageFacts {
  readonly state: RouteMatchState;
  readonly page?: RoutePage;
}

type RouteFamily =
  | { readonly type: "overview" }
  | { readonly type: "education" }
  | { readonly type: "contact" }
  | { readonly type: "experience"; readonly slug: string };

const PageParams = Schema.UndefinedOr(Schema.Struct({ slug: Schema.optionalKey(Schema.String) }));
type PageParams = typeof PageParams.Type;
const decodePageParams = Schema.decodeUnknownOption(PageParams);
const decodePageContent = Schema.decodeUnknownOption(PageContent);

const RouteIdentity = Schema.Struct({
  routeId: Schema.optionalKey(Schema.String),
  fullPath: Schema.optionalKey(Schema.String),
});
type RouteIdentity = typeof RouteIdentity.Type;
const decodeRouteIdentity = Schema.decodeUnknownOption(RouteIdentity);

const requestedSlugFrom = (params: PageParams): Option.Option<string> =>
  pipe(
    Option.fromNullishOr(params),
    Option.flatMap(({ slug }) => Option.fromNullishOr(slug))
  );

const decodeLeafContent = (loaderData: unknown, params: Option.Option<PageParams>): Option.Option<PageContent> => {
  if (Option.isNone(params)) return Option.none();
  const requestedSlug = requestedSlugFrom(Option.getOrThrow(params));

  // Only recognizable Page content whose Experience identity agrees with the requested slug is a decoded page leaf
  return pipe(
    decodePageContent(loaderData),
    Option.filter((content) =>
      content.type === "experience" ? Option.exists(requestedSlug, (slug) => content.experience.slug === slug) : Option.isNone(requestedSlug)
    )
  );
};

const familyFromIdentityValue = (value: string, params: Option.Option<PageParams>): Option.Option<RouteFamily> => {
  if (value === HOME_PATH) return Option.some({ type: "overview" });
  if (value === EDUCATION_PATH) return Option.some({ type: "education" });
  if (value === CONTACT_PATH) return Option.some({ type: "contact" });
  if (value !== OPTIONAL_PAGE_ROUTE_ID || Option.isNone(params)) return Option.none();

  return pipe(
    requestedSlugFrom(Option.getOrThrow(params)),
    Option.match({
      onNone: () => Option.some({ type: "overview" as const }),
      onSome: (slug) => Option.some({ type: "experience" as const, slug }),
    })
  );
};

const routeFamilyOf = (identity: RouteIdentity, params: Option.Option<PageParams>): Option.Option<RouteFamily> => {
  const fromRouteId = pipe(
    Option.fromNullishOr(identity.routeId),
    Option.flatMap((value) => familyFromIdentityValue(value, params))
  );
  const fromFullPath = pipe(
    Option.fromNullishOr(identity.fullPath),
    Option.flatMap((value) => familyFromIdentityValue(value, params))
  );

  return pipe(
    Option.all({ routeId: fromRouteId, fullPath: fromFullPath }),
    Option.match({
      onSome: ({ routeId, fullPath }) => (Equal.equals(routeId, fullPath) ? fromRouteId : Option.none()),
      onNone: () => (Option.isSome(fromRouteId) ? fromRouteId : fromFullPath),
    })
  );
};

const contentOfType = <Type extends PageContent["type"]>(content: Option.Option<PageContent>, type: Type): Option.Option<ContentOfType<Type>> =>
  pipe(
    content,
    Option.filter((value): value is ContentOfType<Type> => value.type === type)
  );

const optionalContent = <Content extends PageContent>(content: Option.Option<Content>) =>
  pipe(
    content,
    Option.match({
      onNone: () => ({}),
      onSome: (value) => ({ content: value }),
    })
  );

const routePageFrom = (family: RouteFamily, content: Option.Option<PageContent>): RoutePage => {
  if (family.type === "overview") {
    const address = staticPageAddress(HOME_PATH);
    return { type: "overview", address, ...optionalContent(contentOfType(content, "overview")) };
  }
  if (family.type === "education") {
    const address = staticPageAddress(EDUCATION_PATH);
    return { type: "education", address, ...optionalContent(contentOfType(content, "education")) };
  }
  if (family.type === "contact") {
    const address = staticPageAddress(CONTACT_PATH);
    return { type: "contact", address, ...optionalContent(contentOfType(content, "contact")) };
  }

  return {
    type: "experience",
    address: experiencePageAddress(family.slug),
    ...optionalContent(contentOfType(content, "experience")),
  };
};

// Project one chain's language, 404 state, fail-closed indexing decision, and optional recognized route page
export const routePageFacts = (matches: MatchChain): RoutePageFacts => {
  const language = pipe(
    Array.head(matches),
    Option.flatMap((match) => decodeRootLoaderData(match.loaderData)),
    Option.map(({ language }) => language),
    Option.getOrElse(() => FALLBACK_LANGUAGE)
  );
  // A root-only chain has no Page leaf, even if malformed root data resembles Page content
  const hasPageLeaf = Array.length(matches) > 1;
  const leaf = hasPageLeaf ? Array.last(matches) : Option.none<MatchChain[number]>();
  const notFound = Array.some(matches, (match) => match.status === "notFound" || match._notFound === true);
  const succeeded = hasPageLeaf && Array.every(matches, (match) => match.status === "success");
  const leafParams = pipe(
    leaf,
    Option.flatMap((match) => decodePageParams(match.params))
  );
  const content = pipe(
    leaf,
    Option.flatMap((match) => decodeLeafContent(match.loaderData, leafParams))
  );
  const state: RouteMatchState = { language, notFound, indexable: succeeded && !notFound && Option.isSome(content) };
  const page = pipe(
    leaf,
    Option.flatMap((match) =>
      pipe(
        decodeRouteIdentity(match),
        Option.flatMap((identity) => routeFamilyOf(identity, leafParams)),
        Option.map((family) => routePageFrom(family, content))
      )
    )
  );

  return { state, ...Option.match(page, { onNone: () => ({}), onSome: (page) => ({ page }) }) };
};
