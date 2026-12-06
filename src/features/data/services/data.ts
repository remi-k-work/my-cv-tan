// services, features, and other libraries
import { Context, Effect, Layer, Option, Random, Schema } from "effect";
import { getLocale } from "gt-tanstack-start";
import { ExperienceList } from "@/features/experience/domain/models";
import { PageHighlightsList } from "@/features/data/domain/page-highlights";
import { EducationList } from "@/features/education/domain/models";
import { localizedExperienceAsset } from "@/features/data/domain/assets";
import { requireData } from "@/features/data/domain/required";
import { preferredLanguageFromLocale } from "@/domain/language";

// assets
import pageHighlightsEn from "@/assets/data/en/page-highlights.json";
import pageHighlightsPl from "@/assets/data/pl/page-highlights.json";
import experienceEn from "@/assets/data/en/experience.json";
import experiencePl from "@/assets/data/pl/experience.json";
import educationEn from "@/assets/data/en/education.json";
import educationPl from "@/assets/data/pl/education.json";

// types
import type { LocalizedAsset } from "@/features/data/domain/assets";

// constants
import { SOURCE_LANGUAGE } from "@/domain/language";

const decodePageHighlightsList = Schema.decodeOption(PageHighlightsList);
const decodeExperienceList = Schema.decodeUnknownOption(ExperienceList);
const decodeEducationList = Schema.decodeOption(EducationList);

export class Data extends Context.Service<Data>()("my-cv-v4-tan/features/data/services/Data", {
  make: Effect.sync(() => {
    const pageHighlightsAsset = { en: decodePageHighlightsList(pageHighlightsEn), pl: decodePageHighlightsList(pageHighlightsPl) };
    const experienceAsset = localizedExperienceAsset(decodeExperienceList(experienceEn), decodeExperienceList(experiencePl));
    const educationAsset = { en: decodeEducationList(educationEn), pl: decodeEducationList(educationPl) };

    const selectAsset = <A>(asset: LocalizedAsset<A>) => asset[preferredLanguageFromLocale(getLocale())];

    // The visible page rotates only its eyebrow and intro; the heading is the page's stable identity
    const randomPageHighlights = Effect.suspend(() =>
      Option.match(selectAsset(pageHighlightsAsset), {
        onNone: () => Effect.succeedNone,
        onSome: (highlights) => Effect.option(Random.choice(highlights)),
      })
    );

    const experienceList = Effect.sync(() => selectAsset(experienceAsset));
    const educationList = Effect.sync(() => selectAsset(educationAsset));

    const sourceExperienceList = requireData(Effect.succeed(experienceAsset[SOURCE_LANGUAGE]), "experience list");
    const sourceEducationList = requireData(Effect.succeed(educationAsset[SOURCE_LANGUAGE]), "education list");

    return { randomPageHighlights, experienceList, educationList, sourceExperienceList, sourceEducationList } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
