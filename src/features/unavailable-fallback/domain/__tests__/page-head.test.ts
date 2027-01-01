import { assert, it } from "@effect/vitest";
import { Array } from "effect";
import { NOINDEX_FOLLOW } from "@/domain/indexing";
import { staticPageAddress } from "@/domain/pages";
import { BRANDED_TITLE } from "@/domain/site";
import { metaContent, headTitle, isStructuredDataTag } from "@/testing/head";
import { initializeTranslations, testLocalizer, testTranslate } from "@/testing/translations";
import { UNAVAILABLE_COPY, unavailablePageHead } from "../page-head";

await initializeTranslations();

it("the unavailable Page head publishes localized copy, no-index metadata, the route canonical link, and no structured data", () => {
  const address = staticPageAddress("/education");
  const head = unavailablePageHead(testLocalizer("pl"), address);
  const translate = testTranslate("pl");
  const sourceTranslate = testTranslate("en");

  assert.strictEqual(headTitle(head), BRANDED_TITLE(translate(UNAVAILABLE_COPY.title)));
  assert.strictEqual(metaContent(head, "description"), translate(UNAVAILABLE_COPY.description));
  assert.strictEqual(metaContent(head, "robots"), NOINDEX_FOLLOW);
  assert.deepStrictEqual(head.links, [{ rel: "canonical", href: address.canonical }]);
  assert.isFalse(Array.some(head.meta, isStructuredDataTag));
  assert.notStrictEqual(translate(UNAVAILABLE_COPY.title), sourceTranslate(UNAVAILABLE_COPY.title), "the fixture language must exercise translation");
  assert.notStrictEqual(
    translate(UNAVAILABLE_COPY.description),
    sourceTranslate(UNAVAILABLE_COPY.description),
    "the fixture language must exercise translation"
  );
});
