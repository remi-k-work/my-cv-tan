import { assert, it } from "@effect/vitest";
import { STATIC_PAGE_PATHS } from "@/domain/pages";
import { sampleEmployment } from "@/testing/fixtures";
import { buildContactMd, buildEducationMd, buildHomeMd, buildPageDocument } from "../twins";
import type { PagePath } from "@/domain/models";
import type { MarkdownTwin } from "../models";

const content = {
  experienceList: [sampleEmployment],
  educationList: [{ name: "Example School", year: "2020", location: "Poland", info: "Studied interaction design." }],
} as const;

it("the shared page dispatcher selects the same pure builder for every catalogue page", () => {
  const expected = {
    "/": buildHomeMd({ experienceList: content.experienceList }),
    "/education": buildEducationMd({ educationList: content.educationList }),
    "/contact": buildContactMd({}),
  } satisfies Record<PagePath, MarkdownTwin>;

  for (const pagePath of STATIC_PAGE_PATHS) {
    assert.deepStrictEqual(buildPageDocument(pagePath, content), expected[pagePath]);
  }
});
