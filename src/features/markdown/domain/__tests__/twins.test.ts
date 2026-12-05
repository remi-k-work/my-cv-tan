import { assert, it } from "@effect/vitest";
import { buildContactTwin, buildEducationTwin, buildExperienceTwin, buildHomeTwin, NOT_FOUND_TWIN, twinDocument } from "../twins";
import { escapeMd } from "../format";
import { experiencePageIdentity } from "@/features/experience/domain/page-identity";
import { BRANDED_TITLE, NOT_FOUND_COPY } from "@/domain/site";
import { STATIC_PAGES, STATIC_PAGE_PATHS } from "@/domain/pages";
import { CONTACT_EMAIL } from "@/domain/site";
import { contactTwin, sampleEmployment } from "@/testing/fixtures";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import type { ExperienceList } from "@/features/experience/domain/models";
import type { StaticPagePath } from "@/domain/models";
import type { Twin } from "../twins";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";

const staticTwins: ReadonlyArray<{
  readonly path: StaticPagePath;
  readonly twin: string;
  readonly headings: number;
  readonly sections: number;
  readonly type: string;
}> = [
  { path: HOME_PATH, twin: twinDocument(buildHomeTwin([])), headings: 1, sections: 3, type: "overview" },
  { path: EDUCATION_PATH, twin: twinDocument(buildEducationTwin([])), headings: 1, sections: 3, type: "education" },
  { path: CONTACT_PATH, twin: twinDocument(buildContactTwin()), headings: 1, sections: 2, type: "contact" },
];

