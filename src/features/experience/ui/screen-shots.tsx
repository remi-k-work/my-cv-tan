// services, features, and other libraries
import { cn } from "@/lib/utils";
import { Array, Option } from "effect";
import { useGT } from "gt-tanstack-start";
import { validatedHref } from "@/domain/urls";
import { experienceImagePath } from "@/features/experience/domain/images";

// types
import type { Experience } from "@/features/experience/domain/models";
import type { ExperienceScreenshotVariant } from "@/features/experience/domain/images";

interface ScreenShotsProps {
  experience: Experience;
  priorityFirstFrame?: boolean;
  sharedElement?: boolean;
  parallax?: boolean;
}

// constants
import { PARALLAX_LAYER_ATTRIBUTE } from "@/features/experience/domain/constants";
import { EXPERIENCE_SCREENSHOT_VARIANTS, SCREENSHOT_HEIGHT, SCREENSHOT_WIDTH } from "@/features/experience/domain/images";

// Delays stay literal so Tailwind can generate the animation classes; the shared variants keep the UI and image sitemap aligned
const FADE_DELAY_CLASSES = { a: "[animation-delay:-9.6s]", b: "[animation-delay:6.4s]", c: "[animation-delay:22.4s]" } as const satisfies Record<
  ExperienceScreenshotVariant,
  string
>;
const FADE_CYCLE = Array.map(EXPERIENCE_SCREENSHOT_VARIANTS, (suffix) => ({ suffix, className: FADE_DELAY_CLASSES[suffix] }));

// The experience's cycling screenshots; links to the project's video or live site when it has one
export function ScreenShots({
  experience: { kind, role, company, imageName, liveLink, videoLink },
  priorityFirstFrame = false,
  sharedElement = true,
  parallax = false,
}: ScreenShotsProps) {
  const t = useGT();

  const frames = Array.map(FADE_CYCLE, ({ suffix, className }, index) => (
    <img
      key={suffix}
      className={cn("col-span-full row-span-full aspect-video animate-fade-in-out opacity-0", parallax && "size-full object-cover", className)}
      src={experienceImagePath(imageName, suffix)}
      width={SCREENSHOT_WIDTH}
      height={SCREENSHOT_HEIGHT}
      alt={`${role}, ${company}`}
      loading={index === 0 && priorityFirstFrame ? "eager" : "lazy"}
      decoding="async"
    />
  ));

  // The parallax layer is wider and taller than its clipped frame so the frame can pan across it;
  // the per-kind shared-element name stays on the clipped frame, never on the moving layer
  const shots = (
    <div
      className={cn("grid overflow-clip rounded-lg transition duration-300 ease-in-out", "group-hover:scale-105", parallax && "relative aspect-video")}
      style={sharedElement ? { viewTransitionName: `experience-shot-${kind}` } : undefined}
    >
      {parallax ? (
        <div className="absolute inset-y-[-25%] left-[-25%] grid w-[150%]" {...{ [PARALLAX_LAYER_ATTRIBUTE]: "" }}>
          {frames}
        </div>
      ) : (
        frames
      )}
    </div>
  );

  const video = validatedHref(videoLink);
  const href = Option.orElse(video, () => validatedHref(liveLink));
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
