import { assert, it } from "@effect/vitest";
import { Option } from "effect";
import { buildExperienceMd } from "../twins";
import { buildNotFoundMd } from "../fallback";
import { twinDocument } from "../format";
import { escapeMd } from "../escape";
import { experienceSeo } from "@/features/experience/domain/seo";
import { BRANDED_TITLE, NOT_FOUND_COPY } from "@/domain/site";
import { sampleEmployment } from "@/testing/fixtures";

it("the experience twin renders frontmatter, H1, skills and links without repeated crawler instructions", () => {
  const md = twinDocument(buildExperienceMd({ seo: experienceSeo({ experience: sampleEmployment, preferredLanguage: "en" }) }));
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
  const md = twinDocument(buildExperienceMd({ seo: experienceSeo({ experience, preferredLanguage: "en" }) }));
  assert.include(md, `canonical: "https://www.remiforge.dev/r%C3%A9sum%C3%A9%20%26%20more"`);
});

it("the experience twin omits the Links section when the experience has no links", () => {
  const md = twinDocument(buildExperienceMd({ seo: experienceSeo({ experience: { ...sampleEmployment, gitHubLink: undefined }, preferredLanguage: "en" }) }));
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
  const { facts, body } = buildExperienceMd({ seo: experienceSeo({ experience: bare, preferredLanguage: "en" }) });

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
        preferredLanguage: "en",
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

  const md = twinDocument(buildExperienceMd({ seo: experienceSeo({ experience: everyLink, preferredLanguage: "en" }) }));
  assert.include(md, "[GitHub Repo](https://github.com/example/repo)");
  assert.include(md, "[Live Link](https://example.com/live)");
  assert.include(md, "[Watch Video](https://example.com/video)");
});

it("a 404 keeps the raw slug in frontmatter and escapes only the prose path", () => {
  // The slug reaches two different documents: YAML frontmatter, where it must stay raw between
  // JSON quotes, and the Markdown body, where its significant characters must be escaped so the
  // prose path cannot fabricate emphasis or structure.
  const md = twinDocument(buildNotFoundMd({ slug: Option.some("*draft*") }));
  const frontmatterBlock = md.split("\n\n")[0] ?? "";

  assert.include(frontmatterBlock, '\\"*draft*\\"');
  assert.notInclude(frontmatterBlock, "\\*draft");
  assert.include(md, "No Markdown document exists for /\\*draft\\*.");
});

it("an unparseable twin address never quotes a fabricated slug", () => {
  // The URL carried no decodable slug, so the document says so: an AI citation must never read
  // back an identifier ("unknown") that was never requested
  const md = twinDocument(buildNotFoundMd({ slug: Option.none() }));
  assert.include(md, "No Markdown document exists for this address.");
  assert.include(md, "No page for this address.");
  assert.notInclude(md, "unknown");
});

it("a 404 publishes only the identity facts it can honestly claim", () => {
  // A missing page has no canonical URL and no page type, so the AI reuse note names the facts a
  // page twin publishes, not facts every twin including this one carries.
  const { facts } = buildNotFoundMd({ slug: Option.none() });

  assert.deepStrictEqual(Object.keys(facts).sort(), ["author", "description", "lang", "title"]);
});

it("a 404 twin shares its branded title with the HTML head", () => {
  const { facts, body } = buildNotFoundMd({ slug: Option.none() });
  const { title } = NOT_FOUND_COPY.en;

  assert.strictEqual(facts.title, BRANDED_TITLE(title));
  assert.include(body, `# ${title}`);
});

// regression guards from regression-guards.test.ts

it("authored prose beginning with an indent cannot revive the marker its indent was hiding", () => {
  // The pass's own trim deletes a *leading* indent, because the published block is joined after a
  // blank line and so always starts a line. That indent is the only reason the block rules leave a
  // four-space or tab marker literal, so trimming it away published a live heading, bullet or
  // delimiter row: authored prose beginning with "    # x" forged a second H1 in the twin body.
  const twin = buildExperienceMd({
    seo: experienceSeo({ experience: { ...sampleEmployment, txt: "    # Injected heading\n\n    - forged bullet" }, preferredLanguage: "en" }),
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
        preferredLanguage: "en",
      }),
    })
  );

  assert.include(md, `skills: "TypeScript, React"`);
  assert.strictEqual((md.match(/^- TypeScript$/gm) ?? []).length, 1);
});

it("buildExperienceMd normalizes layout whitespace in single-line frontmatter facts", () => {
  const experience = { ...sampleEmployment, role: "  Full-Stack\nDeveloper ", company: "Sample\t Co ", year: " Mar\n2026 " };
  const twin = buildExperienceMd({ seo: experienceSeo({ experience, preferredLanguage: "en" }) });

  assert.strictEqual(twin.facts.role, "Full-Stack Developer");
  assert.strictEqual(twin.facts.company, "Sample Co");
  assert.strictEqual(twin.facts.year, "Mar 2026");
});
