// The absence half of the localization contract. Every other SEO test asserts a value it expects;
// these assert that English never leaks onto a Polish surface and that a translation never leaks
// onto the English-only machine surfaces. That is the failure mode a value assertion cannot see: a
// new builder branch or a re-added hardcoded pair quietly reintroduces one language

// services, features, and other libraries
import { assert, describe, it } from "@effect/vitest";
import { Record } from "effect";
import { readFileSync, readdirSync } from "node:fs";
import { join, sep } from "node:path";
import { contactHead, educationHead, experienceHead, homeHead } from "@/features/document-head/domain/page-head";
import { notFoundHead, unavailableHead } from "@/features/document-head/domain/route-heads";
import { buildContactMd, buildEducationMd, buildExperienceMd, buildHomeMd } from "@/features/markdown/domain/twins";
import { twinDocument } from "@/features/markdown/domain/format";
import { documentHeaders, machineDocument } from "@/lib/http";
import { buildLlmsTxt } from "@/features/discovery/domain/llms";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { experienceHeadline } from "@/features/experience/domain/helpers";
import { experiencePageIdentity } from "@/features/experience/domain/page-identity";
import { STATIC_PAGES, staticPage } from "@/domain/pages";
import { LLMS_TXT_INDEX, SITEMAP_INDEX } from "@/domain/links";
import { absoluteUrl } from "@/domain/urls";
import { DEFAULT_LANGUAGE, SITE_LANGUAGES } from "@/domain/language";
import { sampleEmployment, samplePortfolio } from "@/testing/fixtures";

// types
import type { PagePath } from "@/domain/models";
import type { PageHead } from "@/features/document-head/domain/models";
import type { MachineDocumentKind, MachineDocumentRequest } from "@/lib/http";

// The dictionary is primed exactly as a request primes it before any synchronous head runs
await initializeTranslations();

// One distinctive English phrase from each identity source that must never survive onto a Polish
// surface: the job title and a `knowsAbout` topic (site-wide), the person description and the place
// name. Each is specific enough that data (a project title, a school name) cannot trip the check
const ENGLISH_SENTINELS = ["Web Developer", "Web Development", "Passionate, self-taught", "Rzeszów, Poland"] as const;

// Their Polish counterparts, which must appear instead on every localized head
const POLISH_SENTINELS = ["Programista Stron Internetowych", "Tworzenie Stron Internetowych", "Rzeszów, Polska"] as const;

const plHeads: Readonly<Record<PagePath, PageHead>> = {
  "/": homeHead({ experienceList: [], ...testLocalizer("pl") }),
  "/education": educationHead({ educationList: [], ...testLocalizer("pl") }),
  "/contact": contactHead({ ...testLocalizer("pl") }),
};

// Production modules only: a feature's own tests may translate freely, because comparing languages
// is what they are for. The scan walks the source tree itself rather than trusting type checks.
const productionSourcesIn = (dir: string): ReadonlyArray<{ readonly path: string; readonly source: string }> => {
  const walk = (current: string): ReadonlyArray<{ readonly path: string; readonly source: string }> =>
    readdirSync(current, { withFileTypes: true }).flatMap((entry) => {
      const path = join(current, entry.name);
      if (entry.isDirectory()) return walk(path);
      const isTest = path.includes(`${sep}__tests__${sep}`) || /\.test\.tsx?$/.test(path);
      return /\.tsx?$/.test(entry.name) && !isTest ? [{ path, source: readFileSync(path, "utf8") }] : [];
    });

  return walk(dir);
};

const productionSources = (feature: string) => productionSourcesIn(join(process.cwd(), "src", "features", feature));

