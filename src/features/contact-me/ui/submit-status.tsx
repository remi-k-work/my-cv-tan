// services, features, and other libraries
import { Option } from "effect";
import { useAtomValue } from "@effect/atom-react";
import { useMessages } from "gt-tanstack-start";
import { submitFeedback } from "@/features/contact-me/domain/feedback";

// components
import { InfoLine } from "@/ui/info-line";

// types
import type { ContactForm } from "@/features/contact-me/domain/forms";

interface SubmitStatusProps {
  submit: ContactForm["submit"];
}

export function SubmitStatus({ submit }: SubmitStatusProps) {
  const m = useMessages();
  const submitResult = useAtomValue(submit);

  return Option.match(submitFeedback(submitResult, m), {
    onNone: () => null,
    onSome: ({ title, description }) => <InfoLine message={`${title} → ${description}`} />,
  });
}
