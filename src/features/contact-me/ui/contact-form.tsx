// services, features, and other libraries
import { cn } from "@/lib/utils";
import { useGT } from "gt-tanstack-start";
import { useContactForm } from "@/features/contact-me/hooks/use-contact-form";

// components
import { ContactFormFields } from "./contact-form-fields";
import { SubmitStatus } from "./submit-status";
import { FormSubmit } from "./form-submit";

// constants
// The form's blank initial state: named once so the shape is explicit and the same reference
// reaches the initializer on every render
const CONTACT_FORM_DEFAULT_VALUES = { name: "", email: "", subject: "", message: "", captchaInput: "" };

// The form frame's class set is fully static, so it is merged once at module scope
// instead of re-running tailwind-merge on every render of the contact page
const CONTACT_FORM_CLASSES = cn(
  "mx-auto w-full max-w-4xl rounded-xl border border-transparent bg-surface-1 p-3 transition duration-300",
  "focus-within:border-accent focus-within:shadow-[0_0_18px_color-mix(in_oklab,var(--accent)_25%,transparent)]"
);

export function ContactForm() {
  const t = useGT();
  const { form, handleSubmitted } = useContactForm();

  return (
    <form.Initialize defaultValues={CONTACT_FORM_DEFAULT_VALUES}>
      <form className={CONTACT_FORM_CLASSES} aria-label={t`Contact Form`} onSubmit={handleSubmitted}>
        <ContactFormFields form={form} />
        <SubmitStatus submit={form.submit} />
        <FormSubmit form={form} />
      </form>
    </form.Initialize>
  );
}
