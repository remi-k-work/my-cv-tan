// services, features, and other libraries
import { Option, Record, pipe } from "effect";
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
const MONTHS: Record.ReadonlyRecord<string, string> = {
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

const isoDate = (month: Option.Option<string>, year: Option.Option<string>): Option.Option<string> =>
  pipe(
    year,
    Option.flatMap((startYear) =>
      Option.match(month, {
        onNone: () => Option.some(startYear),
        onSome: (startMonth) =>
          pipe(
            Record.get(MONTHS, startMonth),
            Option.map((monthNumber) => `${startYear}-${monthNumber}`)
          ),
      })
    )
  );

// Both authored languages produce the same language-invariant dates; ambiguous lists and prose stay human-readable only
const employmentDates = ({ kind, year }: Pick<Experience, "kind" | "year">): Pick<ExperiencePageMetadata, "startDate" | "endDate"> => {
  if (kind !== "employment") return {};

  return pipe(
    Option.gen(function* () {
      const groups = yield* pipe(
        EMPLOYMENT_DATE.exec(inlineText(year)),
        Option.fromNullishOr,
        Option.flatMap((match) => Option.fromNullishOr(match.groups))
      );
      const { startMonth, startYear, endMonth, endYear } = groups;

      const startDate = yield* isoDate(Option.fromNullishOr(startMonth), Option.fromNullishOr(startYear));

      // A missing end year means "start date only": endDate stays None instead of failing the gen.
      const endDate: string | undefined = yield* pipe(
        Option.fromNullishOr(endYear),
        Option.match({
          onNone: () => Option.some(undefined),
          onSome: (endYear) => isoDate(Option.fromNullishOr(endMonth), Option.some(endYear)),
        })
      );

      return { startDate, endDate };
    }),
    // Reject ranges that run backwards; a missing end date means "start date only"
    Option.filter(({ startDate, endDate }) => pipe(Option.fromNullishOr(endDate), Option.match({ onNone: () => true, onSome: (ed) => startDate <= ed }))),
    Option.match({
      onNone: () => ({}),
      onSome: ({ startDate, endDate }) =>
        pipe(
          Option.fromNullishOr(endDate),
          Option.match({
            onNone: () => ({ startDate }),
            onSome: (ed) => ({ startDate, endDate: ed }),
          })
        ),
    })
  );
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
  const firstSentence = pipe(
    FIRST_SENTENCE.exec(text),
    Option.fromNullishOr,
    Option.map(([sentence]) => sentence)
  );
  return excerpt(
    Option.getOrElse(firstSentence, () => text),
    LIST_SUMMARY_LENGTH
  );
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
