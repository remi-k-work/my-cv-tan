// Cross-surface integration: the HTML head, the JSON-LD graph, the Markdown twin, the sitemap and
// the AI index are five projections of one page identity; each feature tests its own projection;
// nothing but this test can catch the projections disagreeing, so it lives at the feature root
// rather than inside any one feature

import { assert, it } from "@effect/vitest";
import { Schema } from "effect";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { contactHead, educationHead, experienceHead, homeHead } from "@/features/document-head/domain/page-head";
import { STATIC_PAGES, STATIC_PAGE_PATHS, staticPageCopy } from "@/domain/pages";
import { ExperienceIdentity } from "@/features/experience/ui/experience-identity";
import { PageTitle } from "@/ui/page-title";
import { BRANDED_TITLE } from "@/domain/site";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/discovery";
import { absoluteUrl } from "@/domain/urls";
import { documentHeaders } from "@/lib/http-response";
import { DEFAULT_LANGUAGE } from "@/domain/constants";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { mdResponse } from "@/features/markdown/services/responses";
import { buildLlmsTxt } from "@/features/discovery/domain/llms";
import { buildContactMd, buildEducationMd, buildExperienceMd, buildHomeMd } from "@/features/markdown/domain/twins";
import { twinDocument } from "@/features/markdown/domain/format";
import { sampleEmployment } from "@/testing/fixtures";
import { initializeTranslations } from "@/testing/translations";
import { translateFor, translationFor } from "@/lib/gt-translations";
import { graphOf } from "@/features/jsonld/domain/__tests__/fixtures";
import { metaOf } from "@/features/document-head/domain/__tests__/readers";
import type { PagePath, PreferredLanguage } from "@/domain/models";
import type { PageHead } from "@/features/document-head/domain/models";
import { experienceImageAlt, experienceSeo, experienceSourceIdentity } from "@/features/experience/domain/seo";
import { ExperienceList } from "@/features/experience/domain/models";
import experienceEn from "@/assets/data/en/experience.json";

// The static heads resolve copy through the primed dictionary, just as the root loader primes it
await initializeTranslations();

it("the head, JSON-LD, Markdown twin and visible detail heading share one experience identity", () => {
  const preferredLanguage = "pl";
  const seo = experienceSeo({ experience: sampleEmployment, ...translationFor(preferredLanguage) });
  const source = experienceSeo({ experience: sampleEmployment, ...translationFor(DEFAULT_LANGUAGE) });
  const head = experienceHead({ experience: sampleEmployment, ...translationFor(preferredLanguage) });
  const graph = graphOf(head.scripts?.[0]?.children);
  const webPage = graph.find((node) => node["@type"] === "WebPage");
  const twin = twinDocument(buildExperienceMd({ seo: source }));

  const metaContent = (key: string) => {
    const meta = metaOf(head);
    return meta.find((tag) => tag["property"] === key || tag["name"] === key)?.content;
  };

  // One headline: the og:title, the WebPage node and the twin's H1.
  assert.strictEqual(metaContent("og:title"), seo.title);
  assert.strictEqual(webPage?.["name"], seo.title);
  assert.include(twin, `# ${source.title}`);

  // One description: the meta description, the WebPage node, and the twin frontmatter plus pull
  // quote. The twin reuses the excerpt verbatim rather than summarizing the body a second way.
  assert.strictEqual(metaContent("description"), seo.description);
  assert.strictEqual(webPage?.["description"], seo.description);
  assert.include(twin, `description: ${JSON.stringify(source.description)}`);

  // One language: the HTTP envelope and WebPage node follow the served HTML language, while the
  // Markdown twin is always the English source document.
  assert.strictEqual(documentHeaders(seo.preferredLanguage)["Content-Language"], seo.preferredLanguage);
  assert.strictEqual(webPage?.["inLanguage"], seo.preferredLanguage);
  assert.include(twin, `lang: ${JSON.stringify(DEFAULT_LANGUAGE)}`);

  // One canonical: the <link>, og:url, the WebPage url and the twin frontmatter.
  assert.strictEqual(head.links?.find(({ rel }) => rel === "canonical")?.href, seo.canonical);
  assert.strictEqual(metaContent("og:url"), seo.canonical);
  assert.strictEqual(webPage?.["url"], seo.canonical);
  assert.include(twin, `canonical: ${JSON.stringify(seo.canonical)}`);
  assert.include(twin, `[Canonical HTML](${seo.canonical})`);

  // The route's visible H1 uses this same localized headline rather than the homepage heading.
  const identity = renderToStaticMarkup(createElement(ExperienceIdentity, { experience: sampleEmployment, heading: seo.title, headingLevel: 1 }));
  assert.include(identity, `<h1 class="text-xl">${seo.title}</h1>`);

  // One screenshot: the social card, JSON-LD and queryable twin facts name the same verified file.
  const primaryImage = webPage?.["primaryImageOfPage"] as { readonly url?: string } | undefined;
  assert.strictEqual(primaryImage?.url, metaContent("og:image"));
  assert.include(metaContent("og:image") ?? "", "/images/01-a.webp");
  assert.include(twin, `image: ${JSON.stringify(metaContent("og:image"))}`);
  assert.include(twin, `image_alt: ${JSON.stringify(experienceImageAlt(source.title, translateFor(DEFAULT_LANGUAGE)))}`);

  // The repository stays structured in both machine-readable representations, not just a body link.
  assert.include(twin, `repository: "https://github.com/example/repo"`);
  assert.include(JSON.stringify(webPage?.relatedLink), "https://github.com/example/repo");

  // Crawl discovery names the same canonical and verified image, never a separately rebuilt URL.
  const sitemapEntry = buildSitemapXml([sampleEmployment]).split(`<loc>${seo.canonical}</loc>`)[1]?.split("</url>")[0] ?? "";
  assert.notStrictEqual(sitemapEntry, "");
  assert.include(sitemapEntry, `<image:loc>${metaContent("og:image")}</image:loc>`);
  const index = buildLlmsTxt([sampleEmployment]);
  assert.include(index, `](${absoluteUrl(seo.markdownPath)})`);
  assert.include(index, `[HTML](${seo.canonical})`);
});

