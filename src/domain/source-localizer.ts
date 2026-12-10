// services, features, and other libraries
import { gtFallback } from "gt-i18n";

// types
import type { Localizer, Translate } from "./models";

// constants
import { SOURCE_LANGUAGE } from "./language";

// The identity translator for Source projections; placeholders still interpolate through GT's own fallback
const sourceTranslate: Translate = (source, variables) => (variables ? gtFallback(source, variables) : source);

// One English localizer keeps every Machine document independent of request and translation-runtime state
export const SOURCE_LOCALIZER: Localizer = { language: SOURCE_LANGUAGE, translate: sourceTranslate };
