// The static page catalogue: the authored identity, copy and Markdown twin of every static route
// It is one declaration shared by HTML heads, Markdown twins, the sitemap and the AI indexes, so a
// route added here is a route every surface picks up
//
// The copy is authored once in English and registered with `msg`; `staticPageCopy` resolves the
// reader's language for HTML while the Markdown twins and sitemap explicitly request English source

// services, features, and other libraries
import { Record } from "effect";
import { msg } from "gt-i18n";
import { translateFor, translateSource } from "@/lib/gt-translations";
import { absoluteUrl } from "./urls";

// types
import type { PageIdentity, PagePath, Translate, Translation } from "./models";
import type { PreferredLanguage } from "./language";

// constants
import { CONTACT_PATH, EDUCATION_PATH, HOME_PATH } from "./constants";
import { DEFAULT_LANGUAGE } from "./language";
import { HOME_TITLE, PERSON_DESCRIPTION, SITE_DESCRIPTION } from "./site";

type StaticPageType = "overview" | "education" | "contact";

// A static page resolved for one surface: localized HTML copy or the English machine-readable source
export interface StaticPageCopy extends PageIdentity {
  readonly path: PagePath;
  readonly mdHref: string;
  readonly type: StaticPageType;
  readonly heading: string;
  readonly intro: string;
}

// The authored copy for a static page, in the single English source the dictionary translates
interface StaticPageCopySource {
  readonly heading: string;
  readonly intro: string;
  readonly title: string;
  readonly description: string;
}

// One catalogue entry: the page identity plus its authored English copy
interface StaticPageSettings {
  readonly mdHref: string;
  readonly label: string;
  readonly type: StaticPageType;
  readonly indexSummary: string;
  readonly copy: StaticPageCopySource;
}

// Static page definitions shared between HTML heads and Markdown frontmatter
export const STATIC_PAGES = {
  [HOME_PATH]: {
    mdHref: "/index.md",
    label: msg("Home page"),
    type: "overview",
    indexSummary: "portfolio overview with experience and project lists.",
    copy: { heading: msg("My Resume"), intro: PERSON_DESCRIPTION, title: HOME_TITLE, description: SITE_DESCRIPTION },
  },
  [EDUCATION_PATH]: {
    mdHref: "/education.md",
    label: msg("Education & Certificates"),
    type: "education",
    indexSummary: "schools, courses and certificates.",
    copy: {
      heading: msg("My Education"),
      intro: msg("Education & certificates."),
      title: msg("Education & Certificates"),
      description: msg("Explore Remi Forge's Interactive Media degree, computer science studies, and web development certificates."),
    },
  },
  [CONTACT_PATH]: {
    mdHref: "/contact.md",
    label: msg("Contact"),
    type: "contact",
    indexSummary: "contact form, location and social profiles.",
    copy: {
      heading: msg("Contact Me"),
      intro: msg("Get in touch via the Contact Form."),
      title: msg("Contact"),
      description: msg("Contact Remi Forge in Rzeszów, Poland about web development, collaboration, or project opportunities."),
    },
  },
} as const satisfies Record<PagePath, StaticPageSettings>;

export const STATIC_PAGE_PATHS = Record.keys(STATIC_PAGES);

// The visible heading each static route renders above its content; the root loader primes the
// language, so this synchronous read matches the head and JSON-LD on the same render
export const pageHeading = (pagePath: PagePath, preferredLanguage: PreferredLanguage): string =>
  translateFor(preferredLanguage)(STATIC_PAGES[pagePath].copy.heading);

// Resolves copy and language together so no caller can pair Polish metadata with English prose
const resolveStaticPageCopy = (pagePath: PagePath, preferredLanguage: PreferredLanguage, localize: Translate): StaticPageCopy => {
  const { mdHref, type, copy } = STATIC_PAGES[pagePath];
  const { heading, intro, title, description } = copy;

  return {
    path: pagePath,
    mdHref,
    type,
    heading: localize(heading),
    title: localize(title),
    intro: localize(intro),
    description: localize(description),
    canonical: absoluteUrl(pagePath),
    preferredLanguage,
  };
};

export const staticPageCopy = (pagePath: PagePath, translation: Translation): StaticPageCopy =>
  resolveStaticPageCopy(pagePath, translation.preferredLanguage, translation.translate);

// The machine-readable projection: authored English, independent of whichever locale the request primed
export const staticPageSource = (pagePath: PagePath): StaticPageCopy => resolveStaticPageCopy(pagePath, DEFAULT_LANGUAGE, translateSource);
