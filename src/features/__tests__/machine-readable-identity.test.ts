// Cross-surface integration: the HTML head, the JSON-LD graph, the Markdown twin, the sitemap and
// the AI index are five projections of one page identity; each feature tests its own projection;
// nothing but this test can catch the projections disagreeing, so it lives at the feature root
// rather than inside any one feature

import { assert, it } from "@effect/vitest";
import { Schema, Record } from "effect";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { contactHead, educationHead, experienceHead, homeHead } from "@/features/document-head/domain/page-head";
import { STATIC_PAGES, staticPage } from "@/domain/pages";
import { ExperienceIdentity } from "@/features/experience/ui/experience-identity";
import { PageTitle } from "@/ui/page-title";
import { BRANDED_TITLE } from "@/domain/site";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/downloads";
import { absoluteUrl } from "@/domain/urls";
import { documentHeaders, machineDocument } from "@/lib/http";
import { DEFAULT_LANGUAGE } from "@/domain/language";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { buildLlmsTxt } from "@/features/discovery/domain/llms";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { buildContactMd, buildEducationMd, buildExperienceMd, buildHomeMd } from "@/features/markdown/domain/twins";
import { twinDocument } from "@/features/markdown/domain/format";
import { sampleEmployment } from "@/testing/fixtures";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { graphOf } from "@/features/jsonld/domain/__tests__/fixtures";
import { metaOf } from "@/features/document-head/domain/__tests__/readers";
import type { PagePath } from "@/domain/models";
import type { SiteLanguage } from "@/domain/language";
import type { PageHead } from "@/features/document-head/domain/models";
import { experienceImageAlt, experienceIdentity, experiencePageIdentity } from "@/features/experience/domain/page-identity";
import { ExperienceList } from "@/features/experience/domain/models";
import experienceEn from "@/assets/data/en/experience.json";

// The static heads resolve copy through the primed dictionary, just as the root loader primes it
await initializeTranslations();

it("the head, JSON-LD, Markdown twin and visible detail heading share one experience identity", () => {
  const language = "pl";
  const identity = experiencePageIdentity(sampleEmployment, testLocalizer(language));
  const source = experiencePageIdentity(sampleEmployment, SOURCE_LOCALIZER);
  const head = experienceHead({ experience: sampleEmployment, ...testLocalizer(language) });
  const graph = graphOf(head.scripts?.[0]?.children);
  const webPage = graph.find((node) => node["@type"] === "WebPage");
  const twin = twinDocument(buildExperienceMd(source));

  const metaContent = (key: string) => {
    const meta = metaOf(head);
    return meta.find((tag) => tag["property"] === key || tag["name"] === key)?.content;
  };

  // One headline: the og:title, the WebPage node and the twin's H1.
  assert.strictEqual(metaContent("og:title"), identity.title);
  assert.strictEqual(webPage?.["name"], identity.title);
  assert.include(twin, `# ${source.title}`);

  // One description: the meta description, the WebPage node, and the twin frontmatter plus pull
  // quote. The twin reuses the excerpt verbatim rather than summarizing the body a second way.
  assert.strictEqual(metaContent("description"), identity.description);
  assert.strictEqual(webPage?.["description"], identity.description);
  assert.include(twin, `description: ${JSON.stringify(source.description)}`);

  // One language: the HTTP envelope and WebPage node follow the served HTML language, while the
  // Markdown twin is always the English source document.
  assert.strictEqual(documentHeaders(identity.language)["Content-Language"], identity.language);
  assert.strictEqual(webPage?.["inLanguage"], identity.language);
  assert.include(twin, `lang: ${JSON.stringify(DEFAULT_LANGUAGE)}`);

  // One canonical: the <link>, og:url, the WebPage url and the twin frontmatter.
  assert.strictEqual(head.links?.find(({ rel }) => rel === "canonical")?.href, identity.canonical);
  assert.strictEqual(metaContent("og:url"), identity.canonical);
  assert.strictEqual(webPage?.["url"], identity.canonical);
  assert.include(twin, `canonical: ${JSON.stringify(identity.canonical)}`);
  assert.include(twin, `[Canonical HTML](${identity.canonical})`);

  // The route's visible H1 uses this same localized headline rather than the homepage heading.
  const renderedIdentity = renderToStaticMarkup(createElement(ExperienceIdentity, { experience: sampleEmployment, heading: identity.title, headingLevel: 1 }));
  assert.include(renderedIdentity, `<h1 class="text-xl">${identity.title}</h1>`);

  // One screenshot: the social card, JSON-LD and queryable twin facts name the same verified file.
  const primaryImage = webPage?.["primaryImageOfPage"] as { readonly url?: string } | undefined;
  assert.strictEqual(primaryImage?.url, metaContent("og:image"));
  assert.include(metaContent("og:image") ?? "", "/images/01-a.webp");
  assert.include(twin, `image: ${JSON.stringify(metaContent("og:image"))}`);
  assert.include(twin, `image_alt: ${JSON.stringify(experienceImageAlt(source.title, SOURCE_LOCALIZER))}`);

  // The repository stays structured in both machine-readable representations, not just a body link.
  assert.include(twin, `repository: "https://github.com/example/repo"`);
  assert.include(JSON.stringify(webPage?.relatedLink), "https://github.com/example/repo");

  // Crawl discovery names the same canonical and verified image, never a separately rebuilt URL.
  const sitemapEntry = buildSitemapXml([sampleEmployment]).split(`<loc>${identity.canonical}</loc>`)[1]?.split("</url>")[0] ?? "";
  assert.notStrictEqual(sitemapEntry, "");
  assert.include(sitemapEntry, `<image:loc>${metaContent("og:image")}</image:loc>`);
  const index = buildLlmsTxt([sampleEmployment]);
  assert.include(index, `](${absoluteUrl(identity.twinPath)})`);
  assert.include(index, `[HTML](${identity.canonical})`);
});

