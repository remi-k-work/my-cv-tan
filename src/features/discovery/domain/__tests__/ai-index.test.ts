import { assert, it } from "@effect/vitest";
import { buildAiIndex } from "../ai-index";
import { discoveryCatalog } from "../catalog";
import { sampleEmployment } from "@/testing/fixtures";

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

it("llms.txt shares the sitemap's canonical collision policy", () => {
  const duplicate = { ...sampleEmployment, company: "Ignored Duplicate" };
  const staticCollision = { ...sampleEmployment, slug: "education", company: "Ignored Static Collision" };
  const txt = buildAiIndex(discoveryCatalog([sampleEmployment, duplicate, staticCollision]));

  assert.strictEqual((txt.match(/https:\/\/www\.remiforge\.dev\/sample-role\.md/g) ?? []).length, 1);
  assert.notInclude(txt, "Ignored Duplicate");
  assert.notInclude(txt, "Ignored Static Collision");
  assert.include(txt, "[Education \\& Certificates](https://www.remiforge.dev/education.md)");
});
