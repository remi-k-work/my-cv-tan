import { assert, it } from "@effect/vitest";
import { educationGraph, experienceGraph, homeGraph } from "../page-graphs";
import { HOME_URL, PERSON_ID } from "@/domain/site";
import { nodeOf } from "./fixtures";
import { initializeTranslations, testLocalizer } from "@/testing/translations";
import { samplePortfolio as sampleExperience } from "@/testing/fixtures";
import { experienceScreenshot } from "@/features/experience/domain/page-identity";
import type { Experience } from "@/features/experience/domain/models";

await initializeTranslations();

const screenshot = experienceScreenshot(sampleExperience.imageName);
const experienceGraphFor = (experience: Experience) =>
  experienceGraph({
    experience,
    canonical: "https://www.remiforge.dev/sample-role",
    title: "Full-Stack Developer",
    description: "Built things with care.",
    screenshot,
    ...testLocalizer("en"),
  });

it("experienceGraph publishes SoftwareSourceCode only for a valid repository", () => {
  for (const gitHubLink of ["javascript:alert(1)", undefined]) {
    const nodes = experienceGraphFor({ ...sampleExperience, gitHubLink });

    assert.isDefined(nodeOf(nodes, "CreativeWork"));
    assert.isUndefined(nodeOf(nodes, "SoftwareSourceCode"));
    assert.notInclude(JSON.stringify(nodes), "javascript:");
  }
});

it("experienceGraph publishes only validated, distinct page resources", () => {
  const project = experienceGraphFor({
    ...sampleExperience,
    liveLink: "https://example.com/demo",
    videoLink: "javascript:alert(1)",
  });
  assert.deepStrictEqual(nodeOf(project, "WebPage")?.relatedLink, ["https://example.com/demo"]);
  assert.isUndefined(nodeOf(project, "SoftwareSourceCode")?.relatedLink);
  assert.notInclude(JSON.stringify(project), "javascript:");

  const employment = experienceGraphFor({
    ...sampleExperience,
    kind: "employment",
    liveLink: "https://example.com/live",
    videoLink: "https://example.com/live",
  });
  assert.deepStrictEqual(nodeOf(employment, "WebPage")?.relatedLink, ["https://github.com/example/repo", "https://example.com/live"]);

  const bare = experienceGraphFor({ ...sampleExperience, gitHubLink: undefined });
  assert.isUndefined(nodeOf(bare, "WebPage")?.relatedLink);
});

it("empty collections leave no empty JSON-LD arrays or collection nodes", () => {
  const home = homeGraph({
    title: "Home",
    description: "A home page.",
    canonical: HOME_URL,
    experienceList: [],
    ...testLocalizer("en"),
  });
  assert.isUndefined(nodeOf(home, "ProfilePage")?.hasPart);
  assert.isUndefined(nodeOf(home, "Collection"));

  const education = educationGraph({
    title: "Education",
    description: "Schools and certificates.",
    canonical: "https://www.remiforge.dev/education",
    educationList: [],
    ...testLocalizer("en"),
  });
  assert.deepStrictEqual(
    education.map((node) => node["@type"]),
    ["CollectionPage", "BreadcrumbList"]
  );
  assert.deepStrictEqual(nodeOf(education, "CollectionPage")?.mainEntity, { "@id": PERSON_ID });
});

it("experienceGraph normalizes role names and keeps employment resources on the WebPage", () => {
  const nodes = experienceGraphFor({
    ...sampleExperience,
    kind: "employment",
    role: "  Full-Stack\nDeveloper ",
    company: "Sample\t Co ",
    liveLink: "https://example.com/live",
    videoLink: "https://example.com/live",
    skillsUsed: ["TypeScript", " TypeScript\n ", "React"],
  });

  assert.deepStrictEqual(nodeOf(nodes, "WebPage")?.relatedLink, ["https://github.com/example/repo", "https://example.com/live"]);
  assert.strictEqual(nodeOf(nodes, "EmployeeRole")?.roleName, "Full-Stack Developer");
});

it("educationGraph preserves full school descriptions with normalized whitespace", () => {
  const longInfo = `${"A".repeat(170)}\n  studied Computer Science.`;
  const nodes = educationGraph({
    title: "Education",
    description: "Schools and certificates.",
    canonical: "https://www.remiforge.dev/education",
    educationList: [{ name: "Example University", year: "2020", location: "Poland", info: longInfo }],
    ...testLocalizer("en"),
  });

  assert.strictEqual(nodeOf(nodes, "EducationalOrganization")?.description, `${"A".repeat(170)} studied Computer Science.`);
});
