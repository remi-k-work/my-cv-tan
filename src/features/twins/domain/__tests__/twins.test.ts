import { assert, it } from "@effect/vitest";
import { Array, Option, Record, String, pipe } from "effect";
import { buildContactTwin, buildEducationTwin, buildHomeTwin } from "../static-twins";
import { buildExperienceTwin } from "../experience-twin";
import { twinDocument } from "../twin-document";
import { STATIC_PAGES } from "@/domain/pages";
import { decodeTwinFrontmatter } from "@/testing/twin-frontmatter";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH, STATIC_PAGE_PATHS } from "@/domain/page-paths";
import { CONTACT_EMAIL } from "@/domain/site";
import { escapeMdInline } from "@/domain/markdown";
import { sampleEmployment } from "@/testing/fixtures";
import { discoveryCatalog } from "@/features/discovery/domain/catalog";
import { experiencePageAddress } from "@/domain/experience-address";
import type { ExperienceList } from "@/features/experience/domain/models";
import type { StaticPagePath } from "@/domain/pages";
import type { Twin } from "../twin-document";

const EMPTY_CATALOG = discoveryCatalog([]);
const SAMPLE_EXPERIENCE_ADDRESS = experiencePageAddress(sampleEmployment.slug);

// Counts every match of a global pattern; an absent match counts as zero
const matchCount = (text: string, pattern: RegExp) => Array.length(Array.fromIterable(String.matchAll(text, pattern)));

// Twin links are the only Markdown links in the home twin's two listing sections
const TWIN_LINK = /]\((https:\/\/[^)]+)\)/g;
const hrefsOf = (section: string) => Array.map(Array.fromIterable(String.matchAll(section, TWIN_LINK)), ([, href]) => href);

const staticTwins: ReadonlyArray<{
  readonly path: StaticPagePath;
  readonly twin: string;
}> = [
  { path: HOME_PATH, twin: twinDocument(buildHomeTwin(EMPTY_CATALOG)) },
  { path: EDUCATION_PATH, twin: twinDocument(buildEducationTwin([])) },
  { path: CONTACT_PATH, twin: twinDocument(buildContactTwin()) },
];

it("the home twin's two experience listings are one split: every experience exactly once", () => {
  const experienceList: ExperienceList = [
    { kind: "employment", slug: "job-a", year: "2024", role: "Dev", company: "Co", txt: "Work.", skillsUsed: ["TypeScript"], imageName: "01" },
    { kind: "portfolio", slug: "project-b", year: "2025", role: "Art", company: "Co", txt: "Play.", skillsUsed: ["React"], imageName: "01" },
    { kind: "portfolio", slug: "project-c", year: "2026", role: "Song", company: "Co", txt: "Sang.", skillsUsed: ["Effect"], imageName: "01" },
  ];
  const md = twinDocument(buildHomeTwin(discoveryCatalog(experienceList)));

  const sectionOf = (title: string) =>
    pipe(
      String.split(md, `## ${title}\n`),
      Array.get(1),
      Option.map((section) => Array.headNonEmpty(String.split(section, "\n## "))),
      Option.getOrElse(() => "")
    );
  const employment = sectionOf("Experience");
  const projects = sectionOf("Portfolio Projects");

  for (const { slug, kind } of experienceList) {
    const twin = `](${`https://www.remiforge.dev/${slug}.md`})`;
    const own = kind === "employment" ? employment : projects;
    const other = kind === "employment" ? projects : employment;

    assert.include(own, twin, `${slug} is listed under its own kind`);
    assert.notInclude(other, twin, `${slug} is not filed under the other kind`);
    assert.strictEqual(Array.length(String.split(md, twin)) - 1, 1, `${slug} is advertised exactly once`);
  }

  const listed = [...hrefsOf(employment), ...hrefsOf(projects)];
  assert.deepStrictEqual(
    listed,
    Array.map(experienceList, ({ slug }) => `https://www.remiforge.dev/${slug}.md`)
  );
  assert.notInclude(md, "[HTML](");
});

