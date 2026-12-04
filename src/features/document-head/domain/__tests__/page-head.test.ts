import { assert, it } from "@effect/vitest";
import { INDEXABLE_ROBOTS } from "@/lib/http";
import { initializeTranslations, testLocalizer } from "@/testing/translations";
import { contactHead, educationHead, experienceHead, homeHead } from "../page-head";
import { metaOf, tagContent } from "./readers";
import { sampleEducation, sampleEmployment, samplePortfolio } from "@/testing/fixtures";
import { contextOf, graphOf, nodeOf } from "@/features/jsonld/domain/__tests__/fixtures";
import type { PageHead } from "../models";
import { SITE_NAME } from "@/domain/site";

await initializeTranslations();

const language = "en" as const;

const contentCases: ReadonlyArray<{
  readonly name: string;
  readonly head: PageHead;
  readonly canonical: string;
  readonly twinPath: string;
  readonly ogType: string;
}> = [
  {
    name: "home",
    head: homeHead({ experienceList: [], ...testLocalizer(language) }),
    canonical: "https://www.remiforge.dev/",
    twinPath: "https://www.remiforge.dev/index.md",
    ogType: "website",
  },
  {
    name: "education",
    head: educationHead({ educationList: sampleEducation, ...testLocalizer(language) }),
    canonical: "https://www.remiforge.dev/education",
    twinPath: "https://www.remiforge.dev/education.md",
    ogType: "website",
  },
  {
    name: "contact",
    head: contactHead(testLocalizer(language)),
    canonical: "https://www.remiforge.dev/contact",
    twinPath: "https://www.remiforge.dev/contact.md",
    ogType: "website",
  },
  {
    name: "experience-employment",
    head: experienceHead({ experience: sampleEmployment, ...testLocalizer(language) }),
    canonical: "https://www.remiforge.dev/sample-role",
    twinPath: "https://www.remiforge.dev/sample-role.md",
    ogType: "article",
  },
  {
    name: "experience-portfolio",
    head: experienceHead({ experience: samplePortfolio, ...testLocalizer(language) }),
    canonical: "https://www.remiforge.dev/sample-role",
    twinPath: "https://www.remiforge.dev/sample-role.md",
    ogType: "article",
  },
];

it("every content head publishes one title, description, robots directive and canonical", () => {
  for (const { name, head, canonical, twinPath, ogType } of contentCases) {
    const tags = metaOf(head);
    const title = head.meta.find((tag) => "title" in tag);
    const branded = title !== undefined && "title" in title ? title.title : undefined;

    assert.include(branded ?? "", "Remi Forge ● ", `${name} brands its title`);
    assert.strictEqual(tagContent(tags, "name", "robots"), INDEXABLE_ROBOTS, `${name} is indexable`);
    assert.strictEqual(head.links?.[0]?.href, canonical, `${name} canonical link`);
    assert.strictEqual(head.links?.[0]?.rel, "canonical", `${name} canonical rel`);
    assert.strictEqual(head.links?.[1]?.href, twinPath, `${name} twin link`);
    assert.strictEqual(tagContent(tags, "property", "og:type"), ogType, `${name} og:type`);
    assert.strictEqual(tagContent(tags, "property", "og:url"), canonical, `${name} og:url equals canonical`);

    for (const key of ["title", "description", "robots"] as const) {
      const matches = head.meta.filter((tag) => ("title" in tag && key === "title") || ("name" in tag && tag.name === key));
      assert.strictEqual(matches.length, 1, `${name} declares ${key} exactly once`);
    }

    assert.strictEqual(head.scripts?.length, 1, `${name} publishes one script`);
    const script = head.scripts?.[0]?.children;
    assert.strictEqual(contextOf(script), "https://schema.org", `${name} declares the vocabulary`);
    assert.isDefined(nodeOf(graphOf(script), "WebSite"), `${name} merges the site entity`);
    assert.isDefined(nodeOf(graphOf(script), "Person"), `${name} merges the person entity`);
  }
});

