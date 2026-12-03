// services, features, and other libraries
import { Record } from "effect";
import { msg } from "gt-i18n";
import { absoluteUrl } from "./urls";

// types
import type { PageIdentity, PagePath, Localizer } from "./models";

type StaticPageType = "overview" | "education" | "contact";

// A static page resolved for one surface: localized HTML copy or the English machine-readable source
export interface StaticPageProjection extends PageIdentity {
  readonly path: PagePath;
  readonly twinPath: string;
  readonly type: StaticPageType;
  readonly heading: string;
  readonly lead: string;
}

// The authored copy for a static page, in the single English source the dictionary translates
interface StaticPageCopySource {
  readonly heading: string;
  readonly lead: string;
  readonly title: string;
  readonly description: string;
}

// One static page definition: the page identity plus its authored English copy
interface StaticPageSettings {
  readonly twinPath: string;
  readonly label: string;
  readonly type: StaticPageType;
  readonly indexSummary: string;
  readonly copy: StaticPageCopySource;
}

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "./constants";
import { HOME_TITLE, PERSON_DESCRIPTION, SITE_DESCRIPTION } from "./site";

// Static page definitions shared between HTML heads and Twin frontmatter
export const STATIC_PAGES = {
  [HOME_PATH]: {
    twinPath: "/index.md",
    label: msg("Home page"),
    type: "overview",
    indexSummary: "portfolio overview with experience and project lists.",
    copy: { heading: msg("My Resume"), lead: PERSON_DESCRIPTION, title: HOME_TITLE, description: SITE_DESCRIPTION },
  },
  [EDUCATION_PATH]: {
    twinPath: "/education.md",
    label: msg("Education & Certificates"),
    type: "education",
    indexSummary: "schools, courses and certificates.",
    copy: {
      heading: msg("My Education"),
      lead: msg("Education & certificates."),
      title: msg("Education & Certificates"),
      description: msg("Explore Remi Forge's Interactive Media degree, computer science studies, and web development certificates."),
    },
  },
  [CONTACT_PATH]: {
    twinPath: "/contact.md",
    label: msg("Contact"),
    type: "contact",
    indexSummary: "contact form, location and social profiles.",
    copy: {
      heading: msg("Contact Me"),
      lead: msg("Get in touch via the Contact Form."),
      title: msg("Contact"),
      description: msg("Contact Remi Forge in Rzeszów, Poland about web development, collaboration, or project opportunities."),
    },
  },
} as const satisfies Record<PagePath, StaticPageSettings>;

// Resolves copy and language together so no caller can pair Polish metadata with English prose;
// the English source is one Localizer (SOURCE_LOCALIZER), not a second function
export const staticPage = (pagePath: PagePath, localizer: Localizer): StaticPageProjection => {
  const { twinPath, type, copy } = STATIC_PAGES[pagePath];
  const { heading, lead, title, description } = copy;
  const { language, translate: localize } = localizer;

  return {
    path: pagePath,
    twinPath,
    type,
    heading: localize(heading),
    title: localize(title),
    lead: localize(lead),
    description: localize(description),
    canonical: absoluteUrl(pagePath),
    language,
  };
};
