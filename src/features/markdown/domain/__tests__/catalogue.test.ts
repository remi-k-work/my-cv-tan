import { assert, it } from "@effect/vitest";
import { PAGE_ENTRIES, experienceEntry, experienceLines, pageEntry } from "../catalogue";
import { STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";
import { absoluteUrl } from "@/domain/urls";
import { experienceSeo } from "@/features/experience/domain/seo";
import { sampleEmployment } from "@/testing/fixtures";

it("the catalogue declares every static page exactly once", () => {
  assert.deepStrictEqual(
    PAGE_ENTRIES.map(({ name }) => name),
    STATIC_PAGE_PATHS.map((path) => STATIC_PAGES[path].label)
  );

  for (const path of STATIC_PAGE_PATHS) {
    const entry = pageEntry(path);

    assert.strictEqual(entry.name, STATIC_PAGES[path].label, `${path} name`);
    assert.strictEqual(entry.mdHref, STATIC_PAGES[path].mdHref, `${path} twin route`);
    assert.strictEqual(entry.canonical, absoluteUrl(path), `${path} canonical`);
    assert.strictEqual(entry.summary, STATIC_PAGES[path].indexSummary, `${path} summary`);
  }
});

it("page entries advertise the canonical HTML URL and their single English twin", () => {
  for (const entry of PAGE_ENTRIES) {
    assert.isFalse(entry.canonical.includes(".md"), `canonical advertised a twin: ${entry.canonical}`);
    assert.include(entry.mdHref, ".md");
    assert.include(absoluteUrl(entry.mdHref), ".md");
    assert.isString(entry.summary);
  }
});

it("experience entries carry only index metadata for the English source document", () => {
  const seo = experienceSeo({ experience: sampleEmployment, preferredLanguage: "en" });
  const entry = experienceEntry(seo);

  assert.strictEqual(entry.name, seo.title);
  assert.strictEqual(entry.canonical, seo.canonical);
  assert.strictEqual(entry.mdHref, seo.markdownPath);
  assert.isUndefined(entry.summary);
  assert.strictEqual(absoluteUrl(entry.mdHref), `${seo.canonical}.md`);
});

it("experience index summaries collapse authored whitespace before truncation", () => {
  const line = experienceLines({
    experiences: [{ ...sampleEmployment, txt: "First line.\n\tSecond   line." }],
    mode: "index",
  });

  assert.include(line, "First line. Second line.");
  assert.notInclude(line, "\t");
  assert.notInclude(line, "Second   line.");
});

it("experience twin lines link the English Markdown without a redundant HTML citation", () => {
  const line = experienceLines({ experiences: [sampleEmployment], mode: "twin" });

  assert.include(line, "](https://www.remiforge.dev/sample-role.md):");
  assert.notInclude(line, "[HTML]");
});
