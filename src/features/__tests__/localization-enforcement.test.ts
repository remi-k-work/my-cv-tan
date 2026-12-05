import { assert, describe, it } from "@effect/vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join, sep } from "node:path";
import { contactHead, educationHead, experienceHead, homeHead } from "@/features/document-head/domain/page-head";
import { buildContactTwin, buildEducationTwin, buildExperienceTwin, buildHomeTwin } from "@/features/markdown/domain/twins";
import { twinDocument } from "@/features/markdown/domain/twins";
import { negotiatedHtmlHeaders, machineDocumentResponse } from "@/lib/http";
import { buildAiIndex } from "@/features/discovery/domain/ai-index";
import { buildSitemapXml } from "@/features/discovery/domain/sitemap";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { SOURCE_LOCALIZER } from "@/lib/gt-translations";
import { experienceHeadline } from "@/features/experience/domain/helpers";
import { experiencePageIdentity } from "@/features/experience/domain/page-identity";
import { STATIC_PAGES, STATIC_PAGE_PATHS, staticPage } from "@/domain/pages";
import { AI_INDEX, SITEMAP_URL } from "@/domain/links";
import { absoluteUrl } from "@/domain/urls";
import { SOURCE_LANGUAGE } from "@/domain/language";
import { sampleEmployment, samplePortfolio } from "@/testing/fixtures";

import type { StaticPagePath } from "@/domain/models";
import type { PageHead } from "@/features/document-head/domain/models";
import type { MachineDocument } from "@/lib/http";

await initializeTranslations();

const ENGLISH_SENTINELS = ["Web Developer", "Web Development", "Passionate, self-taught", "Rzeszów, Poland"] as const;
const POLISH_SENTINELS = ["Programista Stron Internetowych", "Tworzenie Stron Internetowych", "Rzeszów, Polska"] as const;

const plHeads: Readonly<Record<StaticPagePath, PageHead>> = {
  "/": homeHead({ experienceList: [], ...testLocalizer("pl") }),
  "/education": educationHead({ educationList: [], ...testLocalizer("pl") }),
  "/contact": contactHead({ ...testLocalizer("pl") }),
};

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
    assert.include(serialized, sampleEmployment.role);
  });

  it("interpolated experience copy resolves through the dictionary in both languages", () => {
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
});

describe("Machine documents stay English", () => {
  it("the Twins publish the English source while the Polish dictionary is primed", () => {
    const twins: Readonly<Record<StaticPagePath, string>> = {
      "/": twinDocument(buildHomeTwin([])),
      "/education": twinDocument(buildEducationTwin([])),
      "/contact": twinDocument(buildContactTwin()),
    };
    const polishLabels = STATIC_PAGE_PATHS.map((path) => testTranslate("pl")(STATIC_PAGES[path].label));

    for (const path of STATIC_PAGE_PATHS) {
      const twin = twins[path];
      const source = staticPage(path, SOURCE_LOCALIZER);
      const polish = testTranslate("pl")(STATIC_PAGES[path].copy.heading);

      assert.include(twin, `lang: ${JSON.stringify(SOURCE_LANGUAGE)}`, `${path}: twin language`);
      assert.include(twin, `# ${source.heading}`, `${path}: English heading`);
      // A twin that resolved the reader's language would carry the Polish heading and nav labels
      assert.notInclude(twin, `# ${polish}`, `${path}: leaked the Polish heading`);
      for (const label of polishLabels) assert.notInclude(twin, label, `${path}: leaked the Polish nav label "${label}"`);
    }
  });

  it("experience prose in machine documents renders the English source while the Polish dictionary is primed", () => {
    const sourceHeadline = experienceHeadline(samplePortfolio, SOURCE_LOCALIZER);
    const polishHeadline = experienceHeadline(samplePortfolio, testLocalizer("pl"));
    assert.notStrictEqual(sourceHeadline, polishHeadline, "the two headlines must differ for this test to mean anything");

    const documents = [
      twinDocument(buildHomeTwin([samplePortfolio])),
      twinDocument(buildExperienceTwin(experiencePageIdentity(samplePortfolio, SOURCE_LOCALIZER))),
      buildAiIndex([samplePortfolio]),
    ];

    for (const document of documents) {
      assert.include(document, sourceHeadline);
      assert.notInclude(document, polishHeadline);
    }
  });

  it("every machine response pins Content-Language to English and never varies on locale", () => {
    const cellsByKind: Readonly<Record<MachineDocument["kind"], ReadonlyArray<MachineDocument>>> = {
      twin: [
        { kind: "twin", outcome: "ok", body: "", canonical: absoluteUrl("/"), contentLocation: absoluteUrl("/index.md") },
        { kind: "twin", outcome: "notFound", body: "" },
        { kind: "twin", outcome: "unavailable", body: "" },
      ],
      txt: [
        { kind: "txt", outcome: "ok", body: buildAiIndex([]), contentLocation: AI_INDEX.url },
        { kind: "txt", outcome: "unavailable", body: "", contentLocation: AI_INDEX.url },
      ],
      xml: [
        { kind: "xml", outcome: "ok", body: buildSitemapXml([]), contentLocation: SITEMAP_URL },
        { kind: "xml", outcome: "unavailable", body: "", contentLocation: SITEMAP_URL },
      ],
    };

    for (const cell of Object.values(cellsByKind).flat()) {
      const response = machineDocumentResponse(cell);
      const cellName = `${cell.kind}/${cell.outcome}`;
      assert.strictEqual(response.headers.get("Content-Language"), "en", cellName);
      assert.isNull(response.headers.get("Vary"), cellName);
    }
  });

  it("an HTML document alone negotiates the visitor's language", () => {
    const headers = negotiatedHtmlHeaders("pl");

    assert.strictEqual(headers["Content-Language"], "pl");
    assert.include(headers.Vary, "Accept-Language");
  });

  it("the English-only features never call the translator", () => {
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
