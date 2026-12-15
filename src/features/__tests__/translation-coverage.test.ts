import { assert, describe, it } from "@effect/vitest";
import { gtFallback } from "gt-i18n";
import { initializeTranslations, testTranslate } from "@/testing/translations";
import en from "../../_gt/en.json";
import pl from "../../_gt/pl.json";

await initializeTranslations();

const english = en as Readonly<Record<string, string>>;
const polish = pl as Readonly<Record<string, string>>;
const sources = Object.entries(english);

const INTERPOLATION_SAMPLES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "{role} at {company}": { role: "Developer", company: "Acme" },
  "Portfolio project: {role}": { role: "Developer" },
  "Screenshot of {title}": { title: "Developer" },
};
const variablesFor = (source: string) => INTERPOLATION_SAMPLES[source] ?? {};

const IDENTITY_SOURCES: ReadonlyArray<string> = [
  "Remi Forge",
  "TypeScript",
  "React",
  "Next.js",
  "TanStack Start",
  "Effect",
  "PostgreSQL",
  "Drizzle ORM",
  "React Native",
  "Tailwind CSS",
  "GitHub",
  "LinkedIn",
  "Captcha",
  "Email",
];

describe("the Polish dictionary covers every registered source", () => {
  it("has exactly the keys the English source has", () => {
    assert.deepStrictEqual(Object.keys(polish).sort(), Object.keys(english).sort());
  });

  it("leaves only the declared identity strings untranslated", () => {
    const identical = sources.filter(([id, source]) => polish[id] === source).map(([, source]) => source);
    assert.deepStrictEqual([...identical].sort(), [...IDENTITY_SOURCES].sort());
  });

  it("publishes no empty value", () => {
    for (const [id, value] of Object.entries(polish)) assert.isAbove(value.trim().length, 0, id);
  });
});

describe("the primed translator resolves every source", () => {
  it("Polish returns the committed Polish value, not the English source", () => {
    for (const [id, source] of sources) {
      const variables = variablesFor(source);
      assert.strictEqual(testTranslate("pl")(source, variables), gtFallback(polish[id], variables), `${JSON.stringify(source)} (${id})`);
    }
  });

  it("English returns the source itself", () => {
    for (const [, source] of sources) {
      const variables = variablesFor(source);
      assert.strictEqual(testTranslate("en")(source, variables), gtFallback(source, variables));
    }
  });
});
