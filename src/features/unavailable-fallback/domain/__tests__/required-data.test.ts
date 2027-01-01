import { assert, it } from "@effect/vitest";
import { RequiredDataError } from "@/domain/errors";
import { isRequiredDataError } from "../required-data";

it("recognizes only required-data failures", () => {
  const failure = new RequiredDataError({ dataset: "education list", message: "Unavailable" });

  assert.isTrue(isRequiredDataError(failure));
  assert.isFalse(isRequiredDataError(new Error("unrelated")));
  assert.isFalse(isRequiredDataError({ dataset: "education list", message: "Unavailable" }));
  assert.isFalse(isRequiredDataError(null));
});
