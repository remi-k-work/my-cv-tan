// services, features, and other libraries
import { Option, Predicate } from "effect";
import { AsyncResult } from "effect/reactivity";

// types
export interface SubmitFeedback {
  readonly status: "success" | "error";
  readonly title: string;
  readonly description: string;
}

const serverErrorFeedback = (gt: (message: string) => string): SubmitFeedback => ({
  status: "error",
  title: gt("Server error!"),
  description: gt("The message was not sent successfully; please try again later."),
});

// Classifies a contact-form submission AsyncResult into user-facing feedback, shared by the toast
// notification and inline status line so both UI consumers stay in sync
export const submitFeedback = <A, E>(result: AsyncResult.AsyncResult<A, E>, gt: (message: string) => string): Option.Option<SubmitFeedback> =>
  AsyncResult.matchWithWaiting(result, {
    onWaiting: () => Option.none(),
    onSuccess: () =>
      Option.some({
        status: "success",
        title: gt("Success!"),
        description: gt("Your message has been sent."),
      }),
    onError: (error) =>
      Option.some(
        Predicate.isTagged("SchemaError")(error)
          ? {
              status: "error",
              title: gt("Missing fields!"),
              description: gt("Please correct the contact form fields and try again."),
            }
          : serverErrorFeedback(gt)
      ),
    onDefect: () => Option.some(serverErrorFeedback(gt)),
  });
