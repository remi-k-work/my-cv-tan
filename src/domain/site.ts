// The site-identity vocabulary published onto every surface: the origin, the entity ids the
// JSON-LD graph merges on, the authored copy, the social profiles and images, and the error
// (not-found / unavailable) copy
//
// Every human-readable string is registered as an English `msg` source, so the dictionary decides
// its translation — including deciding that a brand or a proper noun is identical; URLs, ids, the
// email, the country code and the address components are protocol data and stay plain

// services, features, and other libraries
import { Array } from "effect";
import { msg } from "gt-i18n";

// types
import type { PreferredLanguage } from "./models";

export const SITE_URL = "https://www.remiforge.dev";
export const HOME_URL = `${SITE_URL}/`;
export const AUTHOR_URL = HOME_URL;
export const PUBLISHER_URL = HOME_URL;

// Fragment identifiers used for graph merging
export const WEBSITE_ID = `${HOME_URL}#website`;
export const PERSON_ID = `${HOME_URL}#person`;
export const PUBLISHER_ID = `${HOME_URL}#publisher`;
export const EXPERIENCE_LIST_ID = `${HOME_URL}#experience-list`;
export const PORTFOLIO_LIST_ID = `${HOME_URL}#portfolio-list`;

export const SITE_NAME = msg("Remi Forge");
export const HOME_TITLE = msg("Web Developer in Rzeszów, Poland");

export const PERSON_DESCRIPTION = msg(
  "Passionate, self-taught web developer with a strong drive for continuous learning and a proven track record of delivering results. Eager to contribute to impactful projects, collaborate with experienced teams, and build high-quality web applications."
);

export const SITE_DESCRIPTION = msg(
  "Remi Forge is a web developer in Rzeszów, Poland, building modern web applications with React, TypeScript, and full-stack tools."
);

export const BRANDED_TITLE = (title: string) => `${SITE_NAME} ● ${title}`;

export const JOB_TITLE = msg("Web Developer");
export const KNOWS_ABOUT = [
  msg("Web Development"),
  msg("TypeScript"),
  msg("React"),
  msg("Next.js"),
  msg("TanStack Start"),
  msg("Effect"),
  msg("PostgreSQL"),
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
export const HOME_COUNTRY_NAME = "Poland";
export const HOME_LOCATION = msg(`${HOME_LOCALITY}, ${HOME_COUNTRY_NAME}`);
export const CONTACT_EMAIL = "remi.k.work@proton.me";

export const GLOBAL_SOCIAL_IMAGE = { src: `${SITE_URL}/opengraph-image.jpg`, mime: "image/jpeg", width: 1200, height: 630 } as const;
export const AVATAR = { src: `${SITE_URL}/avatar.jpg`, width: 288, height: 288 } as const;

export const NOT_FOUND_COPY = {
  en: { title: "Not Found", description: "The requested page could not be found." },
  pl: { title: "Nie znaleziono", description: "Nie znaleziono żądanej strony." },
} as const satisfies Readonly<Record<PreferredLanguage, { title: string; description: string }>>;

export const UNAVAILABLE_COPY = {
  en: { title: "Page unavailable", description: "This page is temporarily unavailable." },
  pl: { title: "Strona niedostępna", description: "Ta strona jest tymczasowo niedostępna." },
} as const satisfies Readonly<Record<PreferredLanguage, { title: string; description: string }>>;
