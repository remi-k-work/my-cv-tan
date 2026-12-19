// services, features, and other libraries
import { Array, Option, Record } from "effect";
import { msg } from "gt-i18n";

// assets
import AcademicCapIcon from "@heroicons/react/24/solid/AcademicCapIcon";
import DocumentTextIcon from "@heroicons/react/24/solid/DocumentTextIcon";
import HomeIcon from "@heroicons/react/24/solid/HomeIcon";
import PhoneIcon from "@heroicons/react/24/solid/PhoneIcon";
import VideoCameraIcon from "@heroicons/react/24/solid/VideoCameraIcon";
import { GitHubIcon } from "@/assets/icons/github";
import { LinkedInIcon } from "@/assets/icons/linked-in";

// types
import type { ReactNode } from "react";
import type { Translate } from "@/domain/models";

// constants
import { SOCIAL_PROFILES } from "@/domain/site";

// Static icons hoisted to module scope so re-rendering the nav reuses the same elements instead of recreating them
const ICON_HOME = <HomeIcon />;
const ICON_EDUCATION = <AcademicCapIcon />;
const ICON_CONTACT = <PhoneIcon />;
const ICON_PDF = <DocumentTextIcon />;
const ICON_VIDEO = <VideoCameraIcon />;
const ICON_LINKEDIN = <LinkedInIcon />;
const ICON_GITHUB = <GitHubIcon />;

// The social links are the same declaration the JSON-LD sameAs, the rel="me" head links and the
// Twins publish, so the nav reads them instead of restating the URLs by hand
const SOCIAL_ICONS: Record.ReadonlyRecord<(typeof SOCIAL_PROFILES)[number]["name"], ReactNode> = {
  LinkedIn: ICON_LINKEDIN,
  GitHub: ICON_GITHUB,
};

// Registered once at module scope so extraction sees every label, while the helper stays a pure
// projection that renders them through the injected v12 M
const NAV_LABELS = {
  home: msg("Home"),
  education: msg("Education"),
  contact: msg("Contact"),
  pdf: msg("PDF Version"),
  video: msg("Video Version"),
} as const;

export const NAV_ITEMS = (pdfHref: string, translate: Translate) => [
  {
    href: "/",
    title: translate(NAV_LABELS.home),
    icon: ICON_HOME,
  },
  {
    href: "/education",
    title: translate(NAV_LABELS.education),
    icon: ICON_EDUCATION,
  },
  {
    href: "/contact",
    title: translate(NAV_LABELS.contact),
    icon: ICON_CONTACT,
  },
  {
    href: pdfHref,
    title: translate(NAV_LABELS.pdf),
    icon: ICON_PDF,
    isExternal: true,
  },
  {
    href: "https://fyxk1xpcf8.ufs.sh/f/l5x42vpjizuQBzebVYT4mCZanFKgWlzyG7xJr0c1IRhfEH6T",
    title: translate(NAV_LABELS.video),
    icon: ICON_VIDEO,
    isExternal: true,
  },
  ...Array.map(SOCIAL_PROFILES, ({ name, href }) => ({
    href,
    title: translate(name),
    icon: Option.getOrThrow(Record.get(SOCIAL_ICONS, name)),
    isExternal: true,
  })),
];
