// The dictionary is the single source of every localized string the site serves: `gt generate`
// registers each `msg` source into en.json and the readers resolve it through GT's hash. Nothing in
// the codebase lists those sources a second time, so this test is what proves the Polish half keeps
// up — and, more importantly, that the lookup the heads actually perform finds every entry instead
// of silently falling back to English

// services, features, and other libraries
import { assert, describe, it } from "@effect/vitest";
import { gtFallback } from "gt-i18n";
import { translateFor } from "@/lib/gt-translations";
import { initializeTranslations } from "@/testing/translations";
import en from "../../_gt/en.json";
import pl from "../../_gt/pl.json";

// The translator every head and JSON-LD builder reads is the primed one, so prime it here too
await initializeTranslations();

const english = en as Readonly<Record<string, string>>;
const polish = pl as Readonly<Record<string, string>>;
const sources = Object.entries(english);

// A source that carries placeholders only resolves once it is given the data to fill in. These
// samples are representative, not exhaustive: the lookup is what is under test, and `gtFallback` is
// GT's own interpolator, so the expected value never re-implements the placeholder syntax
const INTERPOLATION_SAMPLES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "{role} at {company}": { role: "Developer", company: "Acme" },
  "Personal project: {role}": { role: "Developer" },
  "Screenshot of {title}": { title: "Developer" },
};
const variablesFor = (source: string) => INTERPOLATION_SAMPLES[source] ?? {};

// The Polish dictionary may reproduce a source only when the source is not prose: brands, product
// names, formats and loanwords Polish leaves as authored. Listing them here means a newly registered
// string fails this test until someone decides, deliberately, that it is identity
const IDENTITY_SOURCES: ReadonlyArray<string> = [
  "Remi Forge",
  "TypeScript",
  "React",
  "Next.js",
  "TanStack Start",
  "Effect",
  "PostgreSQL",
  "Tailwind CSS",
  "GitHub",
  "LinkedIn",
  "Captcha",
  "Email",
];

describe("the Polish dictionary covers every registered source", () => {
  it("has exactly the keys the English source has", () => {
    // A key on one side only is either a source nobody translated or a translation nobody registered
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
    // A stale hash is the failure this catches: the key stays in git, the code's source changes, the
    // lookup misses, and the Polish page quietly renders English (the B4 contact-intro bug)
    for (const [id, source] of sources) {
      const variables = variablesFor(source);
      assert.strictEqual(translateFor("pl")(source, variables), gtFallback(polish[id], variables), `${JSON.stringify(source)} (${id})`);
    }
  });

  it("English returns the source itself", () => {
    for (const [, source] of sources) {
      const variables = variablesFor(source);
      assert.strictEqual(translateFor("en")(source, variables), gtFallback(source, variables));
    }
  });
});
