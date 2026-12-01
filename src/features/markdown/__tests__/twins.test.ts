// The twin builders in ../twins: one document per page in the English source every published twin
// carries, the experience detail twin, and the dead-end documents a twin route serves when the
// address names no page.

import { assert, it } from "@effect/vitest";
import { Record } from "effect";
import { buildContactMd, buildEducationMd, buildExperienceMd, buildHomeMd, NOT_FOUND_TWIN } from "../twins";
import { escapeMd, twinDocument } from "../format";
import { experienceSeo } from "@/features/experience/domain/seo";
import { BRANDED_TITLE, NOT_FOUND_COPY } from "@/domain/site";
import { STATIC_PAGES } from "@/domain/pages";
import { CONTACT_EMAIL } from "@/domain/site";
import { contactTwin, educationTwin, homeTwin, sampleEmployment } from "@/testing/fixtures";
import { localizerFor } from "@/lib/gt-translations";
import type { ExperienceList } from "@/features/experience/domain/models";
import type { PagePath } from "@/domain/models";
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "@/domain/constants";

// --- The static page twins ---

it("buildHomeMd groups work and projects and links to .md twins", () => {
  const md = homeTwin({ experienceList: [sampleEmployment] });
  assert.include(md, `canonical: "https://www.remiforge.dev/"`);
  assert.include(md, `title: "Remi Forge ● ${STATIC_PAGES["/"].copy.title}"`);
  assert.include(md, `description: "${STATIC_PAGES["/"].copy.description}"`);
  assert.include(md, `author: "Remi Forge"`);
  assert.include(md, `type: "overview"`);
  assert.notInclude(md, "Cite the canonical HTML URL");
  // Every advertised twin names the single English source document
  assert.include(md, `https://www.remiforge.dev/sample-role.md`);
  assert.include(md, `https://www.remiforge.dev/education.md`);
  assert.strictEqual((md.match(/^# /gm) ?? []).length, 1);
  assert.strictEqual((md.match(/^## /gm) ?? []).length, 3);
  assert.notInclude(md, "Navigation");
  assert.notInclude(md, "Footer");
});

it("the home twin's two experience listings are one split: every experience exactly once", () => {
  // Both listings are rendered from one partition, so the document advertises every experience in
  // the list exactly once, under the kind it belongs to, in catalogue order. Splitting per section
  // instead is how a listing could drop an entry, repeat one, or file it under the wrong kind
  // without the other section being able to notice.
  const experienceList: ExperienceList = [
    { type: "e", slug: "job-a", year: "2024", role: "Dev", company: "Co", txt: "Work.", skillsUsed: ["TypeScript"], imageName: "" },
    { type: "p", slug: "project-b", year: "2025", role: "Art", company: "Co", txt: "Play.", skillsUsed: ["React"], imageName: "" },
    { type: "p", slug: "project-c", year: "2026", role: "Song", company: "Co", txt: "Sang.", skillsUsed: ["Effect"], imageName: "" },
  ];
  const md = homeTwin({ experienceList });

  const sectionOf = (title: string) => md.split(`## ${title}\n`)[1]?.split("\n## ")[0] ?? "";
  const employment = sectionOf("Experience");
  const projects = sectionOf("Portfolio Projects");

  for (const { slug, type } of experienceList) {
    const twin = `](${`https://www.remiforge.dev/${slug}.md`})`;
    const own = type === "e" ? employment : projects;
    const other = type === "e" ? projects : employment;

    assert.include(own, twin, `${slug} is listed under its own kind`);
    assert.notInclude(other, twin, `${slug} is not filed under the other kind`);
    // Exactly once in the whole document: the sibling index and the escape links never repeat it
    assert.strictEqual(md.split(twin).length - 1, 1, `${slug} is advertised exactly once`);
  }

  // And nothing else: the two listings publish the whole list, so no section grew a third kind
  const listed = [...employment.matchAll(/]\((https:\/\/[^)]+)\)/g), ...projects.matchAll(/]\((https:\/\/[^)]+)\)/g)].map(([, href]) => href);
  assert.deepStrictEqual(
    listed,
    experienceList.map(({ slug }) => `https://www.remiforge.dev/${slug}.md`)
  );
});

it("home Markdown links encode experience slugs consistently", () => {
  const experience = { ...sampleEmployment, slug: "my project" };
  const md = homeTwin({ experienceList: [experience] });
  assert.include(md, "https://www.remiforge.dev/my%20project.md");
});

it("the education twin nests each school one level below its own section", () => {
  // A school name is a content entry, not a section of the document: rendered at level 2 it sat
  // as a peer of "Documents" and "Related documents", so a reader with no visual context could not tell a
  // school's facts from the page's own structure
  const md = educationTwin({
    educationList: [
      { name: "Example School", year: "2020", location: "Poland", info: "Studied interaction design." },
      { name: "Second School", year: "2021", location: "Spain", info: "Studied colour." },
    ],
  });

  assert.include(md, "## Education");
  assert.include(md, "### Example School");
  assert.include(md, "### Second School");
  // The heading level is the only thing that changed: the facts and prose stay in the section
  assert.include(md, "- Years: 2020");
  assert.include(md, "Studied interaction design.");
  // One H1 per document, and the school entries sit strictly below the document's own sections
  assert.strictEqual((md.match(/^# /gm) ?? []).length, 1);
  assert.isTrue((md.match(/^## /gm) ?? []).length >= 3); // Education, Documents, Related documents
  assert.strictEqual((md.match(/^### /gm) ?? []).length, 2);

  const empty = educationTwin({ educationList: [] });
  assert.include(empty, "## Education");
  assert.include(empty, "_No entries._");
});

it("the education twin publishes English identity, documents and school facts", () => {
  const edu = educationTwin({ educationList: [] });
  assert.include(edu, `lang: "en"`);
  assert.include(edu, `title: "Remi Forge ● ${STATIC_PAGES["/education"].copy.title}"`);
  assert.include(edu, `description: "${STATIC_PAGES["/education"].copy.description}"`);
  assert.include(edu, "## Documents");
  assert.include(edu, "[CV (English)](https://www.remiforge.dev/my-cv.pdf)");
  assert.include(edu, "[CV (Polish)](https://www.remiforge.dev/my-cv-pl.pdf)");
  assert.include(edu, "[Certificates](https://www.remiforge.dev/my-certificates.pdf)");
  assert.include(edu, "_No entries._");

  const populated = educationTwin({
    educationList: [{ name: "Example School", year: "2020", location: "Poland", info: "Studied interaction design." }],
  });
  assert.include(populated, "Years: 2020");
  assert.include(populated, "Location: Poland");

  const missing = contactTwin({});
  assert.include(missing, `title: "Remi Forge ● ${STATIC_PAGES["/contact"].copy.title}"`);
  assert.include(missing, "## Channels");
  assert.include(missing, "[Contact Form](https://www.remiforge.dev/contact)");
  assert.include(missing, "Base: Rzeszów, Poland");
});

it("the contact twin advertises the same social profiles as the HTML page", () => {
  const md = contactTwin({});
  assert.include(md, `title: "Remi Forge ● ${STATIC_PAGES["/contact"].copy.title}"`);
  assert.notInclude(md, "Notes for AI systems");
  // The Channels line names the contact page's canonical — the same URL the contact <head>
  // publishes — read from the copy the shared frame resolved rather than derived a second time
  assert.include(md, "[Contact Form](https://www.remiforge.dev/contact) (same page in HTML)");
  assert.include(md, `- Email: ${CONTACT_EMAIL}`);
  assert.include(md, `[GitHub](https://github.com/remi-k-work)`);
  assert.include(md, `[LinkedIn](https://linkedin.com/in/remi-k-work)`);
  assert.include(md, "- Base: Rzeszów, Poland");
});

it("every static twin enumerates its siblings and the AI index from the one declaration", () => {
  // The sibling set is derived from STATIC_PAGES — the same table the HTML head, the sitemap and
  // the twin routes walk — so a page added there is picked up here, and one that never was cannot
  // appear. Counting the links is what catches a sibling set that silently drifted.
  const staticPaths = Record.keys(STATIC_PAGES);
  const staticTwin = (path: PagePath) =>
    twinDocument(
      {
        [HOME_PATH]: buildHomeMd({ experienceList: [] }),
        [EDUCATION_PATH]: buildEducationMd({ educationList: [] }),
        [CONTACT_PATH]: buildContactMd({}),
      }[path]
    );
  // The Related documents section is the document's last, so everything after its heading is it
  const relatedOf = (document: string) => document.split("## Related documents\n")[1] ?? "";

  for (const path of staticPaths) {
    const links = relatedOf(staticTwin(path));

    // Every other static page plus the AI index — nothing else, exactly once each
    assert.strictEqual((links.match(/^- \[/gm) ?? []).length, staticPaths.length - 1 + 1, `${path} sibling count`);
    assert.include(links, "[llms.txt](https://www.remiforge.dev/llms.txt)");
    // No twin advertises itself, and every sibling is named
    assert.notInclude(links, STATIC_PAGES[path].mdHref);
    for (const sibling of staticPaths.filter((other) => other !== path)) {
      assert.include(links, STATIC_PAGES[sibling].mdHref);
    }
  }
});

it("every static twin links its siblings and the AI index (the GEO crawl graph)", () => {
  const twins = [homeTwin({ experienceList: [sampleEmployment] }), educationTwin({ educationList: [] }), contactTwin({})];

  for (const md of twins) {
    assert.include(md, `[llms.txt](https://www.remiforge.dev/llms.txt)`);
  }

  // A static twin never advertises itself; the home twin points at the two subpages, each
  // subpage points back home, and the detail twin points at the home twin
  const home = twins[0]!;
  const education = twins[1]!;
  const contact = twins[2]!;
  assert.notInclude(home, "index.md");
  assert.include(education, "[Home page](https://www.remiforge.dev/index.md)");
  assert.include(education, "[Contact](https://www.remiforge.dev/contact.md)");
  // A twin never advertises itself
  assert.notInclude(education, "[Education \\& Certificates](");
  assert.include(contact, "[Home page](https://www.remiforge.dev/index.md)");
  assert.include(contact, "[Education \\& Certificates](https://www.remiforge.dev/education.md)");
});

// --- The experience detail twin ---

it("the experience twin renders frontmatter, H1, skills and links without repeated crawler instructions", () => {
  const md = twinDocument(buildExperienceMd({ seo: experienceSeo({ experience: sampleEmployment, ...localizerFor("en") }) }));
  assert.include(md, `canonical: "https://www.remiforge.dev/sample-role"`);
  // author mirrors the HTML author meta on every twin
  assert.include(md, `author: "Remi Forge"`);
  assert.include(md, `# Full-Stack Developer at Sample Co`);
  assert.include(md, `- TypeScript`);
  assert.include(md, `## Links`);
  assert.include(md, `https://github.com/example/repo`);
  assert.include(md, `lang: "en"`);
  assert.include(md, `type: "work-experience"`);
  // Discrete frontmatter facts stay queryable without parsing the title or body
  assert.include(md, `role: "Full-Stack Developer"`);
  assert.include(md, `company: "Sample Co"`);
  assert.include(md, `repository: "https://github.com/example/repo"`);
  assert.include(md, `image: "https://www.remiforge.dev/images/01-a.webp"`);
  assert.include(md, `image_alt: "Screenshot of Full-Stack Developer at Sample Co"`);
  assert.include(md, `image_type: "image/webp"`);
  assert.include(md, `image_width: "1600"`);
  assert.include(md, `image_height: "900"`);
  assert.notInclude(md, "Cite the canonical HTML URL");
  // Twins stay UI-chrome free: no navs, footers, or scripts ever reach the Markdown surface
  assert.notInclude(md.toLowerCase(), "<html");
  assert.notInclude(md.toLowerCase(), "<nav");
  assert.notInclude(md.toLowerCase(), "<footer");
  // Body prose must be escaped (frontmatter is YAML-quoted, so raw chars are fine there): the
  // inline constructors are neutralized, while markers that only bind at a line start survive
  assert.include(md, "\\*\\*care\\*\\*");
  assert.include(md, "and #hashtags.");
  // One H1 per document, flat H2 hierarchy: an AI parser reads the shape without visual context
  assert.strictEqual((md.match(/^# /gm) ?? []).length, 1);
  assert.isTrue((md.match(/^## /gm) ?? []).length >= 4);
  assert.strictEqual((md.match(/^### /gm) ?? []).length, 0);
});

it("experience Markdown canonical encodes a slug as one path segment", () => {
  const experience = { ...sampleEmployment, slug: "résumé & more" };
  const md = twinDocument(buildExperienceMd({ seo: experienceSeo({ experience, ...localizerFor("en") }) }));
  assert.include(md, `canonical: "https://www.remiforge.dev/r%C3%A9sum%C3%A9%20%26%20more"`);
});

it("the experience twin omits the Links section when the experience has no links", () => {
  const md = twinDocument(buildExperienceMd({ seo: experienceSeo({ experience: { ...sampleEmployment, gitHubLink: undefined }, ...localizerFor("en") }) }));
  assert.include(md, `## Skills Used`);
  assert.notInclude(md, `## Links`);
});

it("an experience without optional content publishes neither empty facts nor empty sections", () => {
  const bare = {
    ...sampleEmployment,
    imageName: "",
    skillsUsed: [" \n "] as const,
    gitHubLink: undefined,
    liveLink: undefined,
    videoLink: undefined,
  };
  const { facts, body } = buildExperienceMd({ seo: experienceSeo({ experience: bare, ...localizerFor("en") }) });

  for (const key of ["skills", "repository", "live", "video", "image", "image_alt", "image_type", "image_width", "image_height"]) {
    assert.isFalse(key in facts, `${key} must be absent rather than empty`);
  }
  assert.notInclude(body, "## Skills Used");
  assert.notInclude(body, "## Links");
});

it("experience link builders drop destinations that are not http(s) URLs", () => {
  // The Experience schema accepts any non-empty string, so the link builder is the one place a
  // hostile scheme can be stopped before it reaches a crawler-parseable document.
  const md = twinDocument(
    buildExperienceMd({
      seo: experienceSeo({
        experience: { ...sampleEmployment, gitHubLink: "javascript:alert(1)", liveLink: "ftp://example.com/file" },
        ...localizerFor("en"),
      }),
    })
  );

  assert.notInclude(md, "javascript:");
  assert.notInclude(md, "ftp://");
  assert.notInclude(md, "repository:");
  assert.notInclude(md, "live:");
  // Every link dropped: the section itself disappears instead of rendering an empty shell
  assert.notInclude(md, "## Links");
});

it("experience link labels are fixed English labels", () => {
  const everyLink = { ...sampleEmployment, liveLink: "https://example.com/live", videoLink: "https://example.com/video" };

  const md = twinDocument(buildExperienceMd({ seo: experienceSeo({ experience: everyLink, ...localizerFor("en") }) }));
  assert.include(md, "[GitHub Repo](https://github.com/example/repo)");
  assert.include(md, "[Live Link](https://example.com/live)");
  assert.include(md, "[Watch Video](https://example.com/video)");
});

it("authored prose beginning with an indent cannot revive the marker its indent was hiding", () => {
  // The pass's own trim deletes a *leading* indent, because the published block is joined after a
  // blank line and so always starts a line. That indent is the only reason the block rules leave a
  // four-space or tab marker literal, so trimming it away published a live heading, bullet or
  // delimiter row: authored prose beginning with "    # x" forged a second H1 in the twin body.
  const twin = buildExperienceMd({
    seo: experienceSeo({ experience: { ...sampleEmployment, txt: "    # Injected heading\n\n    - forged bullet" }, ...localizerFor("en") }),
  });

  assert.include(twin.body, "\\# Injected heading");
  // One H1 per document: the forged heading is neutralized, not merely re-indented
  assert.strictEqual((twin.body.match(/^# /gm) ?? []).length, 1);
  // The later block keeps its indent, and so the code block the author actually wrote
  assert.strictEqual(escapeMd("para\n\n    # indented heading"), "para\n\n    # indented heading");
});

it("buildExperienceMd deduplicates repeated skills after normalizing whitespace in frontmatter and body", () => {
  const md = twinDocument(
    buildExperienceMd({
      seo: experienceSeo({
        experience: { ...sampleEmployment, skillsUsed: ["TypeScript", "React", "  TypeScript\n "] },
        ...localizerFor("en"),
      }),
    })
  );

  assert.include(md, `skills: "TypeScript, React"`);
  assert.strictEqual((md.match(/^- TypeScript$/gm) ?? []).length, 1);
});

it("buildExperienceMd normalizes layout whitespace in single-line frontmatter facts", () => {
  const experience = { ...sampleEmployment, role: "  Full-Stack\nDeveloper ", company: "Sample\t Co ", year: " Mar\n2026 " };
  const twin = buildExperienceMd({ seo: experienceSeo({ experience, ...localizerFor("en") }) });

  assert.strictEqual(twin.facts.role, "Full-Stack Developer");
  assert.strictEqual(twin.facts.company, "Sample Co");
  assert.strictEqual(twin.facts.year, "Mar 2026");
});

// --- The dead-end documents a twin route serves for an address that names no page ---

it("a dead-end twin publishes one English message and its escape route back into the site", () => {
  const { body } = NOT_FOUND_TWIN;

  assert.include(body, "No page for this address.");
  // The escape is the one sentence every failure document closes on, so a crawler that followed a
  // bad address always has a way back into the site
  assert.include(body, "See [Home page](https://www.remiforge.dev/index.md) or [llms.txt](https://www.remiforge.dev/llms.txt).");
});

it("a 404 publishes only the identity facts it can honestly claim", () => {
  // A missing page has no canonical URL and no page type, so the AI reuse note names the facts a
  // page twin publishes, not facts every twin including this one carries.
  const { facts } = NOT_FOUND_TWIN;

  assert.deepStrictEqual(Object.keys(facts).sort(), ["author", "description", "lang", "title"]);
});

it("a 404 twin shares its branded title with the HTML head", () => {
  const { facts, body } = NOT_FOUND_TWIN;
  const { title } = NOT_FOUND_COPY;

  assert.strictEqual(facts.title, BRANDED_TITLE(title));
  assert.include(body, `# ${title}`);
});
