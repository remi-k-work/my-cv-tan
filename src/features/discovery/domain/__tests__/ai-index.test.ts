import { assert, it } from "@effect/vitest";
import { buildAiIndex } from "../ai-index";
import { sampleEmployment } from "@/testing/fixtures";

it("llms.txt reserves every H2 section for a non-empty Markdown-link file list", () => {
  const txt = buildAiIndex([sampleEmployment]);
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

  const empty = buildAiIndex([]);
  assert.notInclude(empty, "## Work Experience");
  assert.notInclude(empty, "## Portfolio Projects");
});
