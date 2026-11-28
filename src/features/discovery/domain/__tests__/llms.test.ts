import { assert, it } from "@effect/vitest";
import { AI_NOTES, buildLlmsTxt, DISCOVERY_LINES, SITE_OPENING, unavailableIndexBody } from "../llms";
import { escapeMd } from "@/features/markdown/domain/escape";
import { unavailableMarkdownBody } from "@/features/markdown/domain/fallback";
import { buildExperienceMd, buildHomeMd } from "@/features/markdown/domain/twins";
import { twinDocument } from "@/features/markdown/domain/format";
import { CONTACT_EMAIL, PERSON_DESCRIPTION } from "@/domain/site";
import { DISCOVERY_DOCUMENTS } from "@/domain/discovery";
import { experienceSeo } from "@/features/experience/domain/seo";
import { sampleEmployment } from "@/testing/fixtures";
import type { MarkdownTwin } from "@/features/markdown/domain/models";

it("buildLlmsTxt indexes pages, about facts, and grouped experience", () => {
  const txt = buildLlmsTxt([{ ...sampleEmployment, slug: "my project" }]);
  assert.include(txt, `# Remi Forge`);
  assert.include(txt, `## Pages`);
  assert.include(txt, `https://www.remiforge.dev/index.md`);
  // Key facts are dense, extractable claims in the free-form introduction before the file lists.
  assert.notInclude(txt, `## About`);
  // The canonical site root gives AI systems a single citation target for the whole site
  assert.include(txt, `- Website: https://www.remiforge.dev`);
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
  // The XML sitemap is advertised exactly once, under Discovery: repeating it elsewhere would
  // tell an AI reader two different sections are the retrieval surface
  assert.include(txt, `- [sitemap.xml](https://www.remiforge.dev/sitemap.xml): sitemap.`);
  assert.strictEqual((txt.match(/sitemap\.xml\]/gm) ?? []).length, 1);
  // Profiles use the same labelled source declaration as the contact twin, projected as the
  // Markdown links every llms.txt file-list item requires.
  assert.include(txt, "- [GitHub](https://github.com/remi-k-work)");
  assert.include(txt, "- [LinkedIn](https://linkedin.com/in/remi-k-work)");
  // The other machine-readable entry points are collected in one section, so a crawler that
  // fetched nothing else still learns the retrieval surface without a redundant self-link.
  assert.include(txt, `## Discovery`);
  // Discovery entries are markdown links, the shape llms.txt specifies for list items and the
  // same shape the twins' "Pages" section already prints for these documents. The index omits
  // its own URL because fetching the current document again adds no information.
  assert.notInclude(txt, `- [llms.txt](https://www.remiforge.dev/llms.txt): this index.`);
  assert.include(txt, `- [robots.txt](https://www.remiforge.dev/robots.txt): crawl directives.`);
  // robots.txt carries the Content-Signal; repeating it here means a fetcher reading only this
  // file still learns what reuse is permitted
  assert.include(txt, "search=yes, ai-input=yes, ai-train=yes");
  // The downloadable documents are links, the same shape the education twin renders them in, so
  // the two surfaces describe the same files with one list rule
  assert.include(txt, `- [CV (English)](https://www.remiforge.dev/my-cv.pdf)`);
  assert.include(txt, `- [Certificates](https://www.remiforge.dev/my-certificates.pdf)`);
  // llms.txt names its last section "Optional", the convention an AI fetcher reads as "skip this
  // and you still have the site": PDF downloads are exactly that.
  assert.include(txt, `## Optional`);
  assert.strictEqual(txt.lastIndexOf("## Optional"), txt.lastIndexOf("## "));
  // Every indexed twin URL names the single English source document
  for (const twin of ["index.md", "education.md", "contact.md", "my%20project.md"]) {
    assert.include(txt, twin);
  }
  // Each page entry leads with its Markdown twin and names the canonical HTML citation target beside
  // it, so a fetcher can retrieve clean content without first fetching and converting the HTML page.
  assert.include(
    txt,
    `- [Home page](https://www.remiforge.dev/index.md): portfolio overview with experience and project lists. [HTML](https://www.remiforge.dev/)`
  );
  assert.include(
    txt,
    `- [Education \\& Certificates](https://www.remiforge.dev/education.md): schools, courses and certificates. [HTML](https://www.remiforge.dev/education)`
  );
  // Summaries are authored sentences: the entry adds no second full stop
  assert.notInclude(txt, ".. [Markdown]");
});

it("llms.txt reserves every H2 section for a non-empty Markdown-link file list", () => {
  const txt = buildLlmsTxt([sampleEmployment]);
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

  const empty = buildLlmsTxt([]);
  assert.notInclude(empty, "## Work Experience");
  assert.notInclude(empty, "## Portfolio Projects");
});

it("buildLlmsTxt places project entries in the portfolio file list", () => {
  const txt = buildLlmsTxt([{ ...sampleEmployment, type: "p", slug: "sample-project" }]);

  assert.notInclude(txt, "## Work Experience");
  assert.include(txt, "## Portfolio Projects");
  assert.include(txt, "- [Full-Stack Developer](https://www.remiforge.dev/sample-project.md):");
  assert.include(txt, "[HTML](https://www.remiforge.dev/sample-project)");
});

