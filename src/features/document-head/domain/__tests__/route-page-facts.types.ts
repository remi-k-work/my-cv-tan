import { Option } from "effect";
import { experiencePageAddress } from "@/domain/experience-address";
import { staticPageAddress } from "@/domain/pages";
import { sampleEmployment } from "@/testing/fixtures";
import type { ExperienceList } from "@/features/experience/domain/models";
import type { MatchChain, PageContent, PageHeadInput, RoutePage, RoutePageFacts, RouteMatchState } from "../route-page-facts";

type Assert<Condition extends true> = Condition;

// Match chains accept leaf route identity and params supplied by TanStack's route matches
export const routeIdentityMatchChain: MatchChain = [
  { routeId: "__root__", fullPath: "/", loaderData: { language: "en" }, status: "success" },
  {
    routeId: "/{-$slug}",
    fullPath: "/{-$slug}",
    params: { slug: sampleEmployment.slug },
    loaderData: { type: "experience", experience: sampleEmployment },
    status: "success",
  },
];

export const invalidStatusMatchChain: MatchChain = [
  // @ts-expect-error route matches only carry the router's status literals
  { status: "idle" },
];

export const facts: RoutePageFacts = { state: { language: "en", notFound: false, indexable: true } satisfies RouteMatchState, page: Option.none() };
export const factsState: RouteMatchState = facts.state;

// The content contract's Type is the rich Page content consumed by Page head construction
type OverviewContent = Extract<PageContent, { readonly type: "overview" }>;
export type OverviewEmploymentIsRich = Assert<OverviewContent["employment"] extends ExperienceList ? true : false>;

export const contactHead: PageHeadInput = { type: "contact", address: staticPageAddress("/contact") };
export const experienceHead: PageHeadInput = {
  type: "experience",
  experience: sampleEmployment,
  address: experiencePageAddress(sampleEmployment.slug),
};

// @ts-expect-error contact content cannot carry the home Static page address
export const mismatchedContactHead: PageHeadInput = { type: "contact", address: staticPageAddress("/") };

// @ts-expect-error overview content cannot carry an Experience Page address
export const mismatchedOverviewHead: PageHeadInput = {
  type: "overview",
  employment: [],
  portfolio: [],
  address: experiencePageAddress(sampleEmployment.slug),
};

export const contactRoutePage: RoutePage = {
  type: "contact",
  address: staticPageAddress("/contact"),
  content: Option.some({ type: "contact" }),
};

// @ts-expect-error contact route page cannot carry overview content
export const mismatchedRoutePageContent: RoutePage = {
  type: "contact",
  address: staticPageAddress("/contact"),
  content: Option.some({ type: "overview", employment: [], portfolio: [] }),
};

// @ts-expect-error education route page cannot carry the contact Static page address
export const mismatchedRoutePageAddress: RoutePage = { type: "education", address: staticPageAddress("/contact"), content: Option.none() };
