// Characterization snapshot of every localized SEO/GEO surface *before* the simplification
//
// These tests deliberately pin today's exact EN/PL output, not the current implementation: the point
// is that any change during Phase A shows up as a diff here first; each block names the step that is
// expected to change it; a failure without such a note is a regression, not an intended change
//
// Page copy is resolved from the real static-page catalogue (the authored data the site serves) so the
// assertions describe what the site publishes, not a test-only fixture

import { assert, describe, it } from "@effect/vitest";
import { STATIC_PAGES, STATIC_PAGE_PATHS, staticPageCopy } from "@/domain/pages";
import { contactHead, educationHead, experienceHead, homeHead } from "@/features/document-head/domain/page-head";
import { notFoundHead, unavailableHead } from "@/features/document-head/domain/fallback";
import { metaOf, tagContent } from "@/features/document-head/domain/__tests__/readers";
import { graphOf, nodeOf } from "@/features/jsonld/domain/__tests__/fixtures";
import { buildContactMd, buildEducationMd, buildExperienceMd, buildHomeMd } from "@/features/markdown/domain/twins";
import { twinDocument } from "@/features/markdown/domain/format";
import { escapeMd, escapeMdInline } from "@/features/markdown/domain/escape";
import { NOT_FOUND_TWIN, UNAVAILABLE_MARKDOWN_BODY } from "@/features/markdown/domain/fallback";
import { buildLlmsTxt } from "@/features/discovery/domain/llms";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { experienceSeo } from "@/features/experience/domain/seo";
import { DOWNLOADABLE_DOCUMENTS } from "@/domain/discovery";
import { absoluteUrl } from "@/domain/urls";
import { INDEXABLE_ROBOTS, NOINDEX_FOLLOW } from "@/domain/http";
import { CONTACT_PATH, DEFAULT_LANGUAGE, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";
import { initializeTranslations } from "@/testing/translations";
import { translationFor } from "@/lib/gt-translations";
import { sampleEducation, sampleEmployment, samplePortfolio } from "@/testing/fixtures";

// The heads resolve their copy through the primed dictionary, so the snapshot reads the same
// translations a request does instead of the unprimed English fallback
await initializeTranslations();

// types
import type { PageHead } from "@/features/document-head/domain/models";
import type { PagePath, PreferredLanguage } from "@/domain/models";

const HEADS: { readonly [P in PagePath]: (preferredLanguage: PreferredLanguage) => PageHead } = {
  [HOME_PATH]: (preferredLanguage) => homeHead({ experienceList: [], ...translationFor(preferredLanguage) }),
  [EDUCATION_PATH]: (preferredLanguage) => educationHead({ educationList: [], ...translationFor(preferredLanguage) }),
  [CONTACT_PATH]: (preferredLanguage) => contactHead(translationFor(preferredLanguage)),
};

const metaContent = (head: PageHead, key: "name" | "property", value: string) => tagContent(metaOf(head), key, value);

const markdownLinkOf = (head: PageHead) => head.links.find(({ rel, type }) => rel === "alternate" && type === "text/markdown")?.href;

// The authored head copy, frozen verbatim. Step B4 collapsed English and Polish into one `msg`
// source per page; the dictionary now supplies the Polish, and this snapshot stays the ground truth
// the refactor must reproduce (the education title converges on the navigation label by design)
const STATIC_HEAD_EXPECTED = {
  [HOME_PATH]: {
    en: {
      title: "Web Developer in Rzeszów, Poland",
      description: "Remi Forge is a web developer in Rzeszów, Poland, building modern web applications with React, TypeScript, and full-stack tools.",
    },
    pl: {
      title: "Programista Stron Internetowych w Rzeszowie",
      // Kept under the 160-character meta-description cap the catalogue test enforces
      description:
        "Remi Forge to twórca stron internetowych z Rzeszowa, który zajmuje się budowaniem aplikacji webowych przy użyciu React, TypeScript i narzędzi full-stack.",
    },
  },
  [EDUCATION_PATH]: {
    en: {
      title: "Education & Certificates",
      description: "Explore Remi Forge's Interactive Media degree, computer science studies, and web development certificates.",
    },
    pl: {
      // Step B4 unifies the page title with the navigation label both under the one English source
      // "Education & Certificates", so its Polish is the dictionary's "Edukacja i Certyfikaty".
      title: "Edukacja i Certyfikaty",
      description: "Poznaj wykształcenie Remiego Forge: studia z informatyki, dyplom z mediów interaktywnych i certyfikaty.",
    },
  },
  [CONTACT_PATH]: {
    en: {
      title: "Contact",
      description: "Contact Remi Forge in Rzeszów, Poland about web development, collaboration, or project opportunities.",
    },
    pl: {
      title: "Kontakt",
      description: "Skontaktuj się z Remim Forge w sprawie tworzenia stron internetowych, współpracy lub projektów.",
    },
  },
} as const;

describe("static page heads keep their authored EN/PL copy", () => {
  for (const pagePath of STATIC_PAGE_PATHS) {
    for (const language of ["en", "pl"] as const) {
      it(`${pagePath} (${language})`, () => {
        const expected = STATIC_HEAD_EXPECTED[pagePath][language];
        const head = HEADS[pagePath](language);

        assert.strictEqual(metaContent(head, "property", "og:title"), expected.title);
        assert.strictEqual(metaContent(head, "name", "description"), expected.description);
        assert.deepStrictEqual(head.meta[0], { title: `Remi Forge ● ${expected.title}` });
        assert.strictEqual(metaContent(head, "name", "robots"), INDEXABLE_ROBOTS);

        const canonical = absoluteUrl(pagePath);
        assert.strictEqual(head.links.find(({ rel }) => rel === "canonical")?.href, canonical);
        // Every head advertises the single English twin, whatever language the page serves.
        assert.strictEqual(markdownLinkOf(head), absoluteUrl(STATIC_PAGES[pagePath].mdHref));

        const graph = graphOf(head.scripts?.[0]?.children);
        const pageNode = graph.find((node) => node["url"] === canonical && ["ProfilePage", "CollectionPage", "ContactPage"].includes(String(node["@type"])));
        assert.isDefined(pageNode, `${pagePath} JSON-LD page node`);
        assert.strictEqual(pageNode?.["name"], expected.title);
        assert.strictEqual(pageNode?.["description"], expected.description);
        assert.strictEqual(pageNode?.["inLanguage"], language);
      });
    }
  }
});

describe("experience heads and graphs keep their EN/PL identity", () => {
  it("employment EN", () => {
    const head = experienceHead({ experience: sampleEmployment, ...translationFor("en") });
    const graph = graphOf(head.scripts?.[0]?.children);
    const page = nodeOf(graph, "WebPage");
    const role = nodeOf(graph, "EmployeeRole");

    assert.strictEqual(metaContent(head, "property", "og:title"), "Full-Stack Developer at Sample Co");
    assert.strictEqual(metaContent(head, "name", "description"), "Built things with **care** and #hashtags.");
    assert.strictEqual(page?.["name"], "Full-Stack Developer at Sample Co");
    assert.strictEqual(page?.["inLanguage"], "en");
    assert.strictEqual(role?.["@type"], "EmployeeRole");
    assert.isUndefined(nodeOf(graph, "Article"));
    assert.strictEqual(nodeOf(graph, "Organization", "#organization")?.["name"], "Sample Co");
  });

  it("employment PL", () => {
    const head = experienceHead({ experience: sampleEmployment, ...translationFor("pl") });
    const graph = graphOf(head.scripts?.[0]?.children);
    const page = nodeOf(graph, "WebPage");

    assert.strictEqual(metaContent(head, "property", "og:title"), "Full-Stack Developer w Sample Co");
    assert.strictEqual(page?.["inLanguage"], "pl");
    assert.strictEqual(metaContent(head, "property", "og:image:alt"), "Zrzut ekranu przedstawiający Full-Stack Developer w Sample Co");
  });

  it("portfolio EN and PL", () => {
    const en = experienceHead({ experience: samplePortfolio, ...translationFor("en") });
    const pl = experienceHead({ experience: samplePortfolio, ...translationFor("pl") });

    // Step C4 intentionally changed the English portfolio headline from the bare role to the
    // sentence the Polish page always showed: the headline is now one `msg` source in both
    // languages, with the role interpolated, instead of an English/Polish branch in TypeScript.
    assert.strictEqual(metaContent(en, "property", "og:title"), "Personal project: Full-Stack Developer");
    assert.strictEqual(metaContent(en, "property", "article:section"), "portfolio");
    assert.strictEqual(metaContent(pl, "property", "og:title"), "Projekt osobisty: Full-Stack Developer");
    assert.strictEqual(metaContent(pl, "property", "og:image:alt"), "Zrzut ekranu przedstawiający Projekt osobisty: Full-Stack Developer");
  });
});

describe("error heads (404/503) keep their EN/PL envelope", () => {
  it("not-found EN and PL", () => {
    const en = notFoundHead(translationFor("en"));
    assert.deepStrictEqual(en.meta[0], { title: "Remi Forge ● Not Found" });
    assert.strictEqual(metaContent(en, "name", "description"), "The requested page could not be found.");
    assert.strictEqual(metaContent(en, "name", "robots"), NOINDEX_FOLLOW);
    assert.deepStrictEqual(en.links, []);
    // Step A5 removed every JSON-LD entity from error heads: a noindex 404 is not site content.
    assert.deepStrictEqual(en.scripts, []);

    const pl = notFoundHead(translationFor("pl"));
    assert.deepStrictEqual(pl.meta[0], { title: "Remi Forge ● Nie znaleziono" });
    assert.strictEqual(metaContent(pl, "name", "description"), "Nie znaleziono żądanej strony.");
  });

  it("unavailable EN and PL", () => {
    const en = unavailableHead("/contact", translationFor("en"));
    assert.deepStrictEqual(en.meta[0], { title: "Remi Forge ● Page unavailable" });
    assert.strictEqual(metaContent(en, "name", "description"), "This page is temporarily unavailable.");
    assert.deepStrictEqual(en.links, [{ rel: "canonical", href: "https://www.remiforge.dev/contact" }]);
    // Step A5 removed the 503 head's JSON-LD too.
    assert.deepStrictEqual(en.scripts, []);

    const pl = unavailableHead("/contact", translationFor("pl"));
    assert.deepStrictEqual(pl.meta[0], { title: "Remi Forge ● Strona niedostępna" });
    assert.strictEqual(metaContent(pl, "name", "description"), "Ta strona jest tymczasowo niedostępna.");
  });
});

describe(".md twins are English source documents", () => {
  it("home twin", () => {
    const copy = staticPageCopy(HOME_PATH, translationFor(DEFAULT_LANGUAGE));
    const twin = twinDocument(buildHomeMd({ experienceList: [sampleEmployment] }));

    assert.include(twin, `# ${escapeMdInline(copy.heading)}`);
    assert.include(twin, `> ${escapeMdInline(copy.description)}`);
    assert.include(twin, escapeMd(copy.intro));
    assert.include(twin, `lang: ${JSON.stringify(DEFAULT_LANGUAGE)}`);
    assert.include(twin, `canonical: ${JSON.stringify(copy.canonical)}`);
    assert.include(twin, `type: "overview"`);
    // Q14 renamed the shared twin navigation heading from "Pages" to "Related documents"
    assert.include(twin, `## ${escapeMdInline("Related documents")}`);
    assert.strictEqual(copy.intro, STATIC_PAGES[HOME_PATH].copy.intro);
  });

  it("education twin", () => {
    const copy = staticPageCopy(EDUCATION_PATH, translationFor(DEFAULT_LANGUAGE));
    const twin = twinDocument(buildEducationMd({ educationList: sampleEducation }));

    assert.include(twin, `# ${escapeMdInline(copy.heading)}`);
    assert.include(twin, `type: "education"`);
    assert.include(twin, `## ${escapeMdInline("Documents")}`);
    assert.include(twin, "Pratt Institute");
  });

  it("contact twin", () => {
    const copy = staticPageCopy(CONTACT_PATH, translationFor(DEFAULT_LANGUAGE));
    const twin = twinDocument(buildContactMd({}));

    assert.include(twin, `# ${escapeMdInline(copy.heading)}`);
    assert.include(twin, `type: "contact"`);
    assert.include(twin, `## ${escapeMdInline("Channels")}`);
    assert.include(twin, "Email: remi.k.work@proton.me");
  });

  it("experience twin", () => {
    const seo = experienceSeo({ experience: sampleEmployment, ...translationFor(DEFAULT_LANGUAGE) });
    const twin = twinDocument(buildExperienceMd({ seo }));

    assert.include(twin, `# ${escapeMdInline(seo.title)}`);
    assert.include(twin, `lang: ${JSON.stringify(DEFAULT_LANGUAGE)}`);
    assert.include(twin, `type: "work-experience"`);
    assert.include(twin, `## ${escapeMdInline("Overview")}`);
  });
});

describe("error Markdown keeps its current prose", () => {
  it("not-found body is one message plus a home link", () => {
    // Step A5 collapsed the four address/slug prose variants into one English message plus the
    // shared dead-end escape.
    const { facts, body } = NOT_FOUND_TWIN;
    assert.include(body, "# Not Found");
    assert.strictEqual(facts.description, "No page for this address.");
    assert.include(body, "No page for this address.");
    assert.include(body, "[Home page](https://www.remiforge.dev/index.md)");
  });

  it("unavailable body keeps its EN message and adds the home link", () => {
    const body = UNAVAILABLE_MARKDOWN_BODY;
    assert.include(body, "# Content temporarily unavailable");
    assert.include(body, "The required portfolio content could not be loaded. Please try again shortly.");
    assert.include(body, "[Home page](https://www.remiforge.dev/index.md)");
  });
});

describe("llms.txt keeps its current discovery structure", () => {
  it("EN source document", () => {
    const txt = buildLlmsTxt([sampleEmployment]);

    assert.include(txt, "# Remi Forge");
    assert.include(txt, "## Pages");
    assert.include(txt, "- Website: https://www.remiforge.dev");
    assert.include(txt, "- Based in: Rzeszów, Poland (PL)");
    assert.include(txt, "## Work Experience");
    assert.include(txt, "## Optional");
    // Step A3 removed the llms-full.txt pointer and the document itself; Step A4 trimmed the
    // Discovery section that listed robots.txt and sitemap.xml.
    assert.notInclude(txt, "## Discovery");
    assert.notInclude(txt, "llms-full.txt");
    assert.notInclude(txt, "?lang=");
  });
});

describe("sitemap.xml keeps its current entries", () => {
  it("static, image, experience and download entries", () => {
    const xml = buildSitemapXml([sampleEmployment]);

    for (const path of STATIC_PAGE_PATHS) assert.include(xml, `<loc>${absoluteUrl(path)}</loc>`);
    assert.include(xml, "<image:loc>https://www.remiforge.dev/opengraph-image.jpg</image:loc>");
    assert.include(xml, "<loc>https://www.remiforge.dev/sample-role</loc>");
    assert.include(xml, "<image:loc>https://www.remiforge.dev/images/01-a.webp</image:loc>");
    for (const { href } of DOWNLOADABLE_DOCUMENTS) assert.include(xml, `<loc>${absoluteUrl(href)}</loc>`);
  });
});