it("each static page's head, JSON-LD graph and English twin publish one canonical, description and language", () => {
  // The static half of the same agreement: the head and its graph read the catalogue identity for
  // the served language, while the Markdown twin is always the English source document. No surface
  // rebuilds a URL or substitutes a visible heading for its SEO title.
  const preferredLanguage = "pl";
  const pages = [
    { path: "/", head: homeHead, twin: buildHomeMd },
    { path: "/education", head: educationHead, twin: buildEducationMd },
    { path: "/contact", head: contactHead, twin: buildContactMd },
  ] as const;
  const sitemap = buildSitemapXml([]);
  const index = buildLlmsTxt([]);

  for (const { path, head: buildHead, twin: buildTwin } of pages) {
    const copy = staticPageCopy(path, translationFor(preferredLanguage));
    const source = staticPageCopy(path, translationFor(DEFAULT_LANGUAGE));
    const head = buildHead({ experienceList: [], educationList: [], ...translationFor(preferredLanguage) });
    const twin = twinDocument(buildTwin({ experienceList: [], educationList: [] }));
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
    assert.strictEqual(pageNode?.["inLanguage"], preferredLanguage, `${path} JSON-LD language`);
    assert.strictEqual(documentHeaders(preferredLanguage)["Content-Language"], preferredLanguage, `${path} HTTP language`);
    assert.include(twin, `lang: ${JSON.stringify(DEFAULT_LANGUAGE)}`, `${path} twin language`);

    // The sitemap and concise AI index cite this same canonical; the sitemap also discovers the
    // exact social image while the English-only index retrieves the source-language twin.
    const sitemapEntry = sitemap.split(`<loc>${copy.canonical}</loc>`)[1]?.split("</url>")[0] ?? "";
    assert.notStrictEqual(sitemapEntry, "", `${path} sitemap entry`);
    assert.include(sitemapEntry, `<image:loc>${metaContent("og:image")}</image:loc>`, `${path} sitemap image`);
    const sourceTwin = absoluteUrl(STATIC_PAGES[path].mdHref);
    const indexEntry = index.split("\n").find((line) => line.includes(`](${sourceTwin})`));
    assert.isDefined(indexEntry, `${path} AI index entry`);
    assert.include(indexEntry ?? "", `[HTML](${copy.canonical})`, `${path} AI index canonical`);
    assert.include(indexEntry ?? "", STATIC_PAGES[path].indexSummary, `${path} AI index summary`);

    // The branded document title is one template applied to the catalogue's own SEO title. Both
    // surfaces read it from BRANDED_TITLE, so a separator change cannot leave the twin's frontmatter
    // spelling the head's <title> a different way.
    assert.include(JSON.stringify(head.meta), JSON.stringify({ title: BRANDED_TITLE(copy.title) }));
    assert.include(twin, `title: ${JSON.stringify(BRANDED_TITLE(source.title))}`);
    // Every page advertises the single English Markdown twin, whatever language the head serves.
    const markdownLink = head.links.find(({ rel, type }) => rel === "alternate" && type === "text/markdown");
    assert.strictEqual(markdownLink?.href, absoluteUrl(STATIC_PAGES[path].mdHref));

    // The visible H1 reads the served catalogue copy while the twin's H1 reads the English source;
    // nothing else pins the two together, so a drift between the rendered page and its
    // machine-readable twin would slip past every feature-local test.
    assert.strictEqual(copy.heading, translateFor(preferredLanguage)(STATIC_PAGES[path].copy.heading), `${path} identity heading`);
    assert.include(twin, `# ${source.heading}`, `${path} twin H1`);
    const visible = renderToStaticMarkup(
      createElement(PageTitle, {
        heading: copy.heading,
        eyebrow: copy.heading,
        intro: copy.intro,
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
  const twin = twinDocument(buildEducationMd({ educationList: [] }));

  for (const document of DOWNLOADABLE_DOCUMENTS) {
    const url = absoluteUrl(document.href);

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
  // were only sampled. This walks the real authored catalogue so a filter or builder change that
  // drops one experience from one projection fails here rather than shipping a partial graph.
  const experiences = Schema.decodeUnknownSync(ExperienceList)(experienceEn);
  const sitemap = buildSitemapXml(experiences);
  const index = buildLlmsTxt(experiences);
  const home = twinDocument(buildHomeMd({ experienceList: experiences }));

  const expectedCanonicals = new Set(experiences.map((experience) => experienceSourceIdentity(experience).canonical));
  const expectedTwins = new Set(
    experiences.map((experience) => absoluteUrl(experienceSourceIdentity(experience).markdownPath))
  );
  assert.strictEqual(expectedCanonicals.size, experiences.length, "the authored catalogue has duplicate canonical URLs");
  assert.strictEqual(expectedTwins.size, experiences.length, "the authored catalogue has duplicate twin URLs");

  // Sitemap: remove the static pages and downloads, then compare the remainder as a set
  const sitemapLocations = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]!);
  const nonExperienceLocations = new Set([
    ...STATIC_PAGE_PATHS.map((path) => absoluteUrl(path)),
    ...DOWNLOADABLE_DOCUMENTS.map(({ href }) => absoluteUrl(href)),
  ]);
  assert.deepStrictEqual(new Set(sitemapLocations.filter((location) => !nonExperienceLocations.has(location))), expectedCanonicals);

  // AI index and home twin: remove the static page twins, then compare the remaining Markdown links
  const pageTwinUrls = new Set(STATIC_PAGE_PATHS.map((path) => absoluteUrl(STATIC_PAGES[path].mdHref)));
  const detailTwinsIn = (document: string) =>
    new Set(
      Array.from(document.matchAll(/\]\((https:\/\/[^)\s]+\.md)\)/g), (match) => match[1]!).filter(
        (url) => !pageTwinUrls.has(url)
      )
    );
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

  for (const preferredLanguage of ["en", "pl"] as const satisfies ReadonlyArray<PreferredLanguage>) {
    // Keyed by PagePath rather than listed by hand, so a page added to the catalogue is a compile
    // error here until this test names its head too.
    const heads: Readonly<Record<PagePath, PageHead>> = {
      "/": homeHead({ experienceList: [], ...translationFor(preferredLanguage) }),
      "/education": educationHead({ educationList: [], ...translationFor(preferredLanguage) }),
      "/contact": contactHead(translationFor(preferredLanguage)),
    };

    for (const path of STATIC_PAGE_PATHS) {
      const response = mdResponse({ body: "", canonical: absoluteUrl(path), markdownPath: STATIC_PAGES[path].mdHref });

      assert.strictEqual(twinLocationOf(heads[path]), response.headers.get("Content-Location"), `${path} (${preferredLanguage}) advertised twin URL`);
    }
  }

  // The detail page does the same off its SEO record, so the two surfaces agree for every page kind.
  const detail = experienceHead({ experience: sampleEmployment, ...translationFor("en") });
  const detailResponse = mdResponse({
    body: "",
    canonical: experienceSeo({ experience: sampleEmployment, ...translationFor("en") }).canonical,
    markdownPath: experienceSeo({ experience: sampleEmployment, ...translationFor("en") }).markdownPath,
  });

  assert.strictEqual(twinLocationOf(detail), detailResponse.headers.get("Content-Location"), "detail page advertised twin URL");
});