it("experienceHead is the only article head, and it names its kind and card facts", () => {
  const article = metaOf(experienceHead({ experience: samplePortfolio, ...testLocalizer(language) }));
  assert.strictEqual(tagContent(article, "property", "og:type"), "article");
  assert.strictEqual(tagContent(article, "property", "article:section"), "portfolio");
  assert.include(tagContent(article, "property", "article:author") ?? "", "https://www.remiforge.dev/");
  assert.strictEqual(tagContent(article, "property", "article:publisher"), "https://www.remiforge.dev/");

  const employment = experienceHead({ experience: sampleEmployment, ...testLocalizer(language) });
  assert.strictEqual(tagContent(metaOf(employment), "property", "article:section"), "employment");

  const listPages = [
    homeHead({ experienceList: [], ...testLocalizer("en") }),
    educationHead({ educationList: [], ...testLocalizer("en") }),
    contactHead({ ...testLocalizer("en") }),
  ];
  for (const head of listPages) {
    assert.include(JSON.stringify(head.meta), '"property":"og:type","content":"website"');
    assert.notInclude(JSON.stringify(head.meta), "article:author");
  }

  // Authored years are display strings, not ISO dates.
  const dated = JSON.stringify(experienceHead({ experience: { ...samplePortfolio, year: "Too Long" }, ...testLocalizer("en") }).meta);
  assert.notInclude(dated, "article:published_time");
  assert.notInclude(dated, "datePublished");
  assert.notInclude(dated, '"name":"keywords"');
  assert.notInclude(dated, "article:tag");
});

it("each social card's alt describes the picture that card actually shows", () => {
  const contentOf = (head: PageHead, tag: "og:image" | "og:image:alt" | "twitter:image" | "twitter:image:alt") =>
    tagContent(metaOf(head), tag.startsWith("og:") ? "property" : "name", tag);

  const head = experienceHead({ experience: samplePortfolio, ...testLocalizer("en") });
  assert.include(contentOf(head, "og:image") ?? "", "01-a.webp");
  assert.strictEqual(contentOf(head, "og:image:alt"), "Screenshot of Portfolio project: Full-Stack Developer");
  assert.strictEqual(contentOf(head, "twitter:image"), contentOf(head, "og:image"));
  assert.strictEqual(contentOf(head, "twitter:image:alt"), contentOf(head, "og:image:alt"));

  const polish = experienceHead({ experience: samplePortfolio, ...testLocalizer("pl") });
  assert.strictEqual(contentOf(polish, "og:image:alt"), "Zrzut ekranu przedstawiający Projekt osobisty: Full-Stack Developer");

  assert.include(contentOf(head, "og:image:alt") ?? "", "Full-Stack Developer");
  assert.notStrictEqual(contentOf(head, "og:image:alt"), "Full-Stack Developer");

  const staticHead = homeHead({ experienceList: [], ...testLocalizer("en") });
  assert.include(contentOf(staticHead, "og:image") ?? "", "opengraph-image.jpg");
  assert.strictEqual(contentOf(staticHead, "og:image:alt"), "Portfolio collage showing web development skills and project screenshots");
  assert.strictEqual(
    contentOf(homeHead({ experienceList: [], ...testLocalizer("pl") }), "og:image:alt"),
    "Kolaż portfolio przedstawiający umiejętności tworzenia stron i zrzuty projektów"
  );
});

it("the static heads publish shared card facts and locale alternates", () => {
  const alternatesOf = (head: PageHead) =>
    metaOf(head)
      .filter((tag) => tag.property === "og:locale:alternate")
      .map((tag) => tag.content);

  const english = homeHead({ experienceList: [], ...testLocalizer("en") });
  const englishTags = metaOf(english);
  assert.strictEqual(tagContent(englishTags, "property", "og:site_name"), SITE_NAME);
  assert.strictEqual(tagContent(englishTags, "name", "twitter:card"), "summary_large_image");
  assert.deepStrictEqual(alternatesOf(english), ["pl_PL"]);
  assert.deepStrictEqual(alternatesOf(homeHead({ experienceList: [], ...testLocalizer("pl") })), ["en_US"]);
});
