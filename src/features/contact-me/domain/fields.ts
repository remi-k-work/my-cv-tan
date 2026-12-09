// services, features, and other libraries
import { Schema } from "effect";
import { Field } from "@lucas-barake/effect-form-react";
import { msg } from "gt-tanstack-start";

// constants
import { EMAIL_MAX_LENGTH, MESSAGE_MAX_LENGTH, NAME_MAX_LENGTH, SUBJECT_MAX_LENGTH } from "./constants";

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export const NameField = Field.makeField(
  "name",
  Schema.Trim.check(
    Schema.isNonEmpty({ message: msg("Please enter your name") }),
    Schema.isMaxLength(NAME_MAX_LENGTH, { message: msg("Please keep the name to a maximum of 25 characters") })
  )
);

export const EmailField = Field.makeField(
  "email",
  Schema.Trim.check(
    Schema.isNonEmpty({ message: msg("Please enter your email address") }),
    Schema.isMaxLength(EMAIL_MAX_LENGTH, { message: msg("Please keep the email to a maximum of 50 characters") }),
    Schema.isPattern(EMAIL_REGEX, { message: msg("Please enter a valid email address") })
  )
);

export const SubjectField = Field.makeField(
  "subject",
  Schema.Trim.check(
    Schema.isNonEmpty({ message: msg("Please enter a subject") }),
    Schema.isMaxLength(SUBJECT_MAX_LENGTH, { message: msg("Please keep the subject to a maximum of 40 characters") })
  )
);

export const MessageField = Field.makeField(
  "message",
  Schema.Trim.check(
    Schema.isNonEmpty({ message: msg("Please write your message") }),
    Schema.isMaxLength(MESSAGE_MAX_LENGTH, { message: msg("Please keep the message to a maximum of 2048 characters") })
  )
);
