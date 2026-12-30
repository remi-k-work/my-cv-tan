import { assert, describe, it } from "@effect/vitest";
import { Array, Option, Order, Record, String, pipe } from "effect";
import type { Msg } from "gt-i18n";
import { createMessages, lookupSource } from "gt-i18n/internal";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { initializeTranslations, testTranslate } from "@/testing/translations";
import type { SiteLanguage } from "@/domain/language";
import type { Translate } from "@/domain/models";
import en from "../../_gt/en.json";
import pl from "../../_gt/pl.json";

await initializeTranslations();

type MessageTreePart = string | readonly [string];
type MessageTree = ReadonlyArray<MessageTreePart>;
type CatalogValue = string | MessageTree;
type Catalog = Readonly<{ [id: string]: CatalogValue }>;
type SampleValues = Readonly<{ [name: string]: string | number }>;

const english = en as unknown as Catalog;
const polish = pl as unknown as Catalog;
const sources = Record.toEntries(english);

// Samples cover every placeholder used by the migrated and complete-label message trees
const PLACEHOLDER_SAMPLES: SampleValues = {
  role: "Developer",
  company: "Acme",
  title: "Developer",
  number: 3,
  total: 5,
};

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

const sorted = (values: ReadonlyArray<string>): ReadonlyArray<string> => Array.sort(values, Order.String);

const isMessageTree = (value: CatalogValue): value is MessageTree => Array.isArray(value);
const isHole = (part: MessageTreePart): part is readonly [string] => Array.isArray(part);

const placeholdersOf = (value: CatalogValue): ReadonlyArray<string> =>
  isMessageTree(value) ? Array.flatMap(value, (part) => (isHole(part) ? [part[0]] : [])) : [];

const polishValueOf = (id: string): CatalogValue =>
  pipe(
    Record.get(polish, id),
    Option.getOrThrowWith(() => new Error(`Polish dictionary is missing ${id}`))
  );

const sampleValuesOf = (id: string, value: MessageTree): SampleValues =>
  Array.reduce(value, Record.empty<string, string | number>(), (values, part) => {
    if (!isHole(part)) return values;

    const [name] = part;
    return pipe(
      Record.get(PLACEHOLDER_SAMPLES, name),
      Option.getOrThrowWith(() => new Error(`No sample value for placeholder "${name}" (${id})`)),
      (sample) => Record.set(values, name, sample)
    );
  });

const messageOf = (id: string, tree: MessageTree, values: SampleValues): Msg => ({
  tree: tree as unknown as Msg["tree"],
  values,
  formats: {},
  $_hash: id,
});

// Rebuild the source message from its stored tree and hash so the translator looks up and
// formats the same template the call site uses
const sourceMessageOf = (id: string, value: CatalogValue): string | Msg => (isMessageTree(value) ? messageOf(id, value, sampleValuesOf(id, value)) : value);

const committedFormatters: Readonly<{ [Language in SiteLanguage]: Translate }> = {
  en: SOURCE_LOCALIZER.translate,
  pl: createMessages({
    getLocale: () => "pl",
    lookupTranslation: lookupSource,
  }),
};

// Format a committed dictionary value directly in its locale, without consulting the translation lookup
const renderCommitted = (language: SiteLanguage, id: string, value: CatalogValue): string =>
  isMessageTree(value) ? committedFormatters[language](messageOf(id, value, sampleValuesOf(id, value))) : value;

const textOf = (value: CatalogValue): string =>
  isMessageTree(value)
    ? pipe(
        value,
        Array.flatMap((part) => (isHole(part) ? part : [part])),
        Array.join("")
      )
    : value;

describe("the Polish dictionary covers every registered source", () => {
  it("has exactly the keys the English source has", () => {
    assert.deepStrictEqual(sorted(Record.keys(polish)), sorted(Record.keys(english)));
  });

  it("leaves only the declared identity strings untranslated", () => {
    const identical = pipe(
      sources,
      Array.filter(([id, source]) => renderCommitted("pl", id, polishValueOf(id)) === renderCommitted("en", id, source)),
      Array.map(([id, source]) => renderCommitted("en", id, source))
    );
    assert.deepStrictEqual(sorted(identical), sorted(IDENTITY_SOURCES));
  });

  it("publishes no empty value", () => {
    Array.forEach(Record.toEntries(polish), ([id, value]) => {
      if (isMessageTree(value)) assert.isAbove(Array.length(value), 0, id);
      assert.isTrue(String.isNonEmpty(String.trim(textOf(value))), id);
    });
  });
});

describe("the primed translator resolves every source", () => {
  it("covers every placeholder with a sample value", () => {
    const placeholders = pipe(
      sources,
      Array.flatMap(([, source]) => placeholdersOf(source)),
      Array.dedupe,
      sorted
    );
    assert.deepStrictEqual(placeholders, sorted(Record.keys(PLACEHOLDER_SAMPLES)));
  });

  it("Polish returns the committed Polish value, not the English source", () => {
    Array.forEach(sources, ([id, source]) => {
      const message = sourceMessageOf(id, source);
      assert.strictEqual(testTranslate("pl")(message), renderCommitted("pl", id, polishValueOf(id)), `${JSON.stringify(source)} (${id})`);
    });
  });

  it("English returns the formatted source", () => {
    Array.forEach(sources, ([id, source]) => {
      const message = sourceMessageOf(id, source);
      assert.strictEqual(testTranslate("en")(message), renderCommitted("en", id, source), `${JSON.stringify(source)} (${id})`);
    });
  });

  it("renders a translated message tree's part order, not the source order", () => {
    const sourceHash = "sample-reordered-message";
    const source = messageOf(sourceHash, [["role"], " at ", ["company"]], { role: "Developer", company: "Acme" });
    const translatedTree: MessageTree = [["company"], " @ ", ["role"]];
    const translate = createMessages({
      getLocale: () => "pl",
      lookupTranslation: (_tree, options) => (options.$_hash === sourceHash ? translatedTree : undefined),
    });

    assert.strictEqual(translate(source), "Acme @ Developer");
  });
});
