// services, features, and other libraries
import { Record } from "effect";
import { msg } from "gt-i18n";
import { absoluteUrl } from "./urls";

// types
import type { PageIdentity, StaticPagePath, Localizer } from "./models";
type StaticPageType = "overview" | "education" | "contact";

export interface StaticPageProjection extends PageIdentity {
  readonly path: StaticPagePath;
  readonly twinPath: string;
  readonly type: StaticPageType;
  readonly lead: string;
}

interface StaticPageSettings {
  readonly twinPath: string;
  readonly label: string;
  readonly type: StaticPageType;
  readonly indexSummary: string;
  readonly lead: string;
  readonly title: string;
  readonly description: string;
}

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "./constants";
import { HOME_TITLE, PERSON_DESCRIPTION, SITE_DESCRIPTION } from "./site";

export const STATIC_PAGES = {
  [HOME_PATH]: {
    twinPath: "/index.md",
    label: msg("Home page"),
    type: "overview",
    indexSummary: "portfolio overview with experience and project lists.",
    lead: PERSON_DESCRIPTION,
    title: HOME_TITLE,
    description: SITE_DESCRIPTION,
  },
  [EDUCATION_PATH]: {
    twinPath: "/education.md",
    label: msg("Education & Certificates"),
    type: "education",
    indexSummary: "schools, courses and certificates.",
    lead: msg("Education & certificates."),
    title: msg("Education & Certificates"),
    description: msg("Explore Remi Forge's Interactive Media degree, computer science studies, and web development certificates."),
  },
  [CONTACT_PATH]: {
    twinPath: "/contact.md",
    label: msg("Contact"),
    type: "contact",
    indexSummary: "contact form, location and social profiles.",
    lead: msg("Get in touch via the Contact Form."),
    title: msg("Contact"),
    description: msg("Contact Remi Forge in Rzeszów, Poland about web development, collaboration, or project opportunities."),
  },
} as const satisfies Record<StaticPagePath, StaticPageSettings>;

export const STATIC_PAGE_PATHS: ReadonlyArray<StaticPagePath> = Record.keys(STATIC_PAGES);

export const staticPage = (pagePath: StaticPagePath, localizer: Localizer): StaticPageProjection => {
  const { twinPath, type, lead, title, description } = STATIC_PAGES[pagePath];
  const { language, translate } = localizer;

  return {
    path: pagePath,
    twinPath,
    type,
    title: translate(title),
    lead: translate(lead),
    description: translate(description),
    canonical: absoluteUrl(pagePath),
    language,
  };
};
