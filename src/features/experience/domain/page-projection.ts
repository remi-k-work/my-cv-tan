// services, features, and other libraries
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
const MONTHS = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" } as const;
const DATE = String.raw`(?:(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) )?(\d{4})`;
const SINGLE_DATE = new RegExp(`^${DATE}$`);
const DATE_RANGE = new RegExp(`^${DATE} — ${DATE}$`);

const isoDate = (month: string | undefined, year: string | undefined) =>
  year === undefined ? undefined : month === undefined ? year : `${year}-${MONTHS[month as keyof typeof MONTHS]}`;

// Employment labels use a single start date or an explicit range; ambiguous lists and prose stay human-readable only
const employmentDates = ({ kind, year }: Pick<Experience, "kind" | "year">): Pick<ExperiencePageMetadata, "startDate" | "endDate"> => {
  if (kind !== "employment") return {};

  const label = inlineText(year);
  const range = DATE_RANGE.exec(label);
  if (range !== null) {
    const startDate = isoDate(range[1], range[2]);
    const endDate = isoDate(range[3], range[4]);
    return startDate === undefined || endDate === undefined || startDate > endDate ? {} : { startDate, endDate };
  }

  const single = SINGLE_DATE.exec(label);
  const startDate = single === null ? undefined : isoDate(single[1], single[2]);
  return startDate === undefined ? {} : { startDate };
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
