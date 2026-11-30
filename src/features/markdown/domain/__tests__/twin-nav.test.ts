import { assert, it } from "@effect/vitest";
import { Record } from "effect";
import { DEAD_END_ESCAPE_LINE, DETAIL_PAGES_SECTION, pagesSection } from "../twin-nav";
import { mdLink } from "../format";
import { LLMS_TXT_INDEX } from "@/domain/public-documents";
import { STATIC_PAGES } from "@/domain/pages";

// The AI index link the twin navigation advertises, derived from the same public declaration the
// navigation reads so the assertion cannot drift from the private constant it replaces
const AI_INDEX_MARKDOWN_LINKS = [mdLink(LLMS_TXT_INDEX.name, LLMS_TXT_INDEX.url)];

it("pagesSection excludes the linking page itself", () => {
  const links = pagesSection("/");
  assert.notInclude(links, "index.md");
  assert.include(links, "education.md");
  assert.include(links, "contact.md");
});

it("the twin graph enumerates the static pages from the one declaration every surface reads", () => {
  // The sibling set is derived from STATIC_PAGES — the same table the HTML head, the sitemap and
  // the twin routes walk — rather than from a second path table that has to agree by hand. A page
  // declared there is picked up by the graph, and a page that never was cannot appear in it.
  const staticPaths = Record.keys(STATIC_PAGES);

  for (const path of staticPaths) {
    const links = pagesSection(path);
    // Every other static page plus every AI index — nothing else, exactly once
    assert.strictEqual((links.match(/^- \[/gm) ?? []).length, staticPaths.length - 1 + AI_INDEX_MARKDOWN_LINKS.length);
    // The two indexes are exactly the advertised links, not a longer or shorter list
    for (const index of AI_INDEX_MARKDOWN_LINKS) assert.include(links, `- ${index}`);
    // No twin advertises itself, in any location
    assert.notInclude(links, STATIC_PAGES[path].mdHref);
    // Every sibling names the single English source document
    for (const sibling of staticPaths.filter((other) => other !== path)) {
      assert.include(links, STATIC_PAGES[sibling].mdHref);
    }
  }
});

it("every twin closes with the one shared Related documents section", () => {
  // The section is the twin's only outbound crawl-graph edge set, and it is the same section both
  // the static twins and the detail twin print: one heading key, one sibling rule, one link list.
  const home = pagesSection("/");
  assert.include(home, "## Related documents");
  assert.notInclude(home, STATIC_PAGES["/"].mdHref);

  const detail = DETAIL_PAGES_SECTION;
  assert.include(detail, "## Related documents");
  assert.include(detail, "[Home page](https://www.remiforge.dev/index.md)");
  for (const index of AI_INDEX_MARKDOWN_LINKS) assert.include(detail, `- ${index}`);
});

it("a dead-end twin links back to the home twin and the AI index", () => {
  assert.strictEqual(DEAD_END_ESCAPE_LINE, "See [Home page](https://www.remiforge.dev/index.md) or [llms.txt](https://www.remiforge.dev/llms.txt).");
});
