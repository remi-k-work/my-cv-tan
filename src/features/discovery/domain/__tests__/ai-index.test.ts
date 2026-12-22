import { assert, it } from "@effect/vitest";
import { Array, String } from "effect";
import { buildAiIndex } from "../ai-index";
import { discoveryCatalog } from "../catalog";
import { sampleEmployment, samplePortfolio } from "@/testing/fixtures";

it("llms.txt reserves every H2 section for a non-empty Markdown-link file list", () => {
  const txt = buildAiIndex(discoveryCatalog([sampleEmployment]));
  const sections = Array.drop(String.split(txt, /^## /m), 1);

  assert.isAbove(sections.length, 0);
  for (const section of sections) {
    const items = Array.filter(Array.drop(String.split(section, "\n"), 1), String.hasNonWhitespace);

    assert.isAbove(items.length, 0, `empty file list: ${String.split(section, "\n")[0]}`);
    for (const item of items) assert.isTrue(String.startsWith(item, "- [") && String.includes(item, "]("), `not a linked file-list item: ${item}`);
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
  const txt = buildAiIndex(catalog);
  const employment = String.split(String.split(txt, "## Work Experience\n")[1] ?? "", "\n## ")[0];
  const projects = String.split(String.split(txt, "## Portfolio Projects\n")[1] ?? "", "\n## ")[0];

  assert.include(employment, "sample-role.md");
  assert.notInclude(employment, "project.md");
  // Numeric positions express the ordering assertion directly; String.indexOf returns an Option
  assert.isAbove(projects.indexOf("first-project.md"), -1);
  assert.isAbove(projects.indexOf("second-project.md"), projects.indexOf("first-project.md"));
  assert.notInclude(projects, "sample-role.md");
});
