// services, features, and other libraries
import { Option } from "effect";
import { useMessages } from "gt-tanstack-start";
import { useAtomSubscribe } from "@effect/atom-react";
import { submitFeedback } from "@/features/contact-me/domain/feedback";
import { toastManager } from "@/ui/toastify";

// types
import type { ContactForm } from "@/features/contact-me/domain/forms";

// Provide feedback to the user regarding this form actions
export function useSubmitToast(submit: ContactForm["submit"]) {
  const m = useMessages();

  useAtomSubscribe(
    submit,
    (submitResult) => {
      Option.match(submitFeedback(submitResult, m), {
        onNone: () => undefined,
        onSome: ({ status, title, description }) => {
          toastManager.add(status === "error" ? { type: "error", title, description } : { title, description });
        },
      });
    },
    { immediate: false }
  );
}
