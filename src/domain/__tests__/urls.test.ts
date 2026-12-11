import { assert, it } from "@effect/vitest";
import { Option } from "effect";
import { httpUrlOption, validatedHref } from "../urls";

it("URL projections publish only present, parseable http(s) destinations", () => {
  assert.deepStrictEqual(httpUrlOption("https://github.com/example/repo"), Option.some("https://github.com/example/repo"));
  assert.deepStrictEqual(httpUrlOption("http://example.com"), Option.some("http://example.com/"));
  assert.deepStrictEqual(httpUrlOption("javascript:alert(1)"), Option.none());
  assert.deepStrictEqual(httpUrlOption("ftp://example.com/file"), Option.none());
  assert.deepStrictEqual(httpUrlOption("/relative"), Option.none());
  assert.deepStrictEqual(httpUrlOption("not a url"), Option.none());
  assert.deepStrictEqual(validatedHref(undefined), Option.none());
  assert.deepStrictEqual(validatedHref(""), Option.none());
  assert.deepStrictEqual(validatedHref("javascript:alert(1)"), Option.none());
});
