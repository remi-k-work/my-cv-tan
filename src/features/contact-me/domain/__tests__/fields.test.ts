import { assert, it } from "@effect/vitest";
import { Result, Schema, String } from "effect";
import { EmailField, MessageField, NameField, SubjectField } from "../fields";
import { CaptchaInputField } from "@/features/captcha/domain/fields";
import { EMAIL_MAX_LENGTH, MESSAGE_MAX_LENGTH, NAME_MAX_LENGTH, SUBJECT_MAX_LENGTH } from "../constants";
import { STRENGTH } from "@/features/captcha/domain/constants";

const decode = <S extends Schema.Codec<unknown, string, never>>(schema: S, value: string) => Schema.decodeResult(schema)(value);

it("an email at the declared maximum decodes, and one past it fails", () => {
  const atLimit = `${String.repeat("a", EMAIL_MAX_LENGTH - String.length("@example.com"))}@example.com`;
  assert.strictEqual(String.length(atLimit), EMAIL_MAX_LENGTH);
  assert.isTrue(Result.isSuccess(decode(EmailField.schema, atLimit)));

  const overLimit = `${String.repeat("a", EMAIL_MAX_LENGTH + 1 - String.length("@example.com"))}@example.com`;
  assert.isTrue(Result.isFailure(decode(EmailField.schema, overLimit)));
});

it("every field's schema rejects an empty value, so the form cannot submit a blank field", () => {
  for (const field of [NameField, EmailField, SubjectField, MessageField, CaptchaInputField]) {
    assert.isTrue(Result.isFailure(decode(field.schema, "")), `${field.key} accepted an empty value`);
  }
});

it("each field's schema caps its value at the constant the HTML input's maxLength derives from", () => {
  const cases = [
    { field: NameField, limit: NAME_MAX_LENGTH },
    { field: SubjectField, limit: SUBJECT_MAX_LENGTH },
    { field: MessageField, limit: MESSAGE_MAX_LENGTH },
    { field: CaptchaInputField, limit: STRENGTH },
  ] as const;

  for (const { field, limit } of cases) {
    assert.isTrue(Result.isSuccess(decode(field.schema, String.repeat("a", limit))), `${field.key} rejected a value at its limit`);
    assert.isTrue(Result.isFailure(decode(field.schema, String.repeat("a", limit + 1))), `${field.key} accepted a value past its limit`);
  }
});