it("each static page's head, JSON-LD graph and English twin publish one canonical, description and language", () => {
  // The static half of the same agreement: the head and its graph read the static-page identity for
  // the served language, while the Markdown twin is always the English source document. No surface
  // rebuilds a URL or substitutes a visible heading for its SEO title.
  const language = "pl";
  const pages = [
    { path: "/", head: homeHead, twin: buildHomeMd },
    { path: "/education", head: educationHead, twin: buildEducationMd },
    { path: "/contact", head: contactHead, twin: buildContactMd },
  ] as const;
  const sitemap = buildSitemapXml([]);
  const index = buildLlmsTxt([]);

  for (const { path, head: buildHead, twin: buildTwin } of pages) {
    const copy = staticPage(path, testLocalizer(language));
    const source = staticPage(path, SOURCE_LOCALIZER);
    const head = buildHead({ experienceList: [], educationList: [], ...testLocalizer(language) });
    const twin = twinDocument(buildTwin([]));
    const graph = graphOf(head.scripts[0]?.children);
    const pageNode = graph.find(
      (node) => node["url"] === copy.canonical && ["ProfilePage", "CollectionPage", "ContactPage"].some((type) => node["@type"] === type)
    );

    const metaContent = (key: string) => {
      const meta = metaOf(head);
      return meta.find((tag) => tag["property"] === key || tag["name"] === key)?.content;
    };
    const canonical = head.links?.find(({ rel }) => rel === "canonical")?.href;

    assert.strictEqual(canonical, copy.canonical, `${path} canonical`);
    assert.strictEqual(metaContent("og:url"), copy.canonical, `${path} og:url`);
    assert.include(twin, `canonical: ${JSON.stringify(source.canonical)}`, `${path} twin canonical`);
    assert.include(twin, `[Canonical HTML](${source.canonical})`, `${path} twin source link`);

    assert.strictEqual(metaContent("description"), copy.description, `${path} description`);
    assert.include(twin, `description: ${JSON.stringify(source.description)}`, `${path} twin description`);
    assert.strictEqual(metaContent("og:title"), copy.title, `${path} social title`);
    assert.isDefined(pageNode, `${path} JSON-LD page node`);
    assert.strictEqual(pageNode?.["name"], copy.title, `${path} JSON-LD title`);
    assert.strictEqual(pageNode?.["description"], copy.description, `${path} JSON-LD description`);
    assert.strictEqual(pageNode?.["inLanguage"], language, `${path} JSON-LD language`);
    assert.strictEqual(documentHeaders(language)["Content-Language"], language, `${path} HTTP language`);
    assert.include(twin, `lang: ${JSON.stringify(DEFAULT_LANGUAGE)}`, `${path} twin language`);

    // The sitemap and concise AI index cite this same canonical; the sitemap also discovers the
    // exact social image while the English-only index retrieves the source-language twin.
    const sitemapEntry = sitemap.split(`<loc>${copy.canonical}</loc>`)[1]?.split("</url>")[0] ?? "";
    assert.notStrictEqual(sitemapEntry, "", `${path} sitemap entry`);
    assert.include(sitemapEntry, `<image:loc>${metaContent("og:image")}</image:loc>`, `${path} sitemap image`);
    const sourceTwin = absoluteUrl(STATIC_PAGES[path].twinPath);
    const indexEntry = index.split("\n").find((line) => line.includes(`](${sourceTwin})`));
    assert.isDefined(indexEntry, `${path} AI index entry`);
    assert.include(indexEntry ?? "", `[HTML](${copy.canonical})`, `${path} AI index canonical`);
    assert.include(indexEntry ?? "", STATIC_PAGES[path].indexSummary, `${path} AI index summary`);

    // The branded document title is one template applied to each static page's own SEO title. Both
    // surfaces read it from BRANDED_TITLE, so a separator change cannot leave the twin's frontmatter
    // spelling the head's <title> a different way.
    assert.include(JSON.stringify(head.meta), JSON.stringify({ title: BRANDED_TITLE(copy.title) }));
    assert.include(twin, `title: ${JSON.stringify(BRANDED_TITLE(source.title))}`);
    // Every page advertises the single English Markdown twin, whatever language the head serves.
    const markdownLink = head.links.find(({ rel, type }) => rel === "alternate" && type === "text/markdown");
    assert.strictEqual(markdownLink?.href, absoluteUrl(STATIC_PAGES[path].twinPath));

    // The visible H1 reads the served static-page copy while the twin's H1 reads the English source;
    // nothing else pins the two together, so a drift between the rendered page and its
    // machine-readable twin would slip past every feature-local test.
    assert.strictEqual(copy.heading, testTranslate(language)(STATIC_PAGES[path].copy.heading), `${path} identity heading`);
    assert.include(twin, `# ${source.heading}`, `${path} twin H1`);
    const visible = renderToStaticMarkup(
      createElement(PageTitle, {
        heading: copy.heading,
        eyebrow: copy.heading,
        intro: copy.lead,
      })
    );
    assert.include(/<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(visible)?.[1] ?? "", copy.heading, `${path} visible H1`);
  }
});

