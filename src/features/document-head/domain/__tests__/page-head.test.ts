import { assert, it } from "@effect/vitest";
import { experiencePageAddress } from "@/domain/experience-address";
import { staticPageAddress } from "@/domain/pages";
import { HOME_URL } from "@/domain/site";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { samplePortfolio } from "@/testing/fixtures";
import { metaContent } from "@/testing/head";
import { pageHead } from "../page-head";
import type { PageHead } from "../page-head";

const metaContents = (head: PageHead, property: string) => head.meta.flatMap((tag) => ("property" in tag && tag.property === property ? [tag.content] : []));

it("a Static page keeps its accessible Open Graph image description without article-only or duplicate X image metadata", () => {
  const head = pageHead({ type: "contact", address: staticPageAddress("/contact") }, SOURCE_LOCALIZER);

  assert.isNotEmpty(metaContent(head, "og:image:alt"));
  assert.isUndefined(metaContent(head, "twitter:image"));
  assert.isUndefined(metaContent(head, "twitter:image:alt"));
  assert.strictEqual(metaContent(head, "og:type"), "website");
  assert.isUndefined(metaContent(head, "article:author"));
  assert.deepStrictEqual(metaContents(head, "article:tag"), []);
});

it("an Experience article derives shared social and JSON-LD metadata once", () => {
  let keywordReads = 0;
  let imageReads = 0;
  const experience = {
    ...samplePortfolio,
    get skillsUsed() {
      keywordReads++;
      return [" TypeScript ", "TypeScript", "React\nNative", "React Native"] as const;
    },
    get imageName() {
      imageReads++;
      return samplePortfolio.imageName;
    },
  };
  const head = pageHead({ type: "experience", experience, address: experiencePageAddress(experience.slug) }, SOURCE_LOCALIZER);

  assert.strictEqual(metaContent(head, "og:type"), "article");
  assert.strictEqual(metaContent(head, "article:author"), HOME_URL);
  assert.deepStrictEqual(metaContents(head, "article:tag"), ["TypeScript", "React Native"]);
  assert.strictEqual(metaContent(head, "twitter:card"), "summary_large_image");
  assert.strictEqual(keywordReads, 1, "article tags and JSON-LD share normalized keywords");
  assert.strictEqual(imageReads, 1, "the social card and JSON-LD share the projected image name");
});
