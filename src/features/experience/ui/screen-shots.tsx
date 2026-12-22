// services, features, and other libraries
import { Option } from "effect";
import { cn } from "@/lib/utils";
import { useGT } from "gt-tanstack-start";
import { validatedHref } from "@/domain/urls";
import { experienceImagePath } from "@/features/experience/domain/images";

// types
import type { Experience } from "@/features/experience/domain/models";
import type { ExperienceScreenshotVariant } from "@/features/experience/domain/images";

interface ScreenShotsProps {
  experience: Experience;
  // Detail pages render the first frame above the fold as their likely LCP image, so it loads
  // eagerly there and React's SSR emits a preload hint for it in the head. Carousel slides
  // stay fully lazy instead: React skips preload hints for lazy images, so the homepage
  // downloads only the visible slide rather than every slide's first frame
  priorityFirstFrame?: boolean;
  // The panel carries a per-Experience view-transition name so the browser morphs it between the
  // overview slide and the detail page. The modal is the one consumer that must suppress it: the
  // slider underneath already mounts the same name for the same Experience
  sharedElement?: boolean;
}

// constants
import { EXPERIENCE_SCREENSHOT_VARIANTS, SCREENSHOT_HEIGHT, SCREENSHOT_WIDTH } from "@/features/experience/domain/images";

// Delays stay literal so Tailwind can generate the animation classes; the shared variants keep the UI and image sitemap aligned
const FADE_DELAY_CLASSES = {
  a: "[animation-delay:-9.6s]",
  b: "[animation-delay:6.4s]",
  c: "[animation-delay:22.4s]",
} as const satisfies Record<ExperienceScreenshotVariant, string>;

const FADE_CYCLE = EXPERIENCE_SCREENSHOT_VARIANTS.map((suffix) => ({ suffix, className: FADE_DELAY_CLASSES[suffix] }));

// The experience's cycling screenshots; links to the project's video or live site when it has one
export function ScreenShots({
  experience: { slug, role, company, imageName, liveLink, videoLink },
  priorityFirstFrame = false,
  sharedElement = true,
}: ScreenShotsProps) {
  const t = useGT();

  const shots = (
    // Framed and clipped so the shots read as a single image panel, and leaning towards the pointer when it
    // hovers a linked panel — the whole stack moves as one layer while the crossfade keeps running.
    // The shared name is on this panel only (never the header text): images scale cleanly as rasters.
    // Inline because the name is per-Experience, so it cannot be a static utility class
    <div
      className={cn("grid overflow-clip rounded-lg transition duration-300 ease-in-out", "group-hover:scale-105")}
      style={sharedElement ? { viewTransitionName: `shot-${slug}` } : undefined}
    >
      {FADE_CYCLE.map(({ suffix, className }, index) => (
        <img
          key={suffix}
          className={cn("col-span-full row-span-full aspect-video animate-fade-in-out opacity-0", className)}
          src={experienceImagePath(imageName, suffix)}
          width={SCREENSHOT_WIDTH}
          height={SCREENSHOT_HEIGHT}
          alt={`${role}, ${company}`}
          loading={index === 0 && priorityFirstFrame ? "eager" : "lazy"}
          decoding="async"
        />
      ))}
    </div>
  );

  // The schema accepts any non-empty string, so the panel link applies the same http(s) guard the
  // Twin, the Structured-data graph and the HTML chips apply: a destination the site refuses to
  // publish renders nowhere rather than as a broken or hostile href
  const video = validatedHref(videoLink);
  // The video wins over the live site, but only when it is itself publishable: a dropped video
  // still leaves the live destination, so a project with an unparseable video stays linked
  const href = Option.orElse(video, () => validatedHref(liveLink));
  // Ordered project-first so the thumbnail link reads differently from the matching LinkChip in the same slide
  const linkLabel = Option.match(video, {
    onNone: () => t`${{ role }}, ${{ company }} — Live Link`,
    onSome: () => t`${{ role }}, ${{ company }} — Watch Video`,
  });

  // The panel is the link when a destination survived validation, and the bare shots when none did
  return Option.match(href, {
    onNone: () => shots,
    onSome: (url) => (
      <a className="group" href={url} target="_blank" rel="noopener noreferrer" aria-label={linkLabel}>
        {shots}
      </a>
    ),
  });
}
