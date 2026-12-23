import { assert, it } from "@effect/vitest";
import { Array, Option } from "effect";
import { experiencePageAddress } from "@/domain/experience-address";
import { staticPageAddress } from "@/domain/pages";
import { HOME_URL } from "@/domain/site";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { samplePortfolio } from "@/testing/fixtures";
import { graphOf, metaContent, metaContents } from "@/testing/head";
import { indexablePageHead } from "../page-head";

it("a Static page keeps its accessible Open Graph image description without article-only or duplicate X image metadata", () => {
  const head = indexablePageHead(SOURCE_LOCALIZER, { type: "contact", address: staticPageAddress("/contact") });

  assert.isNotEmpty(metaContent(head, "og:image:alt"));
  assert.isUndefined(metaContent(head, "twitter:image"));
  assert.isUndefined(metaContent(head, "twitter:image:alt"));
  assert.strictEqual(metaContent(head, "og:type"), "website");
  assert.strictEqual(metaContent(head, "og:locale"), "en_US");
  assert.strictEqual(metaContent(head, "og:locale:alternate"), "pl_PL");
  assert.isUndefined(metaContent(head, "article:author"));
  assert.deepStrictEqual(metaContents(head, "article:tag"), []);
});

it("an Experience article publishes the same normalized keywords to social metadata and JSON-LD", () => {
  const experience = {
    ...samplePortfolio,
    skillsUsed: [" TypeScript ", "TypeScript", "React\nNative", "React Native", "AI, RAG"] as const,
  };
  const head = indexablePageHead(SOURCE_LOCALIZER, { type: "experience", experience, address: experiencePageAddress(experience.slug) });
  const graph = graphOf(head);
  const work = Array.findFirst(graph, (node) => node["@type"] === "SoftwareSourceCode");

  assert.strictEqual(metaContent(head, "og:type"), "article");
  assert.strictEqual(metaContent(head, "article:author"), HOME_URL);
  assert.deepStrictEqual(metaContents(head, "article:tag"), ["TypeScript", "React Native", "AI, RAG"]);
  assert.deepStrictEqual(
    Option.map(work, (node) => node["keywords"]),
    Option.some(["TypeScript", "React Native", "AI, RAG"])
  );
  assert.strictEqual(metaContent(head, "twitter:card"), "summary_large_image");
});