it("the education twin nests each school one level below its own section", () => {
  const md = twinDocument(
    buildEducationTwin([
      { name: "Example School", year: "2020", location: "Poland", info: "Studied interaction design." },
      { name: "Second School", year: "2021", location: "Spain", info: "Studied colour." },
    ])
  );

  assert.include(md, "## Education");
  assert.include(md, "### Example School");
  assert.include(md, "### Second School");
  assert.include(md, "- Years: 2020");
  assert.include(md, "Studied interaction design.");
  assert.strictEqual(matchCount(md, /^# /gm), 1);
  assert.isTrue(matchCount(md, /^## /gm) >= 3); // Education, Documents, Related documents
  assert.strictEqual(matchCount(md, /^### /gm), 2);

  const empty = twinDocument(buildEducationTwin([]));
  assert.include(empty, "## Education");
  assert.include(empty, "_No entries._");
});

it("the contact twin publishes its channels", () => {
  const contact = twinDocument(buildContactTwin());
  assert.notInclude(contact, "Notes for AI systems");
  assert.include(contact, "## Channels");
  assert.include(contact, "[Contact Form](https://www.remiforge.dev/contact) (same page in HTML)");
  assert.include(contact, `- Email: ${CONTACT_EMAIL}`);
  assert.include(contact, `[GitHub](https://github.com/remi-k-work)`);
  assert.include(contact, `[LinkedIn](https://linkedin.com/in/remi-k-work)`);
  assert.include(contact, "- Base: Rzeszów, Poland");
});

it("every static twin enumerates its siblings and the AI index from the one declaration", () => {
  for (const { path, twin } of staticTwins) {
    const links = pipe(
      String.split(twin, "## Related documents\n"),
      Array.get(1),
      Option.getOrElse(() => "")
    );

    assert.strictEqual(matchCount(links, /^- \[/gm), Array.length(STATIC_PAGE_PATHS), `${path} sibling count`);
    assert.include(links, "[llms.txt](https://www.remiforge.dev/llms.txt)");
    assert.notInclude(links, STATIC_PAGES[path].twinPath);
    for (const sibling of Array.filter(STATIC_PAGE_PATHS, (other) => other !== path)) {
      assert.include(links, `[${escapeMdInline(STATIC_PAGES[sibling].label)}]`);
      assert.include(links, STATIC_PAGES[sibling].twinPath);
    }
  }
});
it("experience twins publish only valid optional links, with fixed labels and no empty facts", () => {
  const everyLink = { ...sampleEmployment, liveLink: "https://example.com/live", videoLink: "https://example.com/video" };
  const linked = twinDocument(buildExperienceTwin(everyLink, SAMPLE_EXPERIENCE_ADDRESS));

  assert.include(linked, "[GitHub Repo](https://github.com/example/repo)");
  assert.include(linked, "[Live Link](https://example.com/live)");
  assert.include(linked, "[Watch Video](https://example.com/video)");

  const withoutLinks = [
    { ...sampleEmployment, gitHubLink: undefined, liveLink: undefined, videoLink: undefined },
    { ...sampleEmployment, gitHubLink: "javascript:alert(1)", liveLink: "ftp://example.com/file", videoLink: undefined },
  ];
  for (const experience of withoutLinks) {
    const { facts, body } = buildExperienceTwin(experience, SAMPLE_EXPERIENCE_ADDRESS);

    for (const key of ["repository", "live", "video"]) assert.isFalse(key in facts, `${key} must be absent`);
    assert.notInclude(body, "## Links");
    assert.notInclude(body, "javascript:");
    assert.notInclude(body, "ftp://");
  }
});

it("authored prose beginning with an indent cannot revive the marker its indent was hiding", () => {
  const twin = buildExperienceTwin({ ...sampleEmployment, txt: "    # Injected heading\n\n    - forged bullet" }, SAMPLE_EXPERIENCE_ADDRESS);

  assert.include(twin.body, "\\# Injected heading");
  assert.strictEqual(matchCount(twin.body, /^# /gm), 1);
});

it("buildExperienceTwin normalizes single-line facts and deduplicates skills in frontmatter and body", () => {
  const experience = {
    ...sampleEmployment,
    role: "  Full-Stack\nDeveloper ",
    company: "Sample\t Co ",
    year: " Mar\n2026 ",
    skillsUsed: ["TypeScript", "React", "  TypeScript\n "] as [string, ...Array<string>],
  };
  const twin = buildExperienceTwin(experience, SAMPLE_EXPERIENCE_ADDRESS);
  const md = twinDocument(twin);

  assert.strictEqual(twin.facts.role, "Full-Stack Developer");
  assert.strictEqual(twin.facts.company, "Sample Co");
  assert.strictEqual(twin.facts.year, "Mar 2026");
  const facts = decodeTwinFrontmatter(md);
  assert.deepStrictEqual(facts, twin.facts);
  assert.strictEqual(facts.type, "work-experience");
  assert.strictEqual(facts.start_date, "2026-03");
  assert.isFalse(Record.has(facts, "end_date"));
  assert.strictEqual(facts.skills, "TypeScript, React");
  assert.strictEqual(matchCount(md, /^- TypeScript$/gm), 1);
});

it("twinDocument emits delimited YAML frontmatter that round-trips values in key order", () => {
  const twin: Twin = {
    facts: { title: "a\n---\nb", description: "---", canonical: "https://www.remiforge.dev/sample-role", count: "123", plain: "Plain text" },
    body: "body",
  };
  const document = twinDocument(twin);

  assert.strictEqual(matchCount(document, /^---$/gm), 2);
  assert.deepStrictEqual(Record.keys(decodeTwinFrontmatter(document)), Record.keys(twin.facts));
  assert.deepStrictEqual(decodeTwinFrontmatter(document), twin.facts);
  assert.include(document, "body\n");
});

it("twinDocument keeps hostile frontmatter values inside the frontmatter and round-trips them", () => {
  const hostile = "before\n---\nafter\u0001 c1\u0085 ls\u2028 ps\u2029 lone\uD800";
  const facts = { title: hostile, description: "---", numeric: "42" };
  const document = twinDocument({ facts, body: "" });

  assert.strictEqual(matchCount(document, /^---$/gm), 2);
  for (const character of ["\u0001", "\u0085", "\u2028", "\u2029", "\uD800"]) assert.notInclude(document, character);
  assert.deepStrictEqual(decodeTwinFrontmatter(document), facts);
});