describe("a Polish document is Polish all the way through", () => {
  it("the sentinels are real: they do appear when the language is English", () => {
    // Guards the checks below from going vacuous if an identity source is renamed: the same head in
    // English must carry every English sentinel and none of the Polish ones
    const english = JSON.stringify(homeHead({ experienceList: [], ...testLocalizer("en") }));

    for (const sentinel of ENGLISH_SENTINELS) assert.include(english, sentinel);
    for (const sentinel of POLISH_SENTINELS) assert.notInclude(english, sentinel);
  });

  it("every static page head and its JSON-LD carry Polish prose and no English identity copy", () => {
    for (const [path, head] of Object.entries(plHeads)) {
      const serialized = JSON.stringify(head);

      for (const sentinel of ENGLISH_SENTINELS) assert.notInclude(serialized, sentinel, `${path}: leaked "${sentinel}"`);
      for (const sentinel of POLISH_SENTINELS) assert.include(serialized, sentinel, `${path}: missing "${sentinel}"`);
    }
  });

  it("an experience head is localized while the project's own words stay as authored", () => {
    const head = experienceHead({ experience: sampleEmployment, ...testLocalizer("pl") });
    const serialized = JSON.stringify(head);

    for (const sentinel of ENGLISH_SENTINELS) assert.notInclude(serialized, sentinel);
    for (const sentinel of POLISH_SENTINELS) assert.include(serialized, sentinel);
    // The role and company are data, not site copy: the head publishes them exactly as stored
    assert.include(serialized, sampleEmployment.role);
  });

  it("interpolated experience copy resolves through the dictionary in both languages", () => {
    // The headline and image alt carry authored data inside a dictionary sentence. Both languages
    // must render the sentence, interpolate the data, and never leak the raw `{placeholder}` template
    const en = JSON.stringify(experienceHead({ experience: samplePortfolio, ...testLocalizer("en") }));
    const pl = JSON.stringify(experienceHead({ experience: samplePortfolio, ...testLocalizer("pl") }));

    for (const serialized of [en, pl]) {
      assert.include(serialized, samplePortfolio.role);
      assert.notInclude(serialized, "{role}");
      assert.notInclude(serialized, "{company}");
      assert.notInclude(serialized, "{title}");
    }

    assert.include(en, "Portfolio project: Full-Stack Developer");
    assert.include(pl, "Projekt osobisty: Full-Stack Developer");
    assert.include(pl, "Zrzut ekranu przedstawiający Projekt osobisty: Full-Stack Developer");
  });

  it("the error heads are localized too, and publish no structured data", () => {
    for (const language of SITE_LANGUAGES) {
      for (const head of [notFoundHead(testLocalizer(language)), unavailableHead("/contact", testLocalizer(language))]) {
        assert.deepStrictEqual(head.scripts, [], "an error document must publish no JSON-LD");
        assert.notInclude(JSON.stringify(head), "application/ld+json");
      }
    }
    // The error copy is dictionary source, so a Polish error document cannot fall back to English
    assert.notInclude(JSON.stringify(notFoundHead(testLocalizer("pl"))), "Not Found");
    assert.notInclude(JSON.stringify(unavailableHead("/contact", testLocalizer("pl"))), "Page unavailable");
  });
});

