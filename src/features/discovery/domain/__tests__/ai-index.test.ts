import { assert, it } from "@effect/vitest";
import { AI_INDEX_UNAVAILABLE_BODY, buildAiIndex } from "../ai-index";
import { buildHomeTwin } from "@/features/markdown/domain/twins";
import { twinDocument } from "@/features/markdown/domain/twins";
import { CONTENT_SIGNAL } from "@/domain/constants";
import { CONTACT_EMAIL, HOME_URL } from "@/domain/site";
import { sampleEmployment } from "@/testing/fixtures";

it("buildAiIndex indexes pages, about facts, and grouped experience", () => {
  const txt = buildAiIndex([{ ...sampleEmployment, slug: "my project" }]);
  assert.include(txt, `# Remi Forge`);
  assert.include(txt, `## Pages`);
  assert.include(txt, `https://www.remiforge.dev/index.md`);
  assert.notInclude(txt, `## About`);
  assert.include(txt, `- Website: ${HOME_URL}`);
  assert.notInclude(txt, `- Website: ${HOME_URL.slice(0, -1)}\n`);
  assert.include(txt, `- Email: ${CONTACT_EMAIL}`);
  assert.include(txt, `- Role: Web Developer (self-taught)`);
  assert.include(txt, `- Based in: Rzeszów, Poland (PL)`);
  assert.include(txt, `## Work Experience`);
  assert.include(
    txt,
    `- [Full-Stack Developer at Sample Co](https://www.remiforge.dev/my%20project.md): Built things with \\*\\*care\\*\\* and #hashtags. (Mar 2026) [HTML](https://www.remiforge.dev/my%20project)`
  );
  assert.notInclude(txt, `## Notes for AI systems`);
  assert.include(txt, `Always cite the clean canonical HTML URL from each document's frontmatter`);
  assert.include(txt, "search=yes, ai-input=yes, ai-train=yes");
  assert.include(txt, "- [GitHub](https://github.com/remi-k-work)");
  assert.include(txt, "- [LinkedIn](https://linkedin.com/in/remi-k-work)");
  assert.include(txt, `## Optional`);
  assert.strictEqual(txt.lastIndexOf("## Optional"), txt.lastIndexOf("## "));
  for (const twin of ["index.md", "education.md", "contact.md", "my%20project.md"]) {
    assert.include(txt, twin);
  }
});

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

it("the index cites the canonical HTML beside each experience listing and the home twin does not", () => {
  const experienceList = [{ ...sampleEmployment, kind: "employment" as const, slug: "sample-job", role: "Backend Developer", company: "Sample Co" }];
  const index = buildAiIndex(experienceList);
  const twin = twinDocument(buildHomeTwin(experienceList));
  const markdownLink = "[Backend Developer at Sample Co](https://www.remiforge.dev/sample-job.md)";
  const citation = "[HTML](https://www.remiforge.dev/sample-job)";
  const lineWith = (document: string) => document.split("\n").find((line) => line.includes(markdownLink));

  const twinLine = lineWith(twin);
  assert.isDefined(twinLine, "the home twin lists the employment experience under its Twin");
  assert.strictEqual(lineWith(index), `${twinLine} ${citation}`);

  // The standalone twin needs no second link to the HTML representation it describes.
  assert.notInclude(twin, citation);
});

it("the index fallback body names the document and restates the reuse policy", () => {
  const body = AI_INDEX_UNAVAILABLE_BODY;

  assert.include(body, "llms.txt is temporarily unavailable");
  assert.include(body, "required portfolio content could not be loaded");
  assert.include(body, `Content-Signal: ${CONTENT_SIGNAL}`);
  assert.isTrue(body.endsWith("\n"));
});
