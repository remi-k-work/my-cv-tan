// services, features, and other libraries
import { Array } from "effect";
import { msg } from "gt-i18n";
import { absoluteUrl } from "@/domain/urls";

// types
import type { ImageFacts, Translate } from "@/domain/models";
export type ExperienceScreenshotVariant = (typeof EXPERIENCE_SCREENSHOT_VARIANTS)[number];

// constants
import { SOCIAL_IMAGE_SIZE } from "@/domain/site";

export const SCREENSHOT_WIDTH = 1600;
export const SCREENSHOT_HEIGHT = 900;
export const EXPERIENCE_SCREENSHOT_VARIANTS = ["a", "b", "c"] as const;

// Every experience image name stays one trimmed URL segment across page and social-card assets
const imagePath = (imageName: string, suffix: string) => `/images/${encodeURIComponent(imageName.trim())}-${suffix}`;

export const experienceImagePath = (imageName: string, suffix: ExperienceScreenshotVariant) => imagePath(imageName, `${suffix}.webp`);

const experienceScreenshotUrl = (imageName: string, suffix: ExperienceScreenshotVariant) => absoluteUrl(experienceImagePath(imageName, suffix));

export const experienceScreenshot = (imageName: string, suffix: ExperienceScreenshotVariant): ImageFacts => ({
  src: experienceScreenshotUrl(imageName, suffix),
  mime: "image/webp",
  width: SCREENSHOT_WIDTH,
  height: SCREENSHOT_HEIGHT,
});

// Discovery needs only URLs; full ImageFacts remain exclusive to rich page and Twin projections
export const experienceScreenshotUrls = (imageName: string): ReadonlyArray<string> =>
  Array.map(EXPERIENCE_SCREENSHOT_VARIANTS, (suffix) => experienceScreenshotUrl(imageName, suffix));

// Social crawlers receive a dedicated JPEG card; in-page images and JSON-LD retain the full WebP frame
export const experienceSocialImage = (imageName: string): ImageFacts => ({
  src: absoluteUrl(imagePath(imageName, "social.jpg")),
  mime: "image/jpeg",
  ...SOCIAL_IMAGE_SIZE,
});

// Social cards and Twin image facts share the same localized alternative text
const SCREENSHOT_ALT = msg("Screenshot of {title}");

export const experienceImageAlt = (title: string, translate: Translate) => translate(SCREENSHOT_ALT, { title });
