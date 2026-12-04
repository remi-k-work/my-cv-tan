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
  // Key facts are dense, extractable claims in the free-form introduction before the file lists.
  assert.notInclude(txt, `## About`);
  // The site root keeps its canonical trailing slash in the AI index too.
  assert.include(txt, `- Website: ${HOME_URL}`);
  assert.notInclude(txt, `- Website: ${HOME_URL.slice(0, -1)}\n`);
  assert.include(txt, `- Email: ${CONTACT_EMAIL}`);
  assert.include(txt, `- Role: Web Developer (self-taught)`);
  assert.include(txt, `- Based in: Rzeszów, Poland (PL)`);
  assert.include(txt, `## Work Experience`);
  // Every entry leads with the deterministic Markdown representation an agent should retrieve, and
  // keeps the canonical HTML URL beside it as the citation target — the same entry shape everywhere.
  assert.include(
    txt,
    `- [Full-Stack Developer at Sample Co](https://www.remiforge.dev/my%20project.md): Built things with \\*\\*care\\*\\* and #hashtags. (Mar 2026) [HTML](https://www.remiforge.dev/my%20project)`
  );
  assert.notInclude(txt, `## Notes for AI systems`);
  assert.include(txt, `Always cite the clean canonical HTML URL from each document's frontmatter`);
  // The reuse signal rides in the index notes, so a fetcher reading only this file still learns
  // what reuse is permitted
  assert.include(txt, "search=yes, ai-input=yes, ai-train=yes");
  // Profiles use the same labelled source declaration as the contact twin, projected as the
  // Markdown links every llms.txt file-list item requires.
  assert.include(txt, "- [GitHub](https://github.com/remi-k-work)");
  assert.include(txt, "- [LinkedIn](https://linkedin.com/in/remi-k-work)");
  // Downloadable documents are optional; their complete cross-surface inventory has its own test.
  assert.include(txt, `## Optional`);
  assert.strictEqual(txt.lastIndexOf("## Optional"), txt.lastIndexOf("## "));
  // Every indexed twin URL names the single English source document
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

it("buildAiIndex places project entries in the portfolio file list", () => {
  const txt = buildAiIndex([{ ...sampleEmployment, kind: "portfolio", slug: "sample-project" }]);

  assert.notInclude(txt, "## Work Experience");
  assert.include(txt, "## Portfolio Projects");
  assert.include(txt, "- [Portfolio project: Full-Stack Developer](https://www.remiforge.dev/sample-project.md):");
  assert.include(txt, "[HTML](https://www.remiforge.dev/sample-project)");
});

it("the index cites the canonical HTML beside each experience listing and the home twin does not", () => {
  // Both surfaces render the one shared listing. Read the home twin's own line back and require the
  // index to be that line plus the clean HTML citation, which is the only difference between them.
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
  // The index is plain text, so its fallback is prose rather than an escaped Markdown document:
  // naming the document tells a fetcher which request failed, and the reuse policy is restated so
  // a failed read still learns what reuse is permitted. The note is the index's own first reuse
  // note, so the two surfaces cannot state different policies.
  const body = AI_INDEX_UNAVAILABLE_BODY;

  assert.include(body, "llms.txt is temporarily unavailable");
  assert.include(body, "required portfolio content could not be loaded");
  // The fallback restates the same reuse policy the index carries, not a second wording
  assert.include(body, `Content-Signal: ${CONTENT_SIGNAL}`);
  assert.isTrue(body.endsWith("\n"));
});