it("every advertised download is published by the sitemap, the AI index and the education twin alike", () => {
  // DOWNLOADABLE_DOCUMENTS is declared once and projected onto three surfaces. Each surface's own
  // test checks its copy of the list, which cannot notice a document that a fourth projection
  // forgot; comparing the three outputs against each other is what actually catches a new download
  // appearing on one surface and going missing from another.
  const sitemap = buildSitemapXml([]);
  const index = buildLlmsTxt([]);
  const twin = twinDocument(buildEducationMd([]));

  for (const document of DOWNLOADABLE_DOCUMENTS) {
    const url = absoluteUrl(document.path);

    assert.include(sitemap, `<loc>${url}</loc>`);
    // The AI index renders it as a Markdown link under "Optional", the shared download list
    assert.include(index, `](${url})`);
    // The education twin renders the same list under its "Documents" section
    assert.include(twin, `](${url})`);
  }

  // Exactly three downloads, so a surface cannot quietly parse a longer or shorter list
  assert.strictEqual(DOWNLOADABLE_DOCUMENTS.length, 3);
});

it("every authored experience reaches the sitemap, the AI index and the home twin exactly once", () => {
  // The static pages and downloads are compared across surfaces by the tests above; experiences
  // were only sampled. This walks the real authored experience data so a filter or builder change that
  // drops one experience from one projection fails here rather than shipping a partial graph.
  const experiences = Schema.decodeUnknownSync(ExperienceList)(experienceEn);
  const sitemap = buildSitemapXml(experiences);
  const index = buildLlmsTxt(experiences);
  const home = twinDocument(buildHomeMd(experiences));

  const expectedCanonicals = new Set(experiences.map((experience) => experienceIdentity(experience, SOURCE_LOCALIZER).canonical));
  const expectedTwins = new Set(experiences.map((experience) => absoluteUrl(experienceIdentity(experience, SOURCE_LOCALIZER).twinPath)));
  assert.strictEqual(expectedCanonicals.size, experiences.length, "the authored experiences have duplicate canonical URLs");
  assert.strictEqual(expectedTwins.size, experiences.length, "the authored experiences have duplicate twin URLs");

  // Sitemap: remove the static pages and downloads, then compare the remainder as a set
  const sitemapLocations = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]!);
  const nonExperienceLocations = new Set([
    ...Record.keys(STATIC_PAGES).map((path) => absoluteUrl(path)),
    ...DOWNLOADABLE_DOCUMENTS.map(({ path }) => absoluteUrl(path)),
  ]);
  assert.deepStrictEqual(new Set(sitemapLocations.filter((location) => !nonExperienceLocations.has(location))), expectedCanonicals);

  // AI index and home twin: remove the static page twins, then compare the remaining Markdown links
  const pageTwinUrls = new Set(Record.keys(STATIC_PAGES).map((path) => absoluteUrl(STATIC_PAGES[path].twinPath)));
  const detailTwinsIn = (document: string) =>
    new Set(Array.from(document.matchAll(/\]\((https:\/\/[^)\s]+\.md)\)/g), (match) => match[1]!).filter((url) => !pageTwinUrls.has(url)));
  assert.deepStrictEqual(detailTwinsIn(index), expectedTwins);
  assert.deepStrictEqual(detailTwinsIn(home), expectedTwins);
});

