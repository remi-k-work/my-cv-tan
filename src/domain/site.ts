// services, features, and other libraries
import { Array } from "effect";
import { msg } from "gt-i18n";

// constants
export const SOCIAL_IMAGE_SIZE = { width: 1200, height: 630 } as const;

export const SITE_URL = "https://www.remiforge.dev";
export const HOME_URL = `${SITE_URL}/`;

// Fragment identifiers used for graph merging
export const WEBSITE_ID = `${HOME_URL}#website`;
export const PERSON_ID = `${HOME_URL}#person`;
export const EXPERIENCE_LIST_ID = `${HOME_URL}#experience-list`;
export const PORTFOLIO_LIST_ID = `${HOME_URL}#portfolio-list`;

export const SITE_NAME = msg("Remi Forge");
export const HOME_TITLE = msg("Full-Stack TypeScript Developer in Rzeszów, Poland");

export const PERSON_DESCRIPTION = msg(
  "Full-stack TypeScript and React developer based in Rzeszów, Poland, with early-2000s web engineering roots in New York City. I build resilient web and mobile applications using Next.js, TanStack Start, Effect, PostgreSQL, Drizzle ORM, and AI/RAG integrations."
);
export const SITE_DESCRIPTION = msg(
  "Remi Forge is a full-stack TypeScript developer in Rzeszów, Poland, building modern React, Next.js, TanStack Start, Effect, PostgreSQL, and AI/RAG web apps."
);

export const BRANDED_TITLE = (title: string) => `${SITE_NAME} ● ${title}`;

export const JOB_TITLE = msg("Full-Stack TypeScript Developer");
export const KNOWS_ABOUT = [
  msg("Web Development"),
  msg("TypeScript"),
  msg("React"),
  msg("Next.js"),
  msg("TanStack Start"),
  msg("Effect"),
  msg("PostgreSQL"),
  msg("Drizzle ORM"),
  msg("RAG Search"),
  msg("AI"),
  msg("React Native"),
  msg("Tailwind CSS"),
  msg("Front-End Development"),
  msg("Full-Stack Development"),
] as const;

export const SOCIAL_PROFILES = [
  { name: msg("GitHub"), href: "https://github.com/remi-k-work" },
  { name: msg("LinkedIn"), href: "https://linkedin.com/in/remi-k-work" },
] as const;
export const SOCIAL_LINKS = Array.map(SOCIAL_PROFILES, ({ href }) => href);

export const HOME_LOCALITY = "Rzeszów";
export const HOME_COUNTRY = "PL";
const HOME_COUNTRY_NAME = "Poland";
export const HOME_LOCATION = msg(`${HOME_LOCALITY}, ${HOME_COUNTRY_NAME}`);
export const CONTACT_EMAIL = "remi.k.work@proton.me";

export const GLOBAL_SOCIAL_IMAGE = { src: `${SITE_URL}/opengraph-image.jpg`, mime: "image/jpeg", ...SOCIAL_IMAGE_SIZE } as const;
export const AVATAR_PATH = "/avatar.jpg";
export const AVATAR = { src: `${SITE_URL}${AVATAR_PATH}`, width: 288, height: 288 } as const;

export const NOT_FOUND_COPY = { title: msg("Not Found"), description: msg("The requested page could not be found.") } as const;
export const UNAVAILABLE_COPY = { title: msg("Page unavailable"), description: msg("This page is temporarily unavailable.") } as const;
