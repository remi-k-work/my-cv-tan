import { assert, it } from "@effect/vitest";
import { STATIC_PAGES } from "@/domain/pages";
import { CONTACT_EMAIL } from "@/domain/site";
import { contactTwin, educationTwin, homeTwin, sampleEmployment } from "@/testing/fixtures";
import type { ExperienceList } from "@/features/experience/domain/models";

it("buildHomeMd groups work and projects and links to .md twins", () => {
  const md = homeTwin({ experienceList: [sampleEmployment] });
  assert.include(md, `canonical: "https://www.remiforge.dev/"`);
  assert.include(md, `title: "Remi Forge ● ${STATIC_PAGES["/"].copy.en.title}"`);
  assert.include(md, `description: "${STATIC_PAGES["/"].copy.en.description}"`);
  assert.include(md, `author: "Remi Forge"`);
  assert.include(md, `type: "overview"`);
  assert.notInclude(md, "Cite the canonical HTML URL");
  // Every advertised twin names the single English source document
  assert.include(md, `https://www.remiforge.dev/sample-role.md`);
  assert.include(md, `https://www.remiforge.dev/education.md`);
  // The single-request ingestion document is reachable from the twin itself, not only from llms.txt
  assert.include(md, `https://www.remiforge.dev/llms-full.txt`);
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
  // as a peer of "Documents" and "Pages", so a reader with no visual context could not tell a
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
  assert.isTrue((md.match(/^## /gm) ?? []).length >= 3); // Education, Documents, Pages
  assert.strictEqual((md.match(/^### /gm) ?? []).length, 2);

  const empty = educationTwin({ educationList: [] });
  assert.include(empty, "## Education");
  assert.include(empty, "_No entries._");
});

it("the education twin publishes English identity, documents and school facts", () => {
  const edu = educationTwin({ educationList: [] });
  assert.include(edu, `lang: "en"`);
  assert.include(edu, `title: "Remi Forge ● ${STATIC_PAGES["/education"].copy.en.title}"`);
  assert.include(edu, `description: "${STATIC_PAGES["/education"].copy.en.description}"`);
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
  assert.include(missing, `title: "Remi Forge ● ${STATIC_PAGES["/contact"].copy.en.title}"`);
  assert.include(missing, "## Channels");
  assert.include(missing, "[Contact Form](https://www.remiforge.dev/contact)");
  assert.include(missing, "Base: Rzeszów, Poland");
});

it("the contact twin advertises the same social profiles as the HTML page", () => {
  const md = contactTwin({});
  assert.include(md, `title: "Remi Forge ● ${STATIC_PAGES["/contact"].copy.en.title}"`);
  assert.notInclude(md, "Notes for AI systems");
  // The Channels line names the contact page's canonical — the same URL the contact <head>
  // publishes — read from the copy the shared frame resolved rather than derived a second time
  assert.include(md, "[Contact Form](https://www.remiforge.dev/contact) (same page in HTML)");
  assert.include(md, `- Email: ${CONTACT_EMAIL}`);
  assert.include(md, `[GitHub](https://github.com/remi-k-work)`);
  assert.include(md, `[LinkedIn](https://linkedin.com/in/remi-k-work)`);
  assert.include(md, "- Base: Rzeszów, Poland");
});

it("every static twin links its siblings and both AI indexes (the GEO crawl graph)", () => {
  const twins = [homeTwin({ experienceList: [sampleEmployment] }), educationTwin({ educationList: [] }), contactTwin({})];

  for (const md of twins) {
    assert.include(md, `[llms.txt](https://www.remiforge.dev/llms.txt)`);
    assert.include(md, `[llms-full.txt](https://www.remiforge.dev/llms-full.txt)`);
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
