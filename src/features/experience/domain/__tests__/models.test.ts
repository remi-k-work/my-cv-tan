import { readdirSync } from "node:fs";
import { join } from "node:path";
import { assert, it } from "@effect/vitest";
import { Array, Option, Schema } from "effect";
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

it("rejects every root-level route name or namespace a slug could shadow", () => {
  for (const slug of ["education", "contact", "index", "exp", "api"]) {
    assert.deepStrictEqual(decodeExperience(experience(slug)), Option.none(), `${slug} is reserved`);
  }
});

it("rejects slugs the grammar excludes: dotted assets, suffixes, uppercase, spaces and non-ASCII", () => {
  for (const slug of ["report.md", ".", "..", "...", "C# .NET", "a/b", "api.captcha", "UPPERCASE", "résumé", "\uD800"]) {
    assert.deepStrictEqual(decodeExperience(experience(slug)), Option.none(), `${JSON.stringify(slug)} is rejected`);
  }
});

it("rejects every root file and asset namespace in public/, since a slug may not shadow published assets", () => {
  const publicNames = Array.map(readdirSync(join(process.cwd(), "public"), { withFileTypes: true }), (entry) => entry.name);

  assert.isAbove(Array.length(publicNames), 0, "public/ has root assets to reserve");

  for (const name of publicNames) {
    assert.deepStrictEqual(decodeExperience(experience(name)), Option.none(), `${name} must not be an experience slug`);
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