describe("the machine-readable surfaces stay English", () => {
  it("the Markdown twins publish the English source while the Polish dictionary is primed", () => {
    const twins: Readonly<Record<PagePath, string>> = {
      "/": twinDocument(buildHomeMd([])),
      "/education": twinDocument(buildEducationMd([])),
      "/contact": twinDocument(buildContactMd()),
    };
    const polishLabels = Record.keys(STATIC_PAGES).map((path) => testTranslate("pl")(STATIC_PAGES[path].label));

    for (const path of Record.keys(STATIC_PAGES)) {
      const twin = twins[path];
      const source = staticPage(path, SOURCE_LOCALIZER);
      const polish = testTranslate("pl")(STATIC_PAGES[path].copy.heading);

      assert.include(twin, `lang: ${JSON.stringify(DEFAULT_LANGUAGE)}`, `${path}: twin language`);
      assert.include(twin, `# ${source.heading}`, `${path}: English heading`);
      // A twin that resolved the reader's language would carry the Polish heading and nav labels
      assert.notInclude(twin, `# ${polish}`, `${path}: leaked the Polish heading`);
      for (const label of polishLabels) assert.notInclude(twin, label, `${path}: leaked the Polish nav label "${label}"`);
    }
  });

  it("experience machine documents render the English source while the Polish dictionary is primed", () => {
    // The lexical scan below proves the features do not call the translator; this proves the
    // projections they do call cannot resolve Polish. Both halves are needed: a feature can stop
    // calling `translateFor` and still accept a localized identity object from its caller.
    const sourceHeadline = experienceHeadline(samplePortfolio, SOURCE_LOCALIZER);
    const polishHeadline = experienceHeadline(samplePortfolio, testLocalizer("pl"));
    assert.notStrictEqual(sourceHeadline, polishHeadline, "the two headlines must differ for this test to mean anything");

    const documents = [
      twinDocument(buildHomeMd([samplePortfolio])),
      twinDocument(buildExperienceMd(experiencePageIdentity(samplePortfolio, SOURCE_LOCALIZER))),
      buildLlmsTxt([samplePortfolio]),
      buildSitemapXml([samplePortfolio]),
    ];

    for (const document of documents) {
      assert.include(document, sourceHeadline);
      assert.notInclude(document, polishHeadline);
    }
  });

  it("every machine response pins Content-Language to English and never varies on locale", () => {
    // Every media family declares the cells a surface serves today, so a new kind is a compile
    // error here until the guarantee names it; each cell is asserted once
    const cellsByKind: Readonly<Record<MachineDocumentKind, ReadonlyArray<MachineDocumentRequest>>> = {
      twin: [
        { kind: "twin", outcome: "ok", body: "", canonical: absoluteUrl("/"), contentLocation: absoluteUrl("/index.md") },
        { kind: "twin", outcome: "notFound", body: "" },
        { kind: "twin", outcome: "unavailable", body: "" },
      ],
      txt: [
        { kind: "txt", outcome: "ok", body: buildLlmsTxt([]), contentLocation: LLMS_TXT_INDEX.url },
        { kind: "txt", outcome: "unavailable", body: "" },
      ],
      xml: [
        { kind: "xml", outcome: "ok", body: buildSitemapXml([]), contentLocation: SITEMAP_INDEX.url },
        { kind: "xml", outcome: "unavailable", body: "" },
      ],
    };

    for (const cell of Object.values(cellsByKind).flat()) {
      const response = machineDocument(cell);
      const cellName = `${cell.kind}/${cell.outcome}`;

      // The literal, not DEFAULT_LANGUAGE: the guarantee is English, so a constant drift must fail
      assert.strictEqual(response.headers.get("Content-Language"), "en", cellName);
      // The bytes are identical for every visitor, so a cache must not key them on a locale header
      assert.isNull(response.headers.get("Vary"), cellName);
    }
  });

  it("an HTML document alone negotiates the visitor's language", () => {
    // The contrast that gives the previous assertion meaning: only the localized surface varies
    const headers = documentHeaders("pl");

    assert.strictEqual(headers["Content-Language"], "pl");
    assert.include(headers.Vary, "Accept-Language");
  });

  it("the English-only features never call the translator", () => {
    // A translator call in `markdown` or `discovery` would register English-only copy in the
    // dictionary and start re-localizing a machine surface. Nothing else can see a call that does
    // not exist yet, so this rule is enforced against the source rather than the output
    const translatorCall = [/\bmsg\s*\(/u, /\btranslate(?:For)?\s*\(/u, /\buseGT\s*\(/u, /\buseMessages\s*\(/u];

    for (const feature of ["markdown", "discovery"]) {
      const files = productionSources(feature);
      assert.isAbove(files.length, 0, `${feature} has production modules to scan`);

      for (const { path, source } of files) {
        for (const pattern of translatorCall) {
          assert.notMatch(source, pattern, `${path} must not translate: the surface is English by design`);
        }
      }
    }
  });
});
