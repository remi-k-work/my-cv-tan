import { assert, it } from "@effect/vitest";
import { Array, Option, String, pipe } from "effect";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GLOBAL_SOCIAL_IMAGE, indexablePageHead } from "@/features/document-head/domain/page-head";
import { STATIC_PAGES, staticPage, staticPageAddress } from "@/domain/pages";
import { ExperienceHeader } from "@/features/experience/ui/experience-header";
import { BRANDED_TITLE } from "@/domain/site";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { buildAiIndex } from "@/features/discovery/domain/ai-index";
import { discoveryCatalog } from "@/features/discovery/domain/catalog";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { buildContactTwin, buildEducationTwin, buildHomeTwin } from "@/features/twins/domain/static-twins";
import { buildExperienceTwin } from "@/features/twins/domain/experience-twin";
import { twinDocument } from "@/features/twins/domain/twin-document";
import { escapeMdInline } from "@/domain/markdown";
import { sampleEmployment } from "@/testing/fixtures";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { canonicalHref, graphOf, headTitle, metaContent, twinHref } from "@/testing/head";
import { decodeTwinFrontmatter } from "@/testing/twin-frontmatter";
import { experiencePageAddress } from "@/domain/experience-address";
import { experiencePageProjection, experiencePageReference } from "@/features/experience/domain/page-projection";
import { experienceImageAlt, experienceSocialImage } from "@/features/experience/domain/images";
import type { Localizer } from "@/domain/models";

await initializeTranslations();

type GraphNode = { readonly [key: string]: unknown };

// Reads one Structured-data fact as the plain value the assertions compare
const factOf = (node: Option.Option<GraphNode>, field: string) =>
  pipe(
    node,
    Option.map((entry) => entry[field]),
    Option.getOrUndefined
  );

// The Twin cites the English source copy; an absent source fact reads as empty copy
const copyOf = (value: string | undefined) =>
  pipe(
    Option.fromNullishOr(value),
    Option.getOrElse(() => "")
  );

// The test builds its assertions from the advertised entry; a missing entry is a test failure
const advertisedEntry = (entry: Option.Option<string>) => Option.getOrThrowWith(entry, () => new Error("The AI index must list the page's Twin URL"));

