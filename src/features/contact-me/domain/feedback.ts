// services, features, and other libraries
import { Option, Predicate } from "effect";
import { AsyncResult } from "effect/reactivity";
import { msg } from "gt-i18n";

// types
import type { Translate } from "@/domain/models";

export interface SubmitFeedback {
  readonly status: "success" | "error";
  readonly title: string;
  readonly description: string;
}

// Registered once at module scope so extraction sees every feedback message, while the helper
// stays a pure projection that renders them through the injected v12 M
const SUCCESS_TITLE = msg("Success!");
const SUCCESS_DESCRIPTION = msg("Your message has been sent.");
const MISSING_FIELDS_TITLE = msg("Missing fields!");
const MISSING_FIELDS_DESCRIPTION = msg("Please correct the contact form fields and try again.");
const SERVER_ERROR_TITLE = msg("Server error!");
const SERVER_ERROR_DESCRIPTION = msg("The message was not sent successfully; please try again later.");

const serverErrorFeedback = (translate: Translate): SubmitFeedback => ({
  status: "error",
  title: translate(SERVER_ERROR_TITLE),
  description: translate(SERVER_ERROR_DESCRIPTION),
});

// Classifies a contact-form submission AsyncResult into user-facing feedback, shared by the toast
// notification and inline status line so both UI consumers stay in sync
export const submitFeedback = <A, E>(result: AsyncResult.AsyncResult<A, E>, translate: Translate): Option.Option<SubmitFeedback> =>
  AsyncResult.matchWithWaiting(result, {
    onWaiting: () => Option.none(),
    onSuccess: () =>
      Option.some({
        status: "success",
        title: translate(SUCCESS_TITLE),
        description: translate(SUCCESS_DESCRIPTION),
      }),
    onError: (error) =>
      Option.some(
        Predicate.isTagged("SchemaError")(error)
          ? {
              status: "error",
              title: translate(MISSING_FIELDS_TITLE),
              description: translate(MISSING_FIELDS_DESCRIPTION),
            }
          : serverErrorFeedback(translate)
      ),
    onDefect: () => Option.some(serverErrorFeedback(translate)),
  });
