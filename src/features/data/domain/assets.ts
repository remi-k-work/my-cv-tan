// services, features, and other libraries
import { Array, HashSet, Option } from "effect";

// types
import type { SiteLanguage } from "@/domain/language";
import type { Experience } from "@/features/experience/domain/models";

// A decoded JSON asset in both supported languages; keeping the variants in one value means a
// call site selects the bundle, never an (en, pl) pair, so the two languages can't be swapped
type LocalizedAsset<A> = Record<SiteLanguage, Option.Option<A>>;

// Localized records share canonical URLs, so every language must publish the same unique slugs
const slugSet = (experiences: ReadonlyArray<Pick<Experience, "slug">>) => HashSet.fromIterable(Array.map(experiences, ({ slug }) => slug));

const hasUniqueSlugs = (experiences: ReadonlyArray<Pick<Experience, "slug">>) => HashSet.size(slugSet(experiences)) === Array.length(experiences);

const haveSameExperienceSlugs = (left: ReadonlyArray<Pick<Experience, "slug">>, right: ReadonlyArray<Pick<Experience, "slug">>) => {
  const leftSlugs = slugSet(left);
  const rightSlugs = slugSet(right);

  return (
    HashSet.size(leftSlugs) === Array.length(left) &&
    HashSet.size(rightSlugs) === Array.length(right) &&
    Array.length(left) === Array.length(right) &&
    HashSet.isSubset(rightSlugs, leftSlugs)
  );
};

// Canonical routes are shared across locales, so a pair that decodes but names different paths
// cannot be served safely: neither locale is published, because one language would 404 on a route
// the other publishes; if one bundle never decoded, a valid partner remains available
export const localizedExperienceAsset = <A extends ReadonlyArray<Pick<Experience, "slug">>>(
  english: Option.Option<A>,
  polish: Option.Option<A>
): LocalizedAsset<A> => {
  const disagrees = Option.getOrElse(
    Option.zipWith(english, polish, (en, pl) => !haveSameExperienceSlugs(en, pl)),
    () => false
  );

  if (disagrees) return { en: Option.none<A>(), pl: Option.none<A>() };

  // The pair check only runs when both bundles decoded; a lone bundle still has to prove its
  // own slugs are unique before it is published
  return {
    en: Option.filter(english, hasUniqueSlugs),
    pl: Option.filter(polish, hasUniqueSlugs),
  };
};