// The head's first Markdown H1 is the Twin's heading
const twinHeadingOf = (twin: string) =>
  pipe(
    String.match(twin, /^# (.+)$/m),
    Option.map(([, heading]) => heading),
    Option.getOrUndefined
  );

// The AI index lists each page as one line naming its Twin URL
const indexEntryFor = (index: string, twinUrl: string) =>
  advertisedEntry(
    pipe(
      String.split(index, "\n"),
      Array.findFirst((line) => String.includes(line, `](${twinUrl})`))
    )
  );

it("the head, Structured-data graph, Twin and visible detail heading share one Page identity", () => {
  const language = "pl";
  const localizer = testLocalizer(language);
  const address = experiencePageAddress(sampleEmployment.slug);
  const reference = experiencePageReference(sampleEmployment, localizer, address);
  const sourceReference = experiencePageReference(sampleEmployment, SOURCE_LOCALIZER, address);
  const projection = experiencePageProjection(sampleEmployment, localizer, reference);
  const source = experiencePageProjection(sampleEmployment, SOURCE_LOCALIZER, sourceReference);
  const head = indexablePageHead(localizer, { type: "experience", experience: sampleEmployment, address });
  const sourceHead = indexablePageHead(SOURCE_LOCALIZER, { type: "experience", experience: sampleEmployment, address });
  const graph = graphOf(head);
  const webPage = Array.findFirst(graph, (node) => node["@type"] === "WebPage");
  const twin = twinDocument(buildExperienceTwin(sampleEmployment, address));
  const socialTitle = metaContent(head, "og:title");
  const sourceSocialTitle = metaContent(sourceHead, "og:title");
  const twinHeading = twinHeadingOf(twin);
  const twinFacts = decodeTwinFrontmatter(twin);

  assert.strictEqual(factOf(webPage, "name"), socialTitle);
  assert.notStrictEqual(socialTitle, sourceSocialTitle, "the fixture must distinguish negotiated HTML from its English Twin");
  assert.strictEqual(twinHeading, escapeMdInline(copyOf(sourceSocialTitle)));
  assert.strictEqual(metaContent(head, "description"), projection.description);
  assert.strictEqual(factOf(webPage, "description"), projection.description);
  assert.strictEqual(twinFacts.description, source.description);
  assert.strictEqual(factOf(webPage, "inLanguage"), projection.language);
  assert.strictEqual(twinFacts.lang, SOURCE_LANGUAGE);
  assert.strictEqual(canonicalHref(head), address.canonical);
  assert.strictEqual(metaContent(head, "og:url"), address.canonical);
  assert.strictEqual(factOf(webPage, "url"), address.canonical);
  assert.strictEqual(twinHref(head), address.twinUrl);
  assert.notStrictEqual(projection.title, source.title);
  assert.notStrictEqual(projection.language, source.language);
  assert.strictEqual(twinFacts.canonical, address.canonical);
  assert.include(twin, `[Canonical HTML](${address.canonical})`);
  const renderedHeader = renderToStaticMarkup(createElement(ExperienceHeader, { experience: sampleEmployment, heading: projection.title, headingLevel: 1 }));
  assert.include(renderedHeader, `<h1 class="text-xl">${socialTitle}</h1>`);
  const primaryImageId = pipe(
    webPage,
    Option.flatMap((node) => Option.fromNullishOr(node["primaryImageOfPage"])),
    Option.map((image) => (image as { readonly "@id"?: string })["@id"]),
    Option.getOrUndefined
  );
  const primaryImage = Array.findFirst(graph, (node) => node["@id"] === primaryImageId);
  assert.isDefined(primaryImageId);
  assert.strictEqual(factOf(primaryImage, "@type"), "ImageObject");
  assert.strictEqual(factOf(primaryImage, "contentUrl"), projection.screenshot.src);
  assert.strictEqual(factOf(primaryImage, "caption"), experienceImageAlt(projection.title, testTranslate(language)));
  assert.strictEqual(metaContent(head, "og:image"), experienceSocialImage(sampleEmployment.imageName).src);
  assert.strictEqual(metaContent(head, "og:image:alt"), experienceImageAlt(projection.title, testTranslate(language)));
  assert.strictEqual(twinFacts.image, source.screenshot.src);
  assert.strictEqual(twinFacts.image_alt, experienceImageAlt(source.title, SOURCE_LOCALIZER.translate));
  const index = buildAiIndex(discoveryCatalog([sampleEmployment]));
  const indexEntry = indexEntryFor(index, address.twinUrl);
  assert.isTrue(String.startsWith(indexEntry, `- [${escapeMdInline(source.title)}](${address.twinUrl})`));
  assert.include(indexEntry, `[HTML](${address.canonical})`);
});

it("each Static page's head, Structured-data graph and English Twin publish one canonical, description and language", () => {
  const language = "pl";
  const catalog = discoveryCatalog([]);
  const pages = [
    {
      path: "/",
      nodeType: "ProfilePage",
      page: (localizer: Localizer) => indexablePageHead(localizer, { type: "overview", employment: [], portfolio: [], address: staticPageAddress("/") }),
      twin: () => buildHomeTwin(catalog),
    },
    {
      path: "/education",
      nodeType: "CollectionPage",
      page: (localizer: Localizer) => indexablePageHead(localizer, { type: "education", educationList: [], address: staticPageAddress("/education") }),
      twin: () => buildEducationTwin([]),
    },
    {
      path: "/contact",
      nodeType: "ContactPage",
      page: (localizer: Localizer) => indexablePageHead(localizer, { type: "contact", address: staticPageAddress("/contact") }),
      twin: buildContactTwin,
    },
  ] as const;
  const index = buildAiIndex(catalog);

  assert.strictEqual(staticPageAddress("/").twinPath, "/index.md");

  for (const { path, nodeType, page, twin: buildTwin } of pages) {
    const copy = staticPage(path, testLocalizer(language));
    const source = staticPage(path, SOURCE_LOCALIZER);
    const address = staticPageAddress(path);
    const head = page(testLocalizer(language));
    const sourceHead = page(testLocalizer(SOURCE_LANGUAGE));
    const twin = twinDocument(buildTwin());
    const twinFacts = decodeTwinFrontmatter(twin);
    const graph = graphOf(head);
    const socialTitle = metaContent(head, "og:title");
    const sourceSocialTitle = metaContent(sourceHead, "og:title");
    const twinHeading = twinHeadingOf(twin);
    const pageNode = Array.findFirst(graph, (node) => node["url"] === address.canonical && node["@type"] === nodeType);
    const canonical = canonicalHref(head);

    assert.strictEqual(canonical, address.canonical, `${path} canonical`);
    assert.strictEqual(address.twinPath, STATIC_PAGES[path].twinPath, `${path} authored twin path`);
    assert.strictEqual(metaContent(head, "og:url"), address.canonical, `${path} og:url`);
    assert.strictEqual(metaContent(head, "og:image"), GLOBAL_SOCIAL_IMAGE.src, `${path} Open Graph image`);
    assert.strictEqual(metaContent(head, "og:image:type"), GLOBAL_SOCIAL_IMAGE.mime, `${path} Open Graph image type`);
    assert.strictEqual(metaContent(head, "og:image:width"), `${GLOBAL_SOCIAL_IMAGE.width}`, `${path} Open Graph image width`);
    assert.strictEqual(metaContent(head, "og:image:height"), `${GLOBAL_SOCIAL_IMAGE.height}`, `${path} Open Graph image height`);
    assert.isNotEmpty(metaContent(head, "og:image:alt"), `${path} social image alt`);
    assert.strictEqual(twinFacts.canonical, address.canonical, `${path} twin canonical`);
    assert.include(twin, `[Canonical HTML](${address.canonical})`, `${path} twin source link`);

    assert.strictEqual(metaContent(head, "description"), copy.description, `${path} description`);
    assert.strictEqual(twinFacts.description, source.description, `${path} twin description`);
    assert.isDefined(socialTitle, `${path} social title`);
    assert.isDefined(sourceSocialTitle, `${path} English social title`);
    assert.notStrictEqual(socialTitle, sourceSocialTitle, `${path} localized title`);
    assert.isTrue(Option.isSome(pageNode), `${path} JSON-LD page node`);
    assert.strictEqual(factOf(pageNode, "name"), socialTitle, `${path} JSON-LD title`);
    assert.strictEqual(factOf(pageNode, "description"), metaContent(head, "description"), `${path} JSON-LD description`);
    assert.strictEqual(factOf(pageNode, "inLanguage"), language, `${path} JSON-LD language`);
    assert.isUndefined(factOf(pageNode, "primaryImageOfPage"), `${path} social card stays out of the page graph`);
    assert.strictEqual(twinFacts.lang, SOURCE_LANGUAGE, `${path} twin language`);
    const indexEntry = indexEntryFor(index, address.twinUrl);
    assert.isTrue(String.startsWith(indexEntry, `- [${escapeMdInline(source.title)}](${address.twinUrl})`), `${path} AI index title`);
    assert.include(indexEntry, `[HTML](${address.canonical})`, `${path} AI index canonical`);
    assert.include(indexEntry, STATIC_PAGES[path].indexSummary, `${path} AI index summary`);
    assert.strictEqual(headTitle(head), BRANDED_TITLE(copyOf(socialTitle)));
    assert.strictEqual(twinFacts.title, BRANDED_TITLE(copyOf(sourceSocialTitle)));
    assert.strictEqual(twinHref(head), address.twinUrl);
    assert.strictEqual(twinHeading, escapeMdInline(copyOf(sourceSocialTitle)), `${path} twin H1`);
  }
});
