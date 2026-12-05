// services, features, and other libraries
import { Option } from "effect";
import { cn } from "@/lib/utils";
import { useGT } from "gt-tanstack-start";
import { validatedHref } from "@/domain/urls";
import { experienceImagePath } from "@/features/experience/domain/helpers";

// types
import type { Experience } from "@/features/experience/domain/models";
import type { ExperienceScreenshotVariant } from "@/features/experience/domain/constants";

interface ScreenShotsProps {
  experience: Experience;
  // Detail pages render the first frame above the fold as their likely LCP image, so it loads
  // eagerly there and React's SSR emits a preload hint for it in the head. Carousel slides
  // stay fully lazy instead: React skips preload hints for lazy images, so the homepage
  // downloads only the visible slide rather than every slide's first frame
  priorityFirstFrame?: boolean;
}

// constants
import { EXPERIENCE_SCREENSHOT_VARIANTS, SCREENSHOT_HEIGHT, SCREENSHOT_WIDTH } from "@/features/experience/domain/constants";

// Delays stay literal so Tailwind can generate the animation classes; the shared variants keep the UI and image sitemap aligned
const FADE_DELAY_CLASSES = {
  a: "[animation-delay:-9.6s]",
  b: "[animation-delay:6.4s]",
  c: "[animation-delay:22.4s]",
} as const satisfies Record<ExperienceScreenshotVariant, string>;

const FADE_CYCLE = EXPERIENCE_SCREENSHOT_VARIANTS.map((suffix) => ({ suffix, className: FADE_DELAY_CLASSES[suffix] }));

// The experience's cycling screenshots; links to the project's video or live site when it has one
export function ScreenShots({ experience: { role, company, imageName, liveLink, videoLink }, priorityFirstFrame = false }: ScreenShotsProps) {
  const gt = useGT();

  const shots = (
    // Framed and clipped so the shots read as a single image panel, and leaning towards the pointer when it
    // hovers a linked panel — the whole stack moves as one layer while the crossfade keeps running
    <div className={cn("grid overflow-clip rounded-lg transition duration-300 ease-in-out", "group-hover:scale-105")}>
      {FADE_CYCLE.map(({ suffix, className }, index) => (
        <img
          key={suffix}
          className={cn("col-span-full row-span-full aspect-video animate-fade-in-out opacity-0", className)}
          src={experienceImagePath(imageName, suffix)}
          width={SCREENSHOT_WIDTH}
          height={SCREENSHOT_HEIGHT}
          // The empty alt on the later frames already keeps them out of the accessibility tree; no aria-hidden needed
          alt={index === 0 ? `${role}, ${company}` : ""}
          // Only the detail page's first frame is eager (see priorityFirstFrame); everything else defers
          // to the browser's lazy scheduling — later frames are invisible for seconds, and off-viewport
          // slides wait until the carousel brings them near the view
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
  const linkLabel = `${role}, ${company} — ${Option.match(video, {
    onNone: () => gt("Live Link"),
    onSome: () => gt("Watch Video"),
  })}`;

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
