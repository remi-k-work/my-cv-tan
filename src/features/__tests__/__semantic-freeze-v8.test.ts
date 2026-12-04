// Temporary refactor guard: compare every published projection with the recorded semantic baseline.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { assert, it } from "@effect/vitest";
import { contactHead, educationHead, experienceHead, homeHead } from "@/features/document-head/domain/page-head";
import { notFoundHead, unavailableHead } from "@/features/document-head/domain/route-head";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { AI_INDEX_UNAVAILABLE_BODY, buildAiIndex } from "@/features/discovery/domain/ai-index";
import { ROBOTS_TXT } from "@/features/discovery/domain/robots";
import {
  buildContactTwin,
  buildEducationTwin,
  buildExperienceTwin,
  buildHomeTwin,
  NOT_FOUND_TWIN,
  twinDocument,
  UNAVAILABLE_TWIN_BODY,
} from "@/features/markdown/domain/twins";
import { experiencePageIdentity } from "@/features/experience/domain/page-identity";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { sampleEducation, sampleEmployment, samplePortfolio } from "@/testing/fixtures";
import { initializeTranslations, testLocalizer } from "@/testing/translations";

await initializeTranslations();

const root = join(process.cwd(), ".scratch", "seo-geo-refactor-v8", "baseline");
const capture = process.env.SEO_BASELINE_CAPTURE === "1";

it("published output matches the semantic baseline", () => {
  const experiences = [sampleEmployment, samplePortfolio];
  let compared = 0;
  const expectFile = (name: string, actual: string) => {
    const path = join(root, name);
    if (capture) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, actual);
      return;
    }

    compared += 1;
    assert.strictEqual(actual, readFileSync(path, "utf8"), name);
  };

  for (const language of ["en", "pl"] as const) {
    const localizer = testLocalizer(language);
    const heads = {
      home: homeHead({ experienceList: experiences, ...localizer }),
      education: educationHead({ educationList: sampleEducation, ...localizer }),
      contact: contactHead(localizer),
      "experience-employment": experienceHead({ experience: sampleEmployment, ...localizer }),
      "experience-portfolio": experienceHead({ experience: samplePortfolio, ...localizer }),
      "not-found": notFoundHead(localizer),
      unavailable: unavailableHead("/contact", localizer),
    };

    for (const [name, head] of Object.entries(heads)) {
      expectFile(`heads/${name}-${language}.json`, JSON.stringify(head, null, 2));
    }
  }

  expectFile("sitemap-full.xml", buildSitemapXml(experiences));
  expectFile("sitemap-empty.xml", buildSitemapXml([]));
  expectFile("llms-full.txt", buildAiIndex(experiences));
  expectFile("llms-empty.txt", buildAiIndex([]));
  expectFile("robots.txt", ROBOTS_TXT);
  expectFile("llms-unavailable.txt", AI_INDEX_UNAVAILABLE_BODY);

  expectFile("twins/home.md", twinDocument(buildHomeTwin(experiences)));
  expectFile("twins/education.md", twinDocument(buildEducationTwin(sampleEducation)));
  expectFile("twins/contact.md", twinDocument(buildContactTwin()));
  expectFile("twins/experience-employment.md", twinDocument(buildExperienceTwin(experiencePageIdentity(sampleEmployment, SOURCE_LOCALIZER))));
  expectFile("twins/experience-portfolio.md", twinDocument(buildExperienceTwin(experiencePageIdentity(samplePortfolio, SOURCE_LOCALIZER))));
  expectFile("twins/not-found.md", twinDocument(NOT_FOUND_TWIN));
  expectFile("twins/unavailable.md", UNAVAILABLE_TWIN_BODY);

  if (!capture) assert.strictEqual(compared, 27, "baseline coverage");
});
