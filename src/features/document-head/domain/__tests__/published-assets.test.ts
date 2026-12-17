import { existsSync } from "node:fs";
import { assert, it } from "@effect/vitest";
import { experiencePageAddress } from "@/domain/experience-address";
import { staticPageAddress } from "@/domain/pages";
import { SITE_URL } from "@/domain/site";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { sampleEmployment } from "@/testing/fixtures";
import { localizedHeads } from "../localized-heads";
import { indexablePageHead } from "../page-head";
import { routeMatchState } from "../route-matches";

const HEAD_ASSET = /\.(?:ico|svg|jpe?g|png|webp|avif)$/i;

it("every static asset the Document head references is published", () => {
  const heads = [
    localizedHeads(SOURCE_LOCALIZER).root(routeMatchState([{ loaderData: { language: "en" }, status: "success" }])),
    indexablePageHead(SOURCE_LOCALIZER, { type: "overview", employment: [], portfolio: [], address: staticPageAddress("/") }),
    indexablePageHead(SOURCE_LOCALIZER, { type: "education", educationList: [], address: staticPageAddress("/education") }),
    indexablePageHead(SOURCE_LOCALIZER, { type: "contact", address: staticPageAddress("/contact") }),
    indexablePageHead(SOURCE_LOCALIZER, {
      type: "experience",
      experience: sampleEmployment,
      address: experiencePageAddress(sampleEmployment.slug),
    }),
  ];

  const assetPath = (value: string) => {
    if (!value.startsWith("/") && !value.startsWith("http")) return undefined;
    const { pathname } = new URL(value, SITE_URL);
    return HEAD_ASSET.test(pathname) ? pathname : undefined;
  };
  const referenced = new Set(
    heads
      .flatMap((head) => [...head.links.map(({ href }) => href), ...head.meta.flatMap((tag) => ("content" in tag ? [tag.content] : []))])
      .map(assetPath)
      .filter((path): path is string => path !== undefined)
  );

  assert.isAbove(referenced.size, 0, "the Document head must reference at least one published asset");
  for (const path of referenced) assert.isTrue(existsSync(new URL(`../../../../../public${path}`, import.meta.url)), `${path} must be published`);
});
