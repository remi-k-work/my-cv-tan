import { assert, it } from "@effect/vitest";
import { experienceImageAlt, experiencePageIdentity, experienceSocialImage } from "@/features/experience/domain/page-identity";
import { BRANDED_TITLE, GLOBAL_SOCIAL_IMAGE, HOME_TITLE, HOME_URL, SITE_DESCRIPTION, SITE_NAME } from "@/domain/site";
import { INDEXABLE_ROBOTS } from "@/domain/constants";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { headTitle, metaContent } from "@/testing/head";
import { sampleEmployment, samplePortfolio } from "@/testing/fixtures";
import { initializeTranslations, testLocalizer } from "@/testing/translations";
import { contactHead, educationHead, experienceHead, homeHead } from "../page-heads";

await initializeTranslations();

const GLOBAL_IMAGE_ALT = "Portfolio collage showing web development skills and project screenshots";

it("a static page publishes its complete social card and machine-readable links", () => {
  const head = homeHead({ experienceList: [], ...SOURCE_LOCALIZER });
  const meta = Object.fromEntries(
    head.meta.flatMap((tag) => {
      if ("name" in tag) return [[tag.name, tag.content]];
      if ("property" in tag) return [[tag.property, tag.content]];
      return [];
    })
  );

  assert.deepStrictEqual(meta, {
    description: SITE_DESCRIPTION,
    robots: INDEXABLE_ROBOTS,
    "og:title": HOME_TITLE,
    "og:description": SITE_DESCRIPTION,
    "og:image": GLOBAL_SOCIAL_IMAGE.src,
    "og:image:alt": GLOBAL_IMAGE_ALT,
    "og:image:type": GLOBAL_SOCIAL_IMAGE.mime,
    "og:image:width": `${GLOBAL_SOCIAL_IMAGE.width}`,
    "og:image:height": `${GLOBAL_SOCIAL_IMAGE.height}`,
    "og:type": "website",
    "og:url": HOME_URL,
    "og:site_name": SITE_NAME,
    "og:locale": "en_US",
    "og:locale:alternate": "pl_PL",
    "twitter:card": "summary_large_image",
    "twitter:image": GLOBAL_SOCIAL_IMAGE.src,
    "twitter:image:alt": GLOBAL_IMAGE_ALT,
  });
  assert.strictEqual(headTitle(head), BRANDED_TITLE(HOME_TITLE));
  assert.deepStrictEqual(head.links, [
    { rel: "canonical", href: HOME_URL },
    { rel: "alternate", type: "text/markdown", href: `${HOME_URL}index.md` },
  ]);
  assert.strictEqual(head.meta.filter((tag) => "script:ld+json" in tag).length, 1);
});

it("an experience social card uses its dedicated JPEG and experience-specific alternative text", () => {
  const identity = experiencePageIdentity(sampleEmployment, SOURCE_LOCALIZER);
  const socialImage = experienceSocialImage(sampleEmployment.imageName);
  const head = experienceHead({ experience: sampleEmployment, ...SOURCE_LOCALIZER });
  const alt = experienceImageAlt(identity.title, SOURCE_LOCALIZER.translate);

  assert.strictEqual(metaContent(head, "property", "og:type"), "article");
  assert.strictEqual(metaContent(head, "property", "og:image"), socialImage.src);
  assert.strictEqual(metaContent(head, "name", "twitter:image"), socialImage.src);
  assert.strictEqual(metaContent(head, "property", "og:image:alt"), alt);
  assert.strictEqual(metaContent(head, "name", "twitter:image:alt"), alt);
  assert.strictEqual(metaContent(head, "property", "og:image:type"), socialImage.mime);
  assert.strictEqual(metaContent(head, "property", "og:image:width"), `${socialImage.width}`);
  assert.strictEqual(metaContent(head, "property", "og:image:height"), `${socialImage.height}`);
  assert.notStrictEqual(metaContent(head, "property", "og:image"), identity.screenshot.src);
});

it("every page head localizes shared prose and interpolates experience copy without leaking English", () => {
  const english = JSON.stringify(homeHead({ experienceList: [], ...testLocalizer("en") }));
  const englishSentinels = ["Full-Stack TypeScript Developer", "Web Development", "early-2000s web engineering roots", "Rzeszów, Poland"];
  const polishSentinels = ["Programista Full-Stack TypeScript", "Tworzenie Stron Internetowych", "Rzeszów, Polska"];
  for (const sentinel of englishSentinels) assert.include(english, sentinel);
  for (const sentinel of polishSentinels) assert.notInclude(english, sentinel);

  const localizer = testLocalizer("pl");
  const heads = [
    homeHead({ experienceList: [], ...localizer }),
    educationHead({ educationList: [], ...localizer }),
    contactHead(localizer),
    experienceHead({ experience: samplePortfolio, ...localizer }),
  ];

  for (const head of heads) {
    const serialized = JSON.stringify(head);
    for (const sentinel of englishSentinels) assert.notInclude(serialized, sentinel);
    for (const sentinel of polishSentinels) assert.include(serialized, sentinel);
    assert.notInclude(serialized, "{role}");
    assert.notInclude(serialized, "{company}");
    assert.notInclude(serialized, "{title}");
  }

  const experience = JSON.stringify(heads[3]);
  assert.include(experience, samplePortfolio.role);
  assert.include(experience, "Projekt osobisty: Full-Stack Developer");
  assert.include(experience, "Zrzut ekranu przedstawiający Projekt osobisty: Full-Stack Developer");
});