it("the index opening escapes its bio the way every other content string is escaped", () => {
  // The bio is authored content landing in the document body, and the home twin renders the very
  // same string through escapeMd (its intro *is* this bio). These two indexes were the one surface
  // interpolating it raw, so the contract is pinned here: a block-scoped character a future edit
  // introduces must be neutralized rather than read as authored structure.
  assert.strictEqual(SITE_OPENING[2], escapeMd(PERSON_DESCRIPTION));
  // The escape is transparent for the copy the site ships today, so no reachable prose changed
  assert.strictEqual(escapeMd(PERSON_DESCRIPTION), PERSON_DESCRIPTION);
  assert.include(buildLlmsTxt([]), PERSON_DESCRIPTION);
});

it("the reuse note names the frontmatter facts every published page twin actually publishes", () => {
  // The note is the one place an AI reader is told which keys to read a document's facts from.
  // A key it names that no page twin publishes guides the reader to a field that is not there, and a
  // key every page twin publishes that the note omits is never read at all — so the claim in the
  // note and the facts the builders emit are compared rather than trusted to agree. (The 404 twin
  // is deliberately outside the claim: it has no canonical URL or page type to publish.)
  const factsNote = AI_NOTES.find((note) => note.startsWith("Every published page twin states its headline facts"));
  assert.isDefined(factsNote, "the reuse notes say nothing about frontmatter");

  const claimedKeys = factsNote!.match(/`([^`]+)`/g)!.map((key) => key.slice(1, -1));
  // The set both kinds of twin share: a static twin's own kind and the detail twin's role, company,
  // year and skills are this document's own extras, not the headline facts the note describes.
  const twins: ReadonlyArray<MarkdownTwin> = [
    buildHomeMd({ experienceList: [sampleEmployment] }),
    buildExperienceMd({ seo: experienceSeo({ experience: sampleEmployment, preferredLanguage: "en" }) }),
  ];

  for (const key of claimedKeys) {
    for (const twin of twins) assert.isTrue(key in twin.facts, `no twin publishes a "${key}" fact the note names`);
  }

  const sharedKeys = Object.keys(twins[0]!.facts).filter((key) => key in twins[1]!.facts);
  assert.deepStrictEqual([...claimedKeys].sort(), [...sharedKeys].sort());
});

it("the index and home twin share one experience listing, with canonical citations only in the index", () => {
  // Both surfaces lead with the same Markdown twin and summary. The index alone adds the clean HTML
  // citation target, keeping its retrieval and citation roles explicit without duplicating list logic.
  const experienceList = [{ ...sampleEmployment, type: "e" as const, slug: "sample-job", role: "Backend Developer", company: "Sample Co" }];
  const index = buildLlmsTxt(experienceList);
  const twin = twinDocument(buildHomeMd({ experienceList }));
  const entry = "Backend Developer at Sample Co";
  const canonical = "https://www.remiforge.dev/sample-job";
  const twinRoute = "https://www.remiforge.dev/sample-job.md";
  const retrievalLink = `[${entry}](${twinRoute})`;

  // Read the index's own entry back and require the twin to carry the very same escaped summary,
  // rather than restating the excerpt by hand: one builder, one grouping, one escape pass.
  const indexEntry = index
    .split("\n")
    .map((line) => line.replace(/^-\s*/, ""))
    .find((line) => line.startsWith(retrievalLink));
  assert.isDefined(indexEntry, "the index lists the employment experience under its Markdown twin");
  const summary = (indexEntry ?? "").slice(retrievalLink.length + 2, (indexEntry ?? "").indexOf(" [HTML]("));
  assert.isNotEmpty(summary);
  assert.include(twin, `${retrievalLink}: ${summary}`);
  assert.include(indexEntry ?? "", `[HTML](${canonical})`);

  // The standalone twin needs no second link to the HTML representation it describes.
  assert.notInclude(twin, `[HTML](${canonical})`);

  // Both surfaces apply the same escape pass, so authored emphasis reaches both as text
  assert.notInclude(index, "**");
  assert.notInclude(twin, "**");
  assert.include(index, "\\*\\*");
  assert.include(twin, "\\*\\*");
});

it("the discovery list projects every crawl document from the shared catalogue", () => {
  assert.strictEqual(DISCOVERY_LINES.length, DISCOVERY_DOCUMENTS.length);
  for (const { name, summary, url } of DISCOVERY_DOCUMENTS) assert.include(DISCOVERY_LINES, `[${name}](${url}): ${summary}.`);
});

it("the unavailable twin publishes fixed English prose", () => {
  const body = unavailableMarkdownBody();

  assert.include(body, "# Content temporarily unavailable");
  assert.include(body, "The required portfolio content could not be loaded. Please try again shortly.");
});

it("the index fallback body names the document and restates the reuse policy", () => {
  // The index is plain text, so its fallback is prose rather than an escaped Markdown document:
  // naming the document tells a fetcher which request failed, and the reuse policy is restated so
  // a degraded read still learns what reuse is permitted. The note is the index's own first reuse
  // note, so the two surfaces cannot state different policies.
  const body = unavailableIndexBody("llms.txt");

  assert.include(body, "llms.txt is temporarily unavailable");
  assert.include(body, "required portfolio content could not be loaded");
  assert.include(body, AI_NOTES[0]);
  assert.isTrue(body.endsWith("\n"));
});
