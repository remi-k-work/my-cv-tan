import { assert, it } from "@effect/vitest";
import { Array, Option, String, pipe } from "effect";
import { buildAiIndex } from "../ai-index";
import { discoveryCatalog } from "../catalog";
import { sampleEmployment, samplePortfolio } from "@/testing/fixtures";

it("llms.txt reserves every H2 section for a non-empty Markdown-link file list", () => {
  const txt = buildAiIndex(discoveryCatalog([sampleEmployment]));
  const sections = Array.drop(String.split(txt, /^## /m), 1);

  assert.isAbove(Array.length(sections), 0);
  for (const section of sections) {
    const items = Array.filter(Array.drop(String.split(section, "\n"), 1), String.hasNonWhitespace);

    assert.isAbove(Array.length(items), 0, `empty file list: ${Array.headNonEmpty(String.split(section, "\n"))}`);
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
  // The content between each family's H2 header and the next H2 section, in publication order
  const sectionOf = (title: string) =>
    pipe(
      String.split(txt, `## ${title}\n`),
      Array.get(1),
      Option.map((section) => Array.headNonEmpty(String.split(section, "\n## "))),
      Option.getOrElse(() => "")
    );
  const employment = sectionOf("Work Experience");
  const projects = sectionOf("Portfolio Projects");

  assert.include(employment, "sample-role.md");
  assert.notInclude(employment, "project.md");
  // Numeric positions express the ordering assertion directly; String.indexOf returns an Option
  assert.isAbove(projects.indexOf("first-project.md"), -1);
  assert.isAbove(projects.indexOf("second-project.md"), projects.indexOf("first-project.md"));
  assert.notInclude(projects, "sample-role.md");
});
