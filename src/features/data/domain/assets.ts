// services, features, and other libraries
import { Option, pipe } from "effect";
import { hasUniqueSlugs, haveSameExperienceSlugs } from "@/features/experience/domain/helpers";

// types
import type { SiteLanguage } from "@/domain/language";
import type { Experience } from "@/features/experience/domain/models";

// A decoded JSON asset in both supported languages; keeping the variants in one value means a
// call site selects the bundle, never an (en, pl) pair, so the two languages can't be swapped
export type LocalizedAsset<A> = Record<SiteLanguage, Option.Option<A>>;

// Canonical routes are shared across locales, so a pair that decodes but names different paths
// cannot be served safely: neither locale is published, because one language would 404 on a route
// the other publishes; if one bundle never decoded, a valid partner remains available
export const localizedExperienceAsset = <A extends ReadonlyArray<Pick<Experience, "slug">>>(
  english: Option.Option<A>,
  polish: Option.Option<A>
): LocalizedAsset<A> => {
  const disagrees = pipe(
    Option.zipWith(english, polish, (en, pl) => !haveSameExperienceSlugs(en, pl)),
    Option.getOrElse(() => false)
  );

  if (disagrees) return { en: Option.none<A>(), pl: Option.none<A>() };

  // The pair check only runs when both bundles decoded; a lone bundle still has to prove its
  // own slugs are unique before it is published.
  return {
    en: Option.filter(english, hasUniqueSlugs),
    pl: Option.filter(polish, hasUniqueSlugs),
  };
};
