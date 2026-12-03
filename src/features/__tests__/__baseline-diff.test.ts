// Semantic-freeze check: every published SEO/GEO byte must match the recorded baseline.
// The baseline lives in .scratch/seo-geo-deep-pass/baseline/ and is committed with this test.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { assert, it } from "@effect/vitest";
import { contactHead, educationHead, experienceHead, homeHead } from "@/features/document-head/domain/head";
import { notFoundHead, unavailableHead } from "@/features/document-head/domain/head";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { buildLlmsTxt, unavailableIndexBody } from "@/features/discovery/domain/llms";
import { ROBOTS_TXT } from "@/features/discovery/domain/robots";
import { buildContactMd, buildEducationMd, buildExperienceMd, buildHomeMd, NOT_FOUND_TWIN, UNAVAILABLE_MARKDOWN_BODY } from "@/features/markdown/domain/twins";
import { twinDocument } from "@/features/markdown/domain/format";
import { experiencePageIdentity } from "@/features/experience/domain/page-identity";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { sampleEducation, sampleEmployment, samplePortfolio } from "@/testing/fixtures";
import { initializeTranslations, testLocalizer } from "@/testing/translations";

await initializeTranslations();

const root = join(process.cwd(), ".scratch", "seo-geo-deep-pass", "baseline");

it("published output matches the phase-1 baseline", () => {
  const experiences = [sampleEmployment, samplePortfolio];
  let compared = 0;
  const expectFile = (name: string, actual: string) => {
    compared += 1;
    assert.strictEqual(actual, readFileSync(join(root, name), "utf8"), name);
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
  expectFile("llms-full.txt", buildLlmsTxt(experiences));
  expectFile("llms-empty.txt", buildLlmsTxt([]));
  expectFile("robots.txt", ROBOTS_TXT);
  expectFile("llms-unavailable.txt", unavailableIndexBody("llms.txt"));

  expectFile("twins/home.md", twinDocument(buildHomeMd(experiences)));
  expectFile("twins/education.md", twinDocument(buildEducationMd(sampleEducation)));
  expectFile("twins/contact.md", twinDocument(buildContactMd()));
  expectFile("twins/experience-employment.md", twinDocument(buildExperienceMd(experiencePageIdentity(sampleEmployment, SOURCE_LOCALIZER))));
  expectFile("twins/experience-portfolio.md", twinDocument(buildExperienceMd(experiencePageIdentity(samplePortfolio, SOURCE_LOCALIZER))));
  expectFile("twins/not-found.md", twinDocument(NOT_FOUND_TWIN));
  expectFile("twins/unavailable.md", UNAVAILABLE_MARKDOWN_BODY);

  // Every surface above must be compared exactly once; a forked head or twin cannot slip past.
  assert.strictEqual(compared, 27, "baseline coverage");
});
