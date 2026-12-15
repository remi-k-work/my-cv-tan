import { assert, it } from "@effect/vitest";
import { experiencePageAddress } from "@/domain/experience-address";
import { STATIC_PAGES, staticPageAddress } from "@/domain/pages";
import { HOME_URL, SITE_NAME } from "@/domain/site";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { samplePortfolio } from "@/testing/fixtures";
import { graphOf, metaContent } from "@/testing/head";
import { GLOBAL_SOCIAL_IMAGE_ALT, pageHead } from "../page-head";
import type { PageHead } from "../page-head";
import type { Translate } from "@/domain/models";

const metaContents = (head: PageHead, property: string) => head.meta.flatMap((tag) => ("property" in tag && tag.property === property ? [tag.content] : []));

it("a Static page keeps its accessible Open Graph image description without article-only or duplicate X image metadata", () => {
  const head = pageHead(SOURCE_LOCALIZER)({ type: "contact", address: staticPageAddress("/contact") });

  assert.isNotEmpty(metaContent(head, "og:image:alt"));
  assert.isUndefined(metaContent(head, "twitter:image"));
  assert.isUndefined(metaContent(head, "twitter:image:alt"));
  assert.strictEqual(metaContent(head, "og:type"), "website");
  assert.strictEqual(metaContent(head, "og:locale"), "en_US");
  assert.strictEqual(metaContent(head, "og:locale:alternate"), "pl_PL");
  assert.isUndefined(metaContent(head, "article:author"));
  assert.deepStrictEqual(metaContents(head, "article:tag"), []);
});

it("one localized builder reuses default social-image metadata across Static pages", () => {
  let imageAltReads = 0;
  const translate: Translate = (source, variables) => {
    if (source === GLOBAL_SOCIAL_IMAGE_ALT) imageAltReads++;
    return SOURCE_LOCALIZER.translate(source, variables);
  };
  const buildHead = pageHead({ ...SOURCE_LOCALIZER, translate });
  const contact = buildHead({ type: "contact", address: staticPageAddress("/contact") });
  const education = buildHead({ type: "education", educationList: [], address: staticPageAddress("/education") });
  const imageTags = (head: PageHead) => head.meta.filter((tag) => "property" in tag && tag.property.startsWith("og:image"));
  const contactImages = imageTags(contact);
  const educationImages = imageTags(education);

  assert.strictEqual(imageAltReads, 1);
  assert.deepStrictEqual(educationImages, contactImages);
  for (const [index, tag] of contactImages.entries()) assert.strictEqual(educationImages[index], tag);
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
  const head = pageHead(SOURCE_LOCALIZER)({ type: "experience", experience, address: experiencePageAddress(experience.slug) });

  assert.strictEqual(metaContent(head, "og:type"), "article");
  assert.strictEqual(metaContent(head, "article:author"), HOME_URL);
  assert.deepStrictEqual(metaContents(head, "article:tag"), ["TypeScript", "React Native"]);
  assert.strictEqual(metaContent(head, "twitter:card"), "summary_large_image");
  assert.strictEqual(keywordReads, 1, "article tags and JSON-LD share normalized keywords");
  assert.strictEqual(imageReads, 1, "the social card and JSON-LD share the projected image name");
});

it("one localized builder translates site entities and shared breadcrumb copy once without leaking page relationships", () => {
  let siteNameReads = 0;
  let homeLabelReads = 0;
  const translate: Translate = (source, variables) => {
    if (source === SITE_NAME) siteNameReads++;
    if (source === STATIC_PAGES["/"].label) homeLabelReads++;
    return SOURCE_LOCALIZER.translate(source, variables);
  };
  const buildHead = pageHead({ ...SOURCE_LOCALIZER, translate });
  const home = graphOf(buildHead({ type: "overview", experienceList: [], address: staticPageAddress("/") }));
  const detail = graphOf(buildHead({ type: "experience", experience: samplePortfolio, address: experiencePageAddress(samplePortfolio.slug) }));
  const contact = graphOf(buildHead({ type: "contact", address: staticPageAddress("/contact") }));
  const homeCrumb = (graph: ReturnType<typeof graphOf>) => {
    const items = graph.find((node) => node["@type"] === "BreadcrumbList")?.itemListElement;
    return Array.isArray(items) ? items[0] : undefined;
  };

  assert.strictEqual(siteNameReads, 1);
  assert.strictEqual(homeLabelReads, 1);
  assert.strictEqual(homeCrumb(detail), homeCrumb(contact));
  assert.strictEqual(home[1]?.["@id"], contact[1]?.["@id"]);
  assert.isUndefined(home[1]?.["contactPoint"]);
  assert.isUndefined(detail[1]?.["contactPoint"]);
  assert.isDefined(contact[1]?.["contactPoint"]);
});