it("each static twin publishes the shared English frame with its own authored copy", () => {
  for (const { path, twin, headings, sections, type } of staticTwins) {
    const copy = STATIC_PAGES[path].copy;

    assert.include(twin, `canonical: "https://www.remiforge.dev${path === HOME_PATH ? "/" : path}"`, `${path} canonical`);
    assert.include(twin, `title: "Remi Forge ● ${copy.title}"`, `${path} branded title`);
    assert.include(twin, `description: "${copy.description}"`, `${path} description`);
    assert.include(twin, `author: "Remi Forge"`, `${path} author`);
    assert.include(twin, `type: "${type}"`, `${path} type`);
    assert.notInclude(twin, "Cite the canonical HTML URL");
    assert.notInclude(twin.toLowerCase(), "<html");
    assert.notInclude(twin.toLowerCase(), "<footer");
    assert.strictEqual((twin.match(/^# /gm) ?? []).length, headings, `${path} heading count`);
    assert.strictEqual((twin.match(/^## /gm) ?? []).length, sections, `${path} section count`);
  }
});

it("the home twin's two experience listings are one split: every experience exactly once", () => {
  const experienceList: ExperienceList = [
    { kind: "employment", slug: "job-a", year: "2024", role: "Dev", company: "Co", txt: "Work.", skillsUsed: ["TypeScript"], imageName: "01" },
    { kind: "portfolio", slug: "project-b", year: "2025", role: "Art", company: "Co", txt: "Play.", skillsUsed: ["React"], imageName: "01" },
    { kind: "portfolio", slug: "project-c", year: "2026", role: "Song", company: "Co", txt: "Sang.", skillsUsed: ["Effect"], imageName: "01" },
  ];
  const md = twinDocument(buildHomeTwin(experienceList));

  const sectionOf = (title: string) => md.split(`## ${title}\n`)[1]?.split("\n## ")[0] ?? "";
  const employment = sectionOf("Experience");
  const projects = sectionOf("Portfolio Projects");

  for (const { slug, kind } of experienceList) {
    const twin = `](${`https://www.remiforge.dev/${slug}.md`})`;
    const own = kind === "employment" ? employment : projects;
    const other = kind === "employment" ? projects : employment;

    assert.include(own, twin, `${slug} is listed under its own kind`);
    assert.notInclude(other, twin, `${slug} is not filed under the other kind`);
    assert.strictEqual(md.split(twin).length - 1, 1, `${slug} is advertised exactly once`);
  }

  const listed = [...employment.matchAll(/]\((https:\/\/[^)]+)\)/g), ...projects.matchAll(/]\((https:\/\/[^)]+)\)/g)].map(([, href]) => href);
  assert.deepStrictEqual(
    listed,
    experienceList.map(({ slug }) => `https://www.remiforge.dev/${slug}.md`)
  );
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
  assert.strictEqual((md.match(/^# /gm) ?? []).length, 1);
  assert.isTrue((md.match(/^## /gm) ?? []).length >= 3); // Education, Documents, Related documents
  assert.strictEqual((md.match(/^### /gm) ?? []).length, 2);

  const empty = twinDocument(buildEducationTwin([]));
  assert.include(empty, "## Education");
  assert.include(empty, "_No entries._");
});

it("the contact twin publishes its channels", () => {
  const contact = contactTwin();
  assert.notInclude(contact, "Notes for AI systems");
  assert.include(contact, "## Channels");
  assert.include(contact, "[Contact Form](https://www.remiforge.dev/contact) (same page in HTML)");
  assert.include(contact, `- Email: ${CONTACT_EMAIL}`);
  assert.include(contact, `[GitHub](https://github.com/remi-k-work)`);
  assert.include(contact, `[LinkedIn](https://linkedin.com/in/remi-k-work)`);
  assert.include(contact, "- Base: Rzeszów, Poland");
});

it("every static twin enumerates its siblings and the AI index from the one declaration", () => {
  const staticPaths = STATIC_PAGE_PATHS;
  const staticTwin = (path: StaticPagePath) =>
    twinDocument(
      {
        [HOME_PATH]: buildHomeTwin([]),
        [EDUCATION_PATH]: buildEducationTwin([]),
        [CONTACT_PATH]: buildContactTwin(),
      }[path]
    );
  const relatedOf = (document: string) => document.split("## Related documents\n")[1] ?? "";

  for (const path of staticPaths) {
    const links = relatedOf(staticTwin(path));

    assert.strictEqual((links.match(/^- \[/gm) ?? []).length, staticPaths.length - 1 + 1, `${path} sibling count`);
    assert.include(links, "[llms.txt](https://www.remiforge.dev/llms.txt)");
    assert.notInclude(links, STATIC_PAGES[path].twinPath);
    for (const sibling of staticPaths.filter((other) => other !== path)) {
      assert.include(links, STATIC_PAGES[sibling].twinPath);
    }
  }
});
it("the experience twin renders frontmatter, H1, skills and links without repeated crawler instructions", () => {
  const md = twinDocument(buildExperienceTwin(experiencePageIdentity(sampleEmployment, SOURCE_LOCALIZER)));
  assert.include(md, `canonical: "https://www.remiforge.dev/sample-role"`);
  assert.include(md, `author: "Remi Forge"`);
  assert.include(md, `# Full-Stack Developer at Sample Co`);
  assert.include(md, `- TypeScript`);
  assert.include(md, `## Links`);
  assert.include(md, `https://github.com/example/repo`);
  assert.include(md, `lang: "en"`);
  assert.include(md, `type: "work-experience"`);
  assert.include(md, `role: "Full-Stack Developer"`);
  assert.include(md, `company: "Sample Co"`);
  assert.include(md, `repository: "https://github.com/example/repo"`);
  assert.include(md, `image: "https://www.remiforge.dev/images/01-a.webp"`);
  assert.include(md, `image_alt: "Screenshot of Full-Stack Developer at Sample Co"`);
  assert.include(md, `image_type: "image/webp"`);
  assert.include(md, `image_width: "1600"`);
  assert.include(md, `image_height: "900"`);
  assert.notInclude(md, "Cite the canonical HTML URL");
  assert.notInclude(md.toLowerCase(), "<html");
  assert.notInclude(md.toLowerCase(), "<nav");
  assert.notInclude(md.toLowerCase(), "<footer");
  assert.include(md, "\\*\\*care\\*\\*");
  assert.include(md, "and #hashtags.");
  assert.strictEqual((md.match(/^# /gm) ?? []).length, 1);
  assert.isTrue((md.match(/^## /gm) ?? []).length >= 4);
  assert.strictEqual((md.match(/^### /gm) ?? []).length, 0);
});

it("an experience without optional links publishes neither empty facts nor an empty link section", () => {
  const bare = { ...sampleEmployment, gitHubLink: undefined, liveLink: undefined, videoLink: undefined };
  const { facts, body } = buildExperienceTwin(experiencePageIdentity(bare, SOURCE_LOCALIZER));

  for (const key of ["repository", "live", "video"]) {
    assert.isFalse(key in facts, `${key} must be absent rather than empty`);
  }
  assert.notInclude(body, "## Links");
});

it("experience link builders drop destinations that are not http(s) URLs", () => {
  const md = twinDocument(
    buildExperienceTwin(
      experiencePageIdentity({ ...sampleEmployment, gitHubLink: "javascript:alert(1)", liveLink: "ftp://example.com/file" }, SOURCE_LOCALIZER)
    )
  );

  assert.notInclude(md, "javascript:");
  assert.notInclude(md, "ftp://");
  assert.notInclude(md, "repository:");
  assert.notInclude(md, "live:");
  assert.notInclude(md, "## Links");
});

it("experience link labels are fixed English labels", () => {
  const everyLink = { ...sampleEmployment, liveLink: "https://example.com/live", videoLink: "https://example.com/video" };

  const md = twinDocument(buildExperienceTwin(experiencePageIdentity(everyLink, SOURCE_LOCALIZER)));
  assert.include(md, "[GitHub Repo](https://github.com/example/repo)");
  assert.include(md, "[Live Link](https://example.com/live)");
  assert.include(md, "[Watch Video](https://example.com/video)");
});

it("authored prose beginning with an indent cannot revive the marker its indent was hiding", () => {
  const twin = buildExperienceTwin(experiencePageIdentity({ ...sampleEmployment, txt: "    # Injected heading\n\n    - forged bullet" }, SOURCE_LOCALIZER));

  assert.include(twin.body, "\\# Injected heading");
  assert.strictEqual((twin.body.match(/^# /gm) ?? []).length, 1);
  assert.strictEqual(escapeMd("para\n\n    # indented heading"), "para\n\n    # indented heading");
});

it("buildExperienceTwin deduplicates repeated skills after normalizing whitespace in frontmatter and body", () => {
  const md = twinDocument(
    buildExperienceTwin(experiencePageIdentity({ ...sampleEmployment, skillsUsed: ["TypeScript", "React", "  TypeScript\n "] }, SOURCE_LOCALIZER))
  );

  assert.include(md, `skills: "TypeScript, React"`);
  assert.strictEqual((md.match(/^- TypeScript$/gm) ?? []).length, 1);
});

it("buildExperienceTwin normalizes layout whitespace in single-line frontmatter facts", () => {
  const experience = { ...sampleEmployment, role: "  Full-Stack\nDeveloper ", company: "Sample\t Co ", year: " Mar\n2026 " };
  const twin = buildExperienceTwin(experiencePageIdentity(experience, SOURCE_LOCALIZER));

  assert.strictEqual(twin.facts.role, "Full-Stack Developer");
  assert.strictEqual(twin.facts.company, "Sample Co");
  assert.strictEqual(twin.facts.year, "Mar 2026");
});

it("a not-found Twin publishes only honest identity facts and a route back into the site", () => {
  const { facts, body } = NOT_FOUND_TWIN;
  const { title } = NOT_FOUND_COPY;

  assert.deepStrictEqual(Object.keys(facts).sort(), ["author", "description", "lang", "title"]);
  assert.strictEqual(facts.title, BRANDED_TITLE(title));
  assert.include(body, `# ${title}`);
  assert.include(body, "No page for this address.");
  assert.include(body, "See [Home page](https://www.remiforge.dev/index.md) or [llms.txt](https://www.remiforge.dev/llms.txt).");
});

it("twinDocument emits one delimited YAML frontmatter block with safely quoted values", () => {
  const twin: Twin = { facts: { title: "a\n---\nb", description: "---", canonical: "https://www.remiforge.dev/sample-role" }, body: "body" };
  const document = twinDocument(twin);

  assert.strictEqual((document.match(/^---$/gm) ?? []).length, 2);
  assert.include(document, `title: "a\\n---\\nb"`);
  assert.include(document, `description: "---"`);
  assert.include(document, `canonical: "https://www.remiforge.dev/sample-role"`);
  assert.include(document, "body\n");

  const unsafe = twinDocument({ facts: { title: "bel\u007f c1\u0085 ls\u2028 ps\u2029" }, body: "" });
  for (const character of ["\u007f", "\u0085", "\u2028", "\u2029"]) assert.notInclude(unsafe, character);
  assert.include(unsafe, `title: "bel\\u007f c1\\u0085 ls\\u2028 ps\\u2029"`);
});
