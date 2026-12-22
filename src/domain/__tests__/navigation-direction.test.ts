import { assert, it } from "@effect/vitest";
import { navigationTransitionTypes } from "../navigation-direction";

const types = (from: string | undefined, to: string) =>
  navigationTransitionTypes({
    fromLocation: from === undefined ? undefined : { pathname: from },
    toLocation: { pathname: to },
  });

it("slides forward when opening an Experience page from the overview", () => {
  assert.deepStrictEqual(types("/", "/sample-role"), ["nav-forward"]);
});

it("slides back when leaving an Experience page for the overview", () => {
  assert.deepStrictEqual(types("/sample-role", "/"), ["nav-back"]);
});

it("cross-fades lateral moves between Static pages", () => {
  const lateralPairs = [
    ["/", "/education"],
    ["/education", "/"],
    ["/", "/contact"],
    ["/contact", "/"],
    ["/education", "/contact"],
    ["/contact", "/education"],
  ];

  for (const [from, to] of lateralPairs) {
    assert.deepStrictEqual(types(from, to), [], `${from} -> ${to}`);
  }
});

it("cross-fades every other move between Experience and Static pages", () => {
  assert.deepStrictEqual(types("/sample-role", "/another-role"), []);
  assert.deepStrictEqual(types("/sample-role", "/education"), []);
  assert.deepStrictEqual(types("/education", "/sample-role"), []);
});

it("cross-fades legacy /exp addresses", () => {
  assert.deepStrictEqual(types("/exp", "/"), []);
  assert.deepStrictEqual(types("/exp/e/0", "/"), []);
});

it("cross-fades the first commit, with no previous address", () => {
  assert.deepStrictEqual(types(undefined, "/sample-role"), []);
});

it("cross-fades a navigation to the same address", () => {
  assert.deepStrictEqual(types("/sample-role", "/sample-role"), []);
});
