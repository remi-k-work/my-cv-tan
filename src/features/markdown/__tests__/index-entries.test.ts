import { Record } from "effect";
import { assert, it } from "@effect/vitest";
import { AI_INDEX_PAGE_ENTRIES, indexLines, pageIndexEntry, twinLines } from "../index-entries";
import { STATIC_PAGES } from "@/domain/pages";
import { absoluteUrl } from "@/domain/urls";
import { sampleEmployment } from "@/testing/fixtures";

it("the catalogue declares every static page exactly once", () => {
  assert.deepStrictEqual(
    AI_INDEX_PAGE_ENTRIES.map(({ name }) => name),
    Record.keys(STATIC_PAGES).map((path) => STATIC_PAGES[path].label)
  );

  for (const path of Record.keys(STATIC_PAGES)) {
    const entry = pageIndexEntry(path);

    assert.strictEqual(entry.name, STATIC_PAGES[path].label, `${path} name`);
    assert.strictEqual(entry.mdHref, STATIC_PAGES[path].mdHref, `${path} twin route`);
    assert.strictEqual(entry.canonical, absoluteUrl(path), `${path} canonical`);
    assert.strictEqual(entry.summary, STATIC_PAGES[path].indexSummary, `${path} summary`);
  }
});

it("page entries advertise the canonical HTML URL and their single English twin", () => {
  for (const entry of AI_INDEX_PAGE_ENTRIES) {
    assert.isFalse(entry.canonical.includes(".md"), `canonical advertised a twin: ${entry.canonical}`);
    assert.include(entry.mdHref, ".md");
    assert.include(absoluteUrl(entry.mdHref), ".md");
    assert.isString(entry.summary);
  }
});

it("experience index summaries collapse authored whitespace before truncation", () => {
  const line = indexLines([{ ...sampleEmployment, txt: "First line.\n\tSecond   line." }]);

  assert.include(line, "First line. Second line.");
  assert.notInclude(line, "\t");
  assert.notInclude(line, "Second   line.");
});

it("experience twin lines link the English Markdown without a redundant HTML citation", () => {
  const line = twinLines([sampleEmployment]);

  assert.include(line, "](https://www.remiforge.dev/sample-role.md):");
  assert.notInclude(line, "[HTML]");
});
