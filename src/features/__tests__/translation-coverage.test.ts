import { assert, describe, it } from "@effect/vitest";
import type { Msg } from "gt-i18n";
import { createMessages, lookupSource } from "gt-i18n/internal";
import { initializeTranslations, testTranslate } from "@/testing/translations";
import type { SiteLanguage } from "@/domain/language";
import type { Translate } from "@/domain/models";
import en from "../../_gt/en.json";
import pl from "../../_gt/pl.json";

await initializeTranslations();

type MessageTreePart = string | readonly [string];
type MessageTree = ReadonlyArray<MessageTreePart>;
type CatalogValue = string | MessageTree;
type Catalog = Readonly<Record<string, CatalogValue>>;

const english = en as unknown as Catalog;
const polish = pl as unknown as Catalog;
const sources = Object.entries(english);

// Samples cover every placeholder used by the migrated and complete-label message trees
const PLACEHOLDER_SAMPLES = {
  role: "Developer",
  company: "Acme",
  title: "Developer",
  number: 3,
} as const satisfies Readonly<Record<string, string | number>>;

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

const isMessageTree = (value: CatalogValue): value is MessageTree => typeof value !== "string" && Array.isArray(value);

const placeholdersOf = (value: CatalogValue): ReadonlyArray<string> => {
  if (!isMessageTree(value)) return [];
  return value.flatMap((part) => (typeof part === "string" ? [] : [part[0]]));
};

const polishValueOf = (id: string): CatalogValue => {
  const value = polish[id];
  if (value === undefined) throw new Error(`Polish dictionary is missing ${id}`);
  return value;
};

const sampleValuesOf = (id: string, value: MessageTree): Readonly<Record<string, string | number>> => {
  const values: Record<string, string | number> = {};
  for (const part of value) {
    if (typeof part === "string") continue;

    const [name] = part;
    if (!(name in PLACEHOLDER_SAMPLES)) throw new Error(`No sample value for placeholder "${name}" (${id})`);
    values[name] = PLACEHOLDER_SAMPLES[name as keyof typeof PLACEHOLDER_SAMPLES];
  }
  return values;
};

// Rebuild the source message from its stored message tree and hash so the translator looks up
// and formats the same template the call site uses
const sourceMessageOf = (id: string, value: CatalogValue): string | Msg => {
  if (!isMessageTree(value)) return value;
  return {
    tree: value as unknown as Msg["tree"],
    values: sampleValuesOf(id, value),
    formats: {},
    $_hash: id,
  };
};

const committedFormatter = (language: SiteLanguage): Translate =>
  createMessages({
    getLocale: () => language,
    lookupTranslation: lookupSource,
  });
const committedFormatters: Readonly<Record<SiteLanguage, Translate>> = {
  en: committedFormatter("en"),
  pl: committedFormatter("pl"),
};

// Format a committed dictionary value directly in its locale, without consulting the translation lookup
const renderCommitted = (language: SiteLanguage, id: string, value: CatalogValue): string => {
  if (!isMessageTree(value)) return value;
  const message: Msg = {
    tree: value as unknown as Msg["tree"],
    values: {},
    formats: {},
    $_hash: id,
  };
  return committedFormatters[language](message, PLACEHOLDER_SAMPLES);
};

describe("the Polish dictionary covers every registered source", () => {
  it("has exactly the keys the English source has", () => {
    assert.deepStrictEqual(Object.keys(polish).sort(), Object.keys(english).sort());
  });

  it("leaves only the declared identity strings untranslated", () => {
    const identical = sources
      .filter(([id, source]) => renderCommitted("pl", id, polishValueOf(id)) === renderCommitted("en", id, source))
      .map(([id, source]) => renderCommitted("en", id, source));
    assert.deepStrictEqual([...identical].sort(), [...IDENTITY_SOURCES].sort());
  });

  it("publishes no empty value", () => {
    for (const [id, value] of Object.entries(polish)) {
      if (!isMessageTree(value)) {
        assert.isAbove(value.trim().length, 0, id);
        continue;
      }
      assert.isAbove(value.length, 0, id);
      const text = value.map((part) => (typeof part === "string" ? part : part.join(""))).join("");
      assert.isAbove(text.trim().length, 0, id);
    }
  });
});

describe("the primed translator resolves every source", () => {
  it("covers every placeholder with a sample value", () => {
    const placeholders = [...new Set(sources.flatMap(([, source]) => placeholdersOf(source)))].sort();
    assert.deepStrictEqual(placeholders, Object.keys(PLACEHOLDER_SAMPLES).sort());
  });

  it("Polish returns the committed Polish value, not the English source", () => {
    for (const [id, source] of sources) {
      const message = sourceMessageOf(id, source);
      assert.strictEqual(testTranslate("pl")(message), renderCommitted("pl", id, polishValueOf(id)), `${JSON.stringify(source)} (${id})`);
    }
  });

  it("English returns the formatted source", () => {
    for (const [id, source] of sources) {
      const message = sourceMessageOf(id, source);
      assert.strictEqual(testTranslate("en")(message), renderCommitted("en", id, source), `${JSON.stringify(source)} (${id})`);
    }
  });
});
