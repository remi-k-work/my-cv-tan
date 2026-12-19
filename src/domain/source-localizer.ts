// services, features, and other libraries
import { createMessages, lookupSource } from "gt-i18n/internal";

// types
import type { Localizer, Translate } from "./models";

// constants
import { SOURCE_LANGUAGE } from "./language";

// The source lookup formats source message trees with their holes while never consulting translations
const sourceTranslate: Translate = createMessages({
  getLocale: () => SOURCE_LANGUAGE,
  lookupTranslation: lookupSource,
});

// One English localizer keeps every Machine document independent of request and translation-runtime state
export const SOURCE_LOCALIZER: Localizer = { language: SOURCE_LANGUAGE, translate: sourceTranslate };
