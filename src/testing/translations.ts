// Boots the GT runtime against the committed dictionaries and primes every language the site
// serves, so a test that calls a synchronous `head()` or `staticPageCopy` reads real copy instead
// of the unprimed identity fallback a request's root loader is responsible for priming in production

// services, features, and other libraries
import { initializeGT } from "gt-tanstack-start";
import gtConfig from "../../gt.config.json";
import { loadTranslations } from "@/lib/gt-translations";
import { primeLocalizedCopy } from "@/services/localized-copy";

// constants
import { SITE_LANGUAGES } from "@/domain/constants";

initializeGT({ ...gtConfig, loadTranslations, _reload: () => {} });

// Resolves and caches a translate for every served language; awaiting this once at the top of a test
// module makes every later synchronous read observe the same dictionary a request would
export const initializeTranslations = (): Promise<void> =>
  Promise.all(SITE_LANGUAGES.map((preferredLanguage) => primeLocalizedCopy(preferredLanguage))).then(() => undefined);
