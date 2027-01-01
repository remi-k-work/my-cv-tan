// react
import { useCallback } from "react";

// services, features, and other libraries
import { Option } from "effect";
import { useMessages } from "gt-tanstack-start";
import { useAtomSubscribe } from "@effect/atom-react";
import { submitFeedback } from "@/features/contact-me/domain/feedback";
import { toastManager } from "@/ui/toastify";

// types
import type { AsyncResult } from "effect/reactivity";
import type { ContactForm } from "@/features/contact-me/domain/forms";

// Provide feedback to the user regarding this form actions
export function useSubmitToast(submit: ContactForm["submit"]) {
  const m = useMessages();

  // useAtomSubscribe re-subscribes whenever the callback's identity changes, so an inline arrow
  // would tear down and rebuild the subscription on every render of the form; the GT runtime
  // memoizes m, so this callback stays referentially stable and the subscription is established
  // once per locale. The payload is only matched by AsyncResult phase, so it is typed as the
  // phase-carrying union rather than restating the form's success and error types here
  const announce = useCallback(
    (submitResult: AsyncResult.AsyncResult<unknown, unknown>) => {
      Option.match(submitFeedback(submitResult, m), {
        onNone: () => undefined,
        onSome: ({ status, title, description }) => {
          toastManager.add(status === "error" ? { type: "error", title, description } : { title, description });
        },
      });
    },
    [m]
  );

  useAtomSubscribe(submit, announce, { immediate: false });
}
