// services, features, and other libraries
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { assert, it } from "@effect/vitest";
import { Option, Schema } from "effect";

// domain
import { Experience, ExperienceList } from "../models";

import experienceEn from "@/assets/data/en/experience.json";
import experiencePl from "@/assets/data/pl/experience.json";

const decodeExperience = Schema.decodeUnknownOption(Experience);
const decodeExperienceList = Schema.decodeUnknownOption(ExperienceList);

const experience = (slug: string) => ({
  kind: "portfolio",
  slug,
  year: "2026",
  role: "Developer",
  company: "Sample Co",
  txt: "Built software.",
  imageName: "01",
  skillsUsed: ["TypeScript"],
});

it("accepts lowercase kebab-case route slugs", () => {
  for (const slug of ["artcom-cms", "wordle-overdrive", "a", "index-tools", "api-captcha"]) {
    assert.isTrue(Option.isSome(decodeExperience(experience(slug))), `${slug} is a valid slug`);
  }
});

it("rejects every root-level route name a slug could shadow", () => {
  for (const slug of ["education", "contact", "index", "exp"]) {
    assert.deepStrictEqual(decodeExperience(experience(slug)), Option.none(), `${slug} is reserved`);
  }
});

it("rejects slugs the grammar excludes: dotted assets, suffixes, uppercase, spaces and non-ASCII", () => {
  for (const slug of [
    "opengraph-image.jpg",
    "avatar.jpg",
    "icon.svg",
    "layers.png",
    "layers-2x.png",
    "marker-icon.png",
    "marker-icon-2x.png",
    "marker-shadow.png",
    "my-cv.pdf",
    "my-cv-pl.pdf",
    "my-certificates.pdf",
    "llms.txt",
    "robots.txt",
    "sitemap.xml",
    "report.md",
    ".",
    "..",
    "...",
    "C# .NET",
    "a/b",
    "api.captcha",
    "résumé",
    "\uD800",
  ]) {
    assert.deepStrictEqual(decodeExperience(experience(slug)), Option.none(), `${JSON.stringify(slug)} is rejected`);
  }
});

it("rejects every root file in public/, since a slug may not shadow a published asset", () => {
  const rootFiles = readdirSync(join(process.cwd(), "public"), { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name);

  assert.isAbove(rootFiles.length, 0, "public/ has root files to reserve");

  for (const file of rootFiles) {
    assert.deepStrictEqual(decodeExperience(experience(file)), Option.none(), `${file} must not be an experience slug`);
  }
});

it("decodes every authored experience in both languages", () => {
  assert.isTrue(Option.isSome(decodeExperienceList(experienceEn)), "the English dataset decodes");
  assert.isTrue(Option.isSome(decodeExperienceList(experiencePl)), "the Polish dataset decodes");
});

it("requires a non-empty screenshot name that URL encoding can represent", () => {
  for (const imageName of ["", "   ", "\uD800", "\uDC00"]) {
    assert.deepStrictEqual(decodeExperience({ ...experience("project"), imageName }), Option.none());
  }

  assert.isTrue(Option.isSome(decodeExperience({ ...experience("project"), imageName: "👩‍💻" })));
});
