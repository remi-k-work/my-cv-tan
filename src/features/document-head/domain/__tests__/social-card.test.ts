import { assert, it } from "@effect/vitest";
import { experiencePageAddress } from "@/domain/experience-address";
import { staticPageAddress } from "@/domain/pages";
import { HOME_URL } from "@/domain/site";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { sampleEmployment } from "@/testing/fixtures";
import { metaContent } from "@/testing/head";
import { pageHead } from "../page-head";
import type { PageHead } from "../page-head";

const metaContents = (head: PageHead, property: string) => head.meta.flatMap((tag) => ("property" in tag && tag.property === property ? [tag.content] : []));

it("a Static page gives X the same accessible image description without article-only metadata", () => {
  const head = pageHead({ type: "contact", address: staticPageAddress("/contact") }, SOURCE_LOCALIZER);
  const imageAlt = metaContent(head, "og:image:alt");

  assert.isNotEmpty(imageAlt);
  assert.strictEqual(metaContent(head, "twitter:image:alt"), imageAlt);
  assert.strictEqual(metaContent(head, "og:type"), "website");
  assert.isUndefined(metaContent(head, "article:author"));
  assert.deepStrictEqual(metaContents(head, "article:tag"), []);
});

it("an Experience article cites its author and normalized distinct skills while sharing accessible image text with X", () => {
  const experience = {
    ...sampleEmployment,
    skillsUsed: [" TypeScript ", "TypeScript", "React\nNative", "React Native"] as const,
  };
  const head = pageHead({ type: "experience", experience, address: experiencePageAddress(experience.slug) }, SOURCE_LOCALIZER);
  const imageAlt = metaContent(head, "og:image:alt");

  assert.strictEqual(metaContent(head, "og:type"), "article");
  assert.strictEqual(metaContent(head, "article:author"), HOME_URL);
  assert.deepStrictEqual(metaContents(head, "article:tag"), ["TypeScript", "React Native"]);
  assert.strictEqual(metaContent(head, "twitter:card"), "summary_large_image");
  assert.strictEqual(metaContent(head, "twitter:image:alt"), imageAlt);
});
