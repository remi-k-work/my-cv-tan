// services, features, and other libraries
import { Record, Schema } from "effect";
import { msg } from "gt-i18n";
import { pageAddress } from "./page-addresses";

// types
import type { Localizer, PageIdentity } from "./models";
import type { PageAddress } from "./page-addresses";

type StaticPageType = "overview" | "education" | "contact";
export type StaticPagePath = typeof StaticPagePath.Type;
export type StaticPageTypeOfPath<Path extends StaticPagePath> = (typeof STATIC_PAGES)[Path]["type"];

export interface StaticPageProjection extends PageIdentity, PageAddress<StaticPagePath> {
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
import { HOME_TITLE, PERSON_DESCRIPTION, SITE_DESCRIPTION } from "./site";

export const HOME_PATH = "/" as const;
export const EDUCATION_PATH = "/education" as const;
export const CONTACT_PATH = "/contact" as const;

export const StaticPagePath = Schema.Literals([HOME_PATH, EDUCATION_PATH, CONTACT_PATH]);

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
    lead: msg("Academic foundations, Pratt Manhattan Interactive Media certificate, and professional credentials."),
    title: msg("Education & Certificates"),
    description: msg("Explore Remi Forge's Pratt Manhattan Interactive Media certificate, computer science studies, and IT graphics credentials."),
  },
  [CONTACT_PATH]: {
    twinPath: "/contact.md",
    label: msg("Contact"),
    type: "contact",
    indexSummary: "contact form, location and social profiles.",
    lead: msg("Get in touch about full-stack engineering roles, consulting, or project collaborations."),
    title: msg("Contact"),
    description: msg("Contact Remi Forge in Rzeszów, Poland about full-stack TypeScript, React, Next.js, Effect, and AI-enabled web applications."),
  },
} as const satisfies Record<StaticPagePath, StaticPageSettings>;

export const STATIC_PAGE_PATHS: ReadonlyArray<StaticPagePath> = Record.keys(STATIC_PAGES);
const STATIC_PAGE_ADDRESSES: { readonly [Path in StaticPagePath]: PageAddress<Path> } = {
  [HOME_PATH]: pageAddress(HOME_PATH, STATIC_PAGES[HOME_PATH].twinPath),
  [EDUCATION_PATH]: pageAddress(EDUCATION_PATH, STATIC_PAGES[EDUCATION_PATH].twinPath),
  [CONTACT_PATH]: pageAddress(CONTACT_PATH, STATIC_PAGES[CONTACT_PATH].twinPath),
};

// Fixed canonical and Twin addresses are immutable shared facts, not per-render projections
export const staticPageAddress = <Path extends StaticPagePath>(pagePath: Path): PageAddress<Path> => STATIC_PAGE_ADDRESSES[pagePath];

// The four identity facts a Page head publishes, without the Twin-only copy it never renders
export const staticPageIdentity = (address: PageAddress<StaticPagePath>, localizer: Localizer): PageIdentity => {
  const { title, description } = STATIC_PAGES[address.path];
  const { language, translate } = localizer;

  return {
    canonical: address.canonical,
    title: translate(title),
    description: translate(description),
    language,
  };
};

export const staticPage = (pagePath: StaticPagePath, localizer: Localizer): StaticPageProjection => {
  const { type, lead } = STATIC_PAGES[pagePath];
  const address = staticPageAddress(pagePath);

  return {
    ...staticPageIdentity(address, localizer),
    ...address,
    type,
    lead: localizer.translate(lead),
  };
};
