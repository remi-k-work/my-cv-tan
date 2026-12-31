// services, features, and other libraries
import { Context, Effect, Layer, Option, Random, Schema } from "effect";
import { ExperienceList } from "@/features/experience/domain/models";
import { PageHighlightsList } from "@/features/data/domain/page-highlights";
import { EducationList } from "@/features/education/domain/models";
import { localizedExperienceAsset } from "@/features/data/domain/assets";

// assets
import pageHighlightsEn from "@/assets/data/en/page-highlights.json";
import pageHighlightsPl from "@/assets/data/pl/page-highlights.json";
import experienceEn from "@/assets/data/en/experience.json";
import experiencePl from "@/assets/data/pl/experience.json";
import educationEn from "@/assets/data/en/education.json";
import educationPl from "@/assets/data/pl/education.json";

// types
import type { SiteLanguage } from "@/domain/language";
import type { PAGE_READ_SCHEMAS, PageReads } from "@/features/data/domain/page-reads";

// The reader shape Data must implement for every declared Page read
type PageReaders = {
  readonly [K in keyof typeof PAGE_READ_SCHEMAS]: (language: SiteLanguage) => Effect.Effect<Option.Option<PageReads[K]>>;
};

const decodePageHighlightsList = Schema.decodeUnknownOption(PageHighlightsList);
const decodeExperienceList = Schema.decodeUnknownOption(ExperienceList);
const decodeEducationList = Schema.decodeUnknownOption(EducationList);

export class Data extends Context.Service<Data, PageReaders>()("my-cv-v4-tan/features/data/services/Data", {
  make: Effect.sync((): PageReaders => {
    const pageHighlightsAsset = { en: decodePageHighlightsList(pageHighlightsEn), pl: decodePageHighlightsList(pageHighlightsPl) };
    const experienceAsset = localizedExperienceAsset(decodeExperienceList(experienceEn), decodeExperienceList(experiencePl));
    const educationAsset = { en: decodeEducationList(educationEn), pl: decodeEducationList(educationPl) };

    // The visible page rotates only its eyebrow and intro; the heading is the page's stable identity
    const randomPageHighlights = (language: SiteLanguage) =>
      Option.match(pageHighlightsAsset[language], {
        onNone: () => Effect.succeedNone,
        onSome: (highlights) => Effect.asSome(Random.choice(highlights)),
      });

    const experienceList = (language: SiteLanguage) => Effect.succeed(experienceAsset[language]);
    const educationList = (language: SiteLanguage) => Effect.succeed(educationAsset[language]);

    return { randomPageHighlights, experienceList, educationList };
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
