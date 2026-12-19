// services, features, and other libraries
import { useGT } from "gt-tanstack-start";

// components
import { Captcha } from "@/features/captcha/ui/captcha";

// types
import type { ContactForm } from "@/features/contact-me/domain/forms";

interface ContactFormFieldsProps {
  form: ContactForm;
}

// constants
import { EMAIL_MAX_LENGTH, MESSAGE_MAX_LENGTH, NAME_MAX_LENGTH, SUBJECT_MAX_LENGTH } from "@/features/contact-me/domain/constants";
import { STRENGTH } from "@/features/captcha/domain/constants";

// Every schema-limited input admits one character past its limit (see the domain constants)
export function ContactFormFields({ form }: ContactFormFieldsProps) {
  const t = useGT();

  return (
    <>
      <form.name label={t`Name`} size={20} maxLength={NAME_MAX_LENGTH + 1} spellCheck={false} autoComplete="name" placeholder={t`Let me know who you are!`} />
      <form.email label={t`Email`} size={20} maxLength={EMAIL_MAX_LENGTH + 1} spellCheck={false} autoComplete="email" placeholder={t`Where should I reply?`} />
      <form.subject
        label={t`Subject`}
        size={20}
        maxLength={SUBJECT_MAX_LENGTH + 1}
        spellCheck
        autoComplete="off"
        placeholder={t`Project inquiry, role, or feedback?`}
      />
      <form.message
        label={t`Message`}
        cols={30}
        rows={8}
        maxLength={MESSAGE_MAX_LENGTH + 1}
        spellCheck
        autoComplete="off"
        placeholder={t`How can I help you today?`}
      />
      <br />
      <Captcha />
      <br />
      <form.captchaInput
        label={t`Captcha`}
        size={20}
        maxLength={STRENGTH + 1}
        spellCheck={false}
        autoComplete="off"
        placeholder={t`Enter the generated captcha`}
      />
    </>
  );
}
