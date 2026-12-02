// services, features, and other libraries
import { Context, Effect, Layer, Option, Random, Schema, pipe } from "effect";
import { getLocale } from "gt-tanstack-start";
import { haveSameExperienceSlugs } from "@/features/experience/domain/helpers";
import { ExperienceList } from "@/features/experience/domain/models";
import { PageHighlightsList } from "@/features/data/domain/page-highlights";
import { EducationList } from "@/features/education/domain/models";
import { requireDataFrom } from "@/features/data/domain/required";
import { preferredLanguageFromLocale } from "@/domain/language";

// assets
import pageHighlightsEn from "@/assets/data/en/page-highlights.json";
import pageHighlightsPl from "@/assets/data/pl/page-highlights.json";
import experienceEn from "@/assets/data/en/experience.json";
import experiencePl from "@/assets/data/pl/experience.json";
import educationEn from "@/assets/data/en/education.json";
import educationPl from "@/assets/data/pl/education.json";

// types
import type { SiteLanguage } from "@/domain/language";
import type { Experience } from "@/features/experience/domain/models";

// A decoded JSON asset in both supported languages; keeping the variants in one value means a
// call site selects the bundle, never an (en, pl) pair, so the two languages can't be swapped
type LocalizedAsset<A> = Record<SiteLanguage, Option.Option<A>>;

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

  return {
    en: Option.filter(english, (experiences) => haveSameExperienceSlugs(experiences, experiences)),
    pl: Option.filter(polish, (experiences) => haveSameExperienceSlugs(experiences, experiences)),
  };
};

const requestPreferredLanguage = (override: Option.Option<SiteLanguage>): SiteLanguage =>
  Option.getOrElse(override, () => preferredLanguageFromLocale(getLocale()));

const decodePageHighlightsList = Schema.decodeOption(PageHighlightsList);
const decodeExperienceList = Schema.decodeUnknownOption(ExperienceList);
const decodeEducationList = Schema.decodeOption(EducationList);

export class Data extends Context.Service<Data>()("my-cv-v4-tan/features/data/services/Data", {
  make: Effect.sync(() => {
    const pageHighlightsAsset = { en: decodePageHighlightsList(pageHighlightsEn), pl: decodePageHighlightsList(pageHighlightsPl) };
    const experienceAsset = localizedExperienceAsset(decodeExperienceList(experienceEn), decodeExperienceList(experiencePl));
    const educationAsset = { en: decodeEducationList(educationEn), pl: decodeEducationList(educationPl) };

    const localized = <A>(language: Option.Option<SiteLanguage>, asset: LocalizedAsset<A>) => asset[requestPreferredLanguage(language)];

    // The visible page rotates only its eyebrow and intro; the heading is the page's stable identity
    const randomPageHighlights = (language: Option.Option<SiteLanguage>) =>
      Effect.suspend(() =>
        Option.match(localized(language, pageHighlightsAsset), {
          onNone: () => Effect.succeedNone,
          onSome: (highlights) => Effect.option(Random.choice(highlights)),
        })
      );

    const experienceList = (language: Option.Option<SiteLanguage>) => Effect.sync(() => localized(language, experienceAsset));
    const educationList = (language: Option.Option<SiteLanguage>) => Effect.sync(() => localized(language, educationAsset));

    // Required dataset accessors for machine-readable surfaces (failing with RequiredDataError by dataset name)
    const requiredExperienceList = (language: SiteLanguage) => requireDataFrom(experienceList(Option.some(language)), "experience list");
    const requiredEducationList = (language: SiteLanguage) => requireDataFrom(educationList(Option.some(language)), "education list");

    return { randomPageHighlights, experienceList, educationList, requiredExperienceList, requiredEducationList } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
