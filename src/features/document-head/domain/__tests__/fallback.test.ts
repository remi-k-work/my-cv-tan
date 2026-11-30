// Tests for the error heads served when a route's data is unavailable or missing.

import { assert, it } from "@effect/vitest";
import { notFoundHead, unavailableHead } from "../fallback";
import { NOINDEX_FOLLOW } from "@/domain/http";
import { translationFor } from "@/lib/gt-translations";
import { initializeTranslations } from "@/testing/translations";

// The error copy now reads the primed dictionary, so prime both languages before asserting Polish
await initializeTranslations();

it("unavailableHead publishes a canonical noindex head with no JSON-LD", () => {
  const fallback = unavailableHead("/contact", translationFor("en"));

  assert.deepStrictEqual(
    fallback.links?.map(({ rel, href }) => ({ rel, href })),
    [{ rel: "canonical", href: "https://www.remiforge.dev/contact" }]
  );
  assert.include(JSON.stringify(fallback.meta), NOINDEX_FOLLOW);
  assert.include(JSON.stringify(fallback.meta), '"title":"Remi Forge ● Page unavailable"');
  assert.include(JSON.stringify(fallback.meta), "This page is temporarily unavailable.");
  // A noindex failure document publishes no structured data: schema.org markup describes content
  // visible to readers, and an error has none.
  assert.deepStrictEqual(fallback.scripts, []);
});

it("the error heads publish copy and canonicals that follow one fact: only the unavailable head names a route", () => {
  // The unavailable and not-found fallbacks differ only in their localized copy, and the copy
  // selection is derived from the same fact that decides the canonical — so a head that publishes
  // an "unavailable" title must name the route it stands in for, and one that names none must
  // carry the not-found copy and no canonical at all.
  const unavailable = unavailableHead("/contact", translationFor("pl"));
  assert.include(JSON.stringify(unavailable.meta), '"title":"Remi Forge ● Strona niedostępna"');
  assert.deepStrictEqual(unavailable.links, [{ rel: "canonical", href: "https://www.remiforge.dev/contact" }]);

  const notFound = notFoundHead(translationFor("pl"));
  assert.include(JSON.stringify(notFound.meta), '"title":"Remi Forge ● Nie znaleziono"');
  assert.include(JSON.stringify(notFound.meta), "Nie znaleziono żądanej strony.");
  assert.strictEqual(notFound.links.length, 0);
  // Neither error head publishes JSON-LD.
  assert.deepStrictEqual(unavailable.scripts, []);
  assert.deepStrictEqual(notFound.scripts, []);
});
