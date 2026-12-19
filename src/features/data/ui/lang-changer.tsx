// services, features, and other libraries
import { useGT, useLocale, useSetLocale } from "gt-tanstack-start";

// components
import { Button } from "@base-ui/react";

// assets
import { PlFlagIcon } from "@/assets/icons/pl-flag";
import { UsFlagIcon } from "@/assets/icons/us-flag";

export function LangChanger() {
  const locale = useLocale();
  const setLocale = useSetLocale();
  const t = useGT();

  // Named once so the button's labels and the flag stay in sync without repeating the condition
  const isEnglish = locale === "en";

  // The accessible name and title refer to the language being switched *to*; each branch is its
  // own tagged template so extraction registers both labels
  const switchLabel = isEnglish ? t`Switch to Polish` : t`Switch to English`;

  return (
    <Button
      className="button animate-rise [animation-delay:0.64s]"
      title={switchLabel}
      aria-label={switchLabel}
      onClick={() => setLocale(isEnglish ? "pl" : "en")}
    >
      {isEnglish ? <UsFlagIcon className="size-11" /> : <PlFlagIcon className="size-11" />}
    </Button>
  );
}