it("a page's advertised twin URL is the very URL the twin route answers on", async () => {
  // The <head> names its twin with `link rel=alternate`; the twin response names itself with
  // Content-Location. The two are computed on opposite sides of the feature boundary — the head
  // builds the URL from the page's twin path, the twin response builds it from its own route — so
  // only comparing them catches a crawler following the head's link onto a document that denies
  // being the one that page advertised.
  const twinLocationOf = (head: PageHead) => head.links.find(({ rel, type }) => rel === "alternate" && type === "text/markdown")?.href;

  for (const language of ["en", "pl"] as const satisfies ReadonlyArray<SiteLanguage>) {
    // Keyed by PagePath rather than listed by hand, so a page added to STATIC_PAGES is a compile
    // error here until this test names its head too.
    const heads: Readonly<Record<PagePath, PageHead>> = {
      "/": homeHead({ experienceList: [], ...testLocalizer(language) }),
      "/education": educationHead({ educationList: [], ...testLocalizer(language) }),
      "/contact": contactHead(testLocalizer(language)),
    };

    for (const path of Record.keys(STATIC_PAGES)) {
      const response = machineDocument({
        kind: "twin",
        outcome: "ok",
        body: "",
        canonical: absoluteUrl(path),
        contentLocation: absoluteUrl(STATIC_PAGES[path].twinPath),
      });

      assert.strictEqual(twinLocationOf(heads[path]), response.headers.get("Content-Location"), `${path} (${language}) advertised twin URL`);
    }
  }

  // The detail page does the same off its SEO record, so the two surfaces agree for every page kind.
  const detail = experienceHead({ experience: sampleEmployment, ...testLocalizer("en") });
  const detailIdentity = experiencePageIdentity(sampleEmployment, testLocalizer("en"));
  const detailResponse = machineDocument({
    kind: "twin",
    outcome: "ok",
    body: "",
    canonical: detailIdentity.canonical,
    contentLocation: absoluteUrl(detailIdentity.twinPath),
  });

  assert.strictEqual(twinLocationOf(detail), detailResponse.headers.get("Content-Location"), "detail page advertised twin URL");
});
