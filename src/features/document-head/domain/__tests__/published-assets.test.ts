import { existsSync } from "node:fs";
import { assert, it } from "@effect/vitest";
import { Array, HashSet, Option, String, pipe } from "effect";
import { experiencePageAddress } from "@/domain/experience-address";
import { staticPageAddress } from "@/domain/pages";
import { SITE_URL } from "@/domain/site";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { sampleEmployment } from "@/testing/fixtures";
import { localizedHeads } from "../localized-heads";
import { indexablePageHead } from "../page-head";
import { routePageFacts } from "../route-page-facts";

const HEAD_ASSET = /\.(?:ico|svg|jpe?g|png|webp|avif)$/i;

it("every static asset the Document head references is published", () => {
  const heads = [
    localizedHeads(SOURCE_LOCALIZER).root(routePageFacts([{ loaderData: { language: "en" }, status: "success" }]).state),
    indexablePageHead(SOURCE_LOCALIZER, { type: "overview", employment: [], portfolio: [], address: staticPageAddress("/") }),
    indexablePageHead(SOURCE_LOCALIZER, { type: "education", educationList: [], address: staticPageAddress("/education") }),
    indexablePageHead(SOURCE_LOCALIZER, { type: "contact", address: staticPageAddress("/contact") }),
    indexablePageHead(SOURCE_LOCALIZER, {
      type: "experience",
      experience: sampleEmployment,
      address: experiencePageAddress(sampleEmployment.slug),
    }),
  ];

  const assetPath = (value: string): Option.Option<string> => {
    if (!String.startsWith(value, "/") && !String.startsWith(value, "http")) return Option.none();
    const { pathname } = new URL(value, SITE_URL);
    return HEAD_ASSET.test(pathname) ? Option.some(pathname) : Option.none();
  };
  const referenced = HashSet.fromIterable(
    pipe(
      Array.flatMap(heads, (head) => [
        ...Array.map(head.links, ({ href }) => href),
        ...Array.flatMap(head.meta, (tag) => ("content" in tag ? [tag.content] : [])),
      ]),
      Array.map(assetPath),
      Array.getSomes
    )
  );

  assert.isAbove(HashSet.size(referenced), 0, "the Document head must reference at least one published asset");
  for (const path of referenced) assert.isTrue(existsSync(new URL(`../../../../../public${path}`, import.meta.url)), `${path} must be published`);
});
