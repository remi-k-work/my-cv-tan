import { assert, it } from "@effect/vitest";
import { Cause, Option, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { CaptchaError, SendError } from "@/domain/errors";
import { SOURCE_LOCALIZER } from "@/domain/source-localizer";
import { submitFeedback } from "../feedback";

const translate = SOURCE_LOCALIZER.translate;

it("returns None for initial and waiting states", () => {
  assert.deepStrictEqual(submitFeedback(AsyncResult.initial(), translate), Option.none());
  assert.deepStrictEqual(submitFeedback(AsyncResult.waiting(AsyncResult.initial()), translate), Option.none());
});

it("returns success feedback for a fulfilled submission", () => {
  assert.deepStrictEqual(
    submitFeedback(AsyncResult.success(undefined), translate),
    Option.some({
      status: "success",
      title: "Success!",
      description: "Your message has been sent.",
    })
  );
});

it("classifies SchemaError as missing fields", () => {
  const schemaError = Schema.decodeUnknownResult(Schema.String)(123);
  if (schemaError._tag === "Success") return assert.fail("expected SchemaError");

  assert.deepStrictEqual(
    submitFeedback(AsyncResult.fail(schemaError.failure), translate),
    Option.some({
      status: "error",
      title: "Missing fields!",
      description: "Please correct the contact form fields and try again.",
    })
  );
});

it("classifies server errors and defects as server errors", () => {
  const expected = Option.some({
    status: "error" as const,
    title: "Server error!",
    description: "The message was not sent successfully; please try again later.",
  });

  assert.deepStrictEqual(submitFeedback(AsyncResult.fail(new SendError({ cause: new Error("upstream") })), translate), expected);
  assert.deepStrictEqual(submitFeedback(AsyncResult.fail(new CaptchaError({ cause: new Error("bad captcha") })), translate), expected);
  assert.deepStrictEqual(submitFeedback(AsyncResult.failure(Cause.die("boom")), translate), expected);
});
