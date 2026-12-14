import { assert, it } from "@effect/vitest";
import { buildAiIndex } from "../ai-index";
import { discoveryCatalog } from "../catalog";
import { sampleEmployment, samplePortfolio } from "@/testing/fixtures";

it("llms.txt reserves every H2 section for a non-empty Markdown-link file list", () => {
  const txt = buildAiIndex(discoveryCatalog([sampleEmployment]));
  const sections = txt.split(/^## /m).slice(1);

  assert.isAbove(sections.length, 0);
  for (const section of sections) {
    const items = section
      .split("\n")
      .slice(1)
      .filter((line) => line.trim().length > 0);

    assert.isAbove(items.length, 0, `empty file list: ${section.split("\n")[0]}`);
    for (const item of items) assert.isTrue(item.startsWith("- [") && item.includes("]("), `not a linked file-list item: ${item}`);
  }

  const empty = buildAiIndex({ ...discoveryCatalog([]), documents: [] });
  assert.notInclude(empty, "## Work Experience");
  assert.notInclude(empty, "## Portfolio Projects");
  assert.notInclude(empty, "## Optional");
});

it("the catalog shares each experience family's publication order with llms.txt", () => {
  const firstProject = { ...samplePortfolio, slug: "first-project", role: "First Project" };
  const secondProject = { ...samplePortfolio, slug: "second-project", role: "Second Project" };
  const catalog = discoveryCatalog([firstProject, sampleEmployment, secondProject]);

  assert.deepStrictEqual(catalog.employment, [catalog.experiences[1]]);
  assert.deepStrictEqual(catalog.projects, [catalog.experiences[0], catalog.experiences[2]]);

  const txt = buildAiIndex(catalog);
  const employment = txt.split("## Work Experience\n")[1]?.split("\n## ")[0] ?? "";
  const projects = txt.split("## Portfolio Projects\n")[1]?.split("\n## ")[0] ?? "";

  assert.include(employment, "sample-role.md");
  assert.notInclude(employment, "project.md");
  assert.isAbove(projects.indexOf("first-project.md"), -1);
  assert.isAbove(projects.indexOf("second-project.md"), projects.indexOf("first-project.md"));
  assert.notInclude(projects, "sample-role.md");
});
