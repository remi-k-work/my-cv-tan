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

  const empty = buildAiIndex(discoveryCatalog([]));
  assert.notInclude(empty, "## Work Experience");
  assert.notInclude(empty, "## Portfolio Projects");
});

it("llms.txt partitions a mixed catalog without changing each experience family's publication order", () => {
  const firstProject = { ...samplePortfolio, slug: "first-project", role: "First Project" };
  const secondProject = { ...samplePortfolio, slug: "second-project", role: "Second Project" };
  const txt = buildAiIndex(discoveryCatalog([firstProject, sampleEmployment, secondProject]));
  const employment = txt.split("## Work Experience\n")[1]?.split("\n## ")[0] ?? "";
  const projects = txt.split("## Portfolio Projects\n")[1]?.split("\n## ")[0] ?? "";

  assert.include(employment, "sample-role.md");
  assert.notInclude(employment, "project.md");
  assert.isAbove(projects.indexOf("first-project.md"), -1);
  assert.isAbove(projects.indexOf("second-project.md"), projects.indexOf("first-project.md"));
  assert.notInclude(projects, "sample-role.md");
});

it("llms.txt shares the sitemap's canonical collision policy", () => {
  const duplicate = { ...sampleEmployment, company: "Ignored Duplicate" };
  const staticCollision = { ...sampleEmployment, slug: "education", company: "Ignored Static Collision" };
  const txt = buildAiIndex(discoveryCatalog([sampleEmployment, duplicate, staticCollision]));

  assert.strictEqual((txt.match(/https:\/\/www\.remiforge\.dev\/sample-role\.md/g) ?? []).length, 1);
  assert.notInclude(txt, "Ignored Duplicate");
  assert.notInclude(txt, "Ignored Static Collision");
  assert.include(txt, "[Education \\& Certificates](https://www.remiforge.dev/education.md)");
});
