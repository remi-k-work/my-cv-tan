// services, features, and other libraries
import { Schema } from "effect";

// Brands keep errors nominally typed: structurally identical payloads cannot be substituted for one another
export class RequiredDataError extends Schema.TaggedError<RequiredDataError, { readonly brand: unique symbol }>()("RequiredDataError", {
  dataset: Schema.String,
  message: Schema.String,
}) {}

export class LocalizerResolutionError extends Schema.TaggedError<LocalizerResolutionError, { readonly brand: unique symbol }>()("LocalizerResolutionError", {
  cause: Schema.Defect(),
}) {}

export class SendError extends Schema.TaggedError<SendError, { readonly brand: unique symbol }>()("SendError", {
  cause: Schema.Defect(),
  status: Schema.optionalKey(Schema.Int),
  responseBody: Schema.optionalKey(Schema.String),
}) {}

export class CaptchaError extends Schema.TaggedError<CaptchaError, { readonly brand: unique symbol }>()("CaptchaError", {
  cause: Schema.Defect(),
}) {}
