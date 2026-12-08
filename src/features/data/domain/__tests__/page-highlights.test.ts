import { assert, it } from "@effect/vitest";
import { Option, Schema } from "effect";
import { pageHighlights } from "@/testing/fixtures";
import { PageHighlightsList } from "../page-highlights";

const decodePageHighlights = Schema.decodeUnknownOption(PageHighlightsList);

it("rejects an empty variant list so random selection cannot bypass required-data recovery", () => {
  assert.isTrue(Option.isNone(decodePageHighlights([])));
  assert.deepStrictEqual(decodePageHighlights([pageHighlights]), Option.some([pageHighlights]));
});
