import { runRouteHead } from "../../run-head";
import { pageGraph } from "../page-graphs";
import { indexablePageHead } from "../page-head";
import { experiencePageAddress } from "@/domain/experience-address";
import { staticPageAddress } from "@/domain/pages";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { samplePortfolio } from "@/testing/fixtures";
import type { MatchChain } from "../route-page-facts";

export const mismatchedPageHead = indexablePageHead(SOURCE_LOCALIZER, {
  type: "overview",
  employment: [],
  portfolio: [],
  // @ts-expect-error overview content cannot carry an Experience Page address
  address: experiencePageAddress("sample-role"),
});

const routeHeadMatches: MatchChain = [{ status: "success" }];
export const routeHead = runRouteHead(routeHeadMatches);

export const narrowedRouteHead = runRouteHead({
  // @ts-expect-error route heads take the match chain, not separately narrowed content and address inputs
  page: { type: "overview", employment: [], portfolio: [] },
  address: staticPageAddress("/contact"),
  matches: [{ status: "success" }],
});

// @ts-expect-error Experience graphs require the same projected metadata as the social card
export const metadataFreeExperienceGraph = pageGraph(SOURCE_LOCALIZER, {
  type: "experience",
  experience: samplePortfolio,
  identity: { canonical: "https://www.remiforge.dev/sample-role", title: "Sample", description: "Sample page.", language: "en" },
});
