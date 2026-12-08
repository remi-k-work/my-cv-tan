// services, features, and other libraries
import { msg } from "gt-i18n";

// types
export type ExperienceScreenshotVariant = (typeof EXPERIENCE_SCREENSHOT_VARIANTS)[number];

// constants
export const EXCERPT_SUFFIX = "…";
export const META_DESCRIPTION_LENGTH = 160;
export const SCREENSHOT_WIDTH = 1600;
export const SCREENSHOT_HEIGHT = 900;
export const EXPERIENCE_SCREENSHOT_VARIANTS = ["a", "b", "c"] as const;
export const SLIDE_EXCERPT_LENGTH = 240;

export const GRAPHEME_SEGMENTER = new Intl.Segmenter(undefined, { granularity: "grapheme" });

export const EMPLOYMENT_HEADLINE = msg("{role} at {company}");
export const PORTFOLIO_HEADLINE = msg("Portfolio project: {role}");
