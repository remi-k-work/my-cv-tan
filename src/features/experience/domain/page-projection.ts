// services, features, and other libraries
import { Option, Record as EffectRecord, pipe } from "effect";
import { inlineText } from "@/domain/helpers";
import { excerpt, experienceHeadline, experienceKeywords, experienceLinks } from "./helpers";
import { experienceImageAlt, experienceScreenshot, experienceSocialImage } from "./images";

// types
import type { Localizer } from "@/domain/models";
import type { PageAddress } from "@/domain/page-addresses";
import type { Experience, ExperiencePageMetadata, ExperiencePageReference } from "./models";

// constants
const META_DESCRIPTION_LENGTH = 160;
const LIST_SUMMARY_LENGTH = 320;

// A sentence boundary is a terminator followed by whitespace, so ASP.NET, 2.0, C# and 1.5 stay intact
const FIRST_SENTENCE = /^[\s\S]*?[.!?](?=\s|$)/;
const MONTHS: Readonly<Record<string, string>> = {
  Jan: "01",
  Feb: "02",
  Mar: "03",
  Apr: "04",
  May: "05",
  Jun: "06",
  Jul: "07",
  Aug: "08",
  Sep: "09",
  Oct: "10",
  Nov: "11",
  Dec: "12",
  Styczeń: "01",
  Luty: "02",
  Marzec: "03",
  Kwiecień: "04",
  Maj: "05",
  Czerwiec: "06",
  Lipiec: "07",
  Sierpień: "08",
  Wrzesień: "09",
  Październik: "10",
  Listopad: "11",
  Grudzień: "12",
};
const EMPLOYMENT_DATE = /^(?:(?<startMonth>\p{L}+) )?(?<startYear>\d{4})(?: — (?:(?<endMonth>\p{L}+) )?(?<endYear>\d{4}))?$/u;

const isoDate = (month: string | undefined, year: string | undefined) => {
  if (year === undefined) return undefined;
  if (month === undefined) return year;
  return pipe(
    EffectRecord.get(MONTHS, month),
    Option.map((monthNumber) => `${year}-${monthNumber}`),
    Option.getOrUndefined
  );
};

// Both authored languages produce the same language-invariant dates; ambiguous lists and prose stay human-readable only
const employmentDates = ({ kind, year }: Pick<Experience, "kind" | "year">): Pick<ExperiencePageMetadata, "startDate" | "endDate"> => {
  if (kind !== "employment") return {};

  const match = EMPLOYMENT_DATE.exec(inlineText(year))?.groups;
  if (match === undefined) return {};

  const startDate = isoDate(match.startMonth, match.startYear);
  if (startDate === undefined) return {};
  if (match.endYear === undefined) return { startDate };

  const endDate = isoDate(match.endMonth, match.endYear);
  return endDate === undefined || startDate > endDate ? {} : { startDate, endDate };
};

const experiencePageTitle = (experience: Experience, localizer: Localizer) => inlineText(experienceHeadline(experience, localizer.translate));

export const experiencePageReference = (experience: Experience, localizer: Localizer, address: PageAddress): ExperiencePageReference => ({
  ...address,
  language: localizer.language,
  title: experiencePageTitle(experience, localizer),
});

// The SERP-sized policy shared by the Page head description and the JSON-LD node
const experienceDescription = (experience: Pick<Experience, "txt">) => excerpt(inlineText(experience.txt), META_DESCRIPTION_LENGTH);

// List surfaces keep the first complete sentence; an over-long or unpunctuated sentence receives
// the same word-bounded excerpt directly, without segmenting the prefix twice
const experienceSummary = ({ txt }: Pick<Experience, "txt">) => {
  const text = inlineText(txt);
  return excerpt(FIRST_SENTENCE.exec(text)?.[0] ?? text, LIST_SUMMARY_LENGTH);
};

// Social metadata, JSON-LD and the Twin consume these facts from one projection
const experiencePageMetadata = (experience: Experience, title: string, { translate }: Localizer): ExperiencePageMetadata => {
  const { imageName } = experience;

  return {
    screenshot: experienceScreenshot(imageName, "a"),
    socialImage: experienceSocialImage(imageName),
    imageAlt: experienceImageAlt(title, translate),
    ...employmentDates(experience),
    keywords: experienceKeywords(experience),
    links: experienceLinks(experience),
  };
};

export const experiencePageProjection = (experience: Experience, localizer: Localizer, reference: ExperiencePageReference) => ({
  ...reference,
  description: experienceDescription(experience),
  ...experiencePageMetadata(experience, reference.title, localizer),
});

export const experienceListing = (experience: Experience, reference: ExperiencePageReference) => ({
  ...reference,
  summary: `${experienceSummary(experience)} (${inlineText(experience.year)})`,
});

export type ExperienceListing = ReturnType<typeof experienceListing>;
