// services, features, and other libraries
import { Record } from "effect";
import { cn } from "@/lib/utils";
import { useGT } from "gt-tanstack-start";

// assets
import html from "@/assets/my-skills-html.svg";
import css from "@/assets/my-skills-css.svg";
import javascript from "@/assets/my-skills-javascript.svg";
import typescript from "@/assets/my-skills-typescript.svg";
import react from "@/assets/my-skills-react.svg";
import nextjs from "@/assets/my-skills-nextjs.svg";
import inkscape from "@/assets/my-skills-inkscape.svg";
import gimp from "@/assets/my-skills-gimp.svg";

// types
interface SkillSource {
  src: string;
  alt: string;
}

type SlidePhase = keyof typeof SLIDE_PHASE_CLASSES;
type SlideDelay = keyof typeof SLIDE_DELAY_CLASSES;
type FloatDelay = keyof typeof FLOAT_DELAY_CLASSES;

// constants
// The skill badges are painted in 2.5D (their SVG carries an extruded bottom wall and a raised medallion); this
// wrapper adds the x-axis perspective on top so the top edge recedes and shrinks while the bottom edge comes
// forward and widens. Baked perspective keeps the float and slide keyframes untouched.
const SKILL_TILT_CLASS = "[transform:perspective(200px)_rotateX(22deg)]";

// Kept as literal class strings so Tailwind can generate them
const SLIDE_PHASE_CLASSES = {
  stay: "max-lg:animate-slide-bt lg:animate-slide-lr [--_dest-opacity:1]",
  out: "max-lg:animate-slide-bt-fade-out lg:animate-slide-lr-fade-out [--_dest-opacity:1]",
  in: "max-lg:animate-slide-bt-fade-in lg:animate-slide-lr-fade-in [--_dest-opacity:0]",
} as const;

const SLIDE_DELAY_CLASSES = {
  "0.2s": "max-lg:[animation-delay:0.2s] lg:[animation-delay:0.2s]",
  "0.4s": "max-lg:[animation-delay:0.4s] lg:[animation-delay:0.4s]",
  "0.6s,8s": "max-lg:[animation-delay:0.6s,8s] lg:[animation-delay:0.6s,8s]",
  "0.8s,16s": "max-lg:[animation-delay:0.8s,16s] lg:[animation-delay:0.8s,16s]",
} as const;

// Staggered float delays so the icons bob out of phase, giving the rail a gentle ripple
const FLOAT_DELAY_CLASSES = {
  "0s": "[animation-delay:0s]",
  "0.9s": "[animation-delay:0.9s]",
  "1.8s": "[animation-delay:1.8s]",
  "2.7s": "[animation-delay:2.7s]",
  "3.6s": "[animation-delay:3.6s]",
} as const;

// The rail lives in the root layout and re-renders with every navigation, so its fully static
// class sets are merged once at module scope instead of re-running tailwind-merge on every render
const RAIL_CLASSES = cn(
  "z-9 grid w-full bg-surface-2 [grid-area:skills] [view-transition-name:skills-rail]",
  "max-lg:fixed max-lg:bottom-0 max-lg:h-28",

  "before:fixed before:content-['']",
  "lg:after:fixed lg:after:left-33 lg:after:-z-1 lg:after:h-full lg:after:w-px lg:after:content-['']",

  "max-lg:before:bottom-14 max-lg:before:left-0 max-lg:before:h-px max-lg:before:w-full",
  "lg:before:left-11 lg:before:h-full lg:before:w-px",

  "before:from-primary before:via-accent before:via-5% before:to-primary before:to-10%",
  "max-lg:before:animate-spark-h max-lg:before:bg-linear-to-r max-lg:before:bg-size-[200%]",
  "lg:before:animate-spark-v lg:before:bg-linear-to-b lg:before:bg-size-[100%_200%]",

  "lg:after:from-primary lg:after:via-accent lg:after:via-5% lg:after:to-primary lg:after:to-10%",
  "lg:after:animate-spark-v lg:after:bg-linear-to-b lg:after:bg-size-[100%_200%] lg:after:[animation-direction:reverse]!"
);
const RAIL_LIST_CLASSES = cn(
  "grid place-content-evenly place-items-center gap-2",
  "grid-flow-col grid-cols-none",
  "lg:sticky lg:top-28 lg:h-[calc(100dvh-7rem)] lg:grid-flow-row lg:grid-cols-2"
);

// The float wrappers' class sets are fully static per delay key, so merge them once per key
const FLOAT_CELL_CLASSES: Record.ReadonlyRecord<FloatDelay, string> = Record.map(FLOAT_DELAY_CLASSES, (delay) => cn("animate-float", delay));
const SWAP_CELL_CLASSES: Record.ReadonlyRecord<FloatDelay, string> = Record.map(FLOAT_DELAY_CLASSES, (delay) =>
  cn("grid animate-float *:col-span-full *:row-span-full", delay)
);

function SkillIcon({ src, alt, delay, phase = "stay" }: SkillSource & { delay?: SlideDelay; phase?: SlidePhase }) {
  return (
    <div className={SKILL_TILT_CLASS}>
      <img
        src={src}
        alt={alt}
        className={cn(
          "max-h-24 w-full max-w-24 opacity-0",
          "max-lg:translate-y-full lg:-translate-x-full",
          SLIDE_PHASE_CLASSES[phase],
          delay !== undefined && SLIDE_DELAY_CLASSES[delay]
        )}
      />
    </div>
  );
}

// Two skills trading places in a single cell: the first slides in then periodically fades out while the second fades in
function SwappingSkillPair({ first, second, delay, floatDelay }: { first: SkillSource; second: SkillSource; delay: SlideDelay; floatDelay: FloatDelay }) {
  return (
    <li className={SWAP_CELL_CLASSES[floatDelay]}>
      <SkillIcon {...first} delay={delay} phase="out" />
      <SkillIcon {...second} delay={delay} phase="in" />
    </li>
  );
}

// The rail's badge list is fully static — every icon, alt, delay, and class is fixed — so it is built
// once at module scope. The rail lives in the root layout and re-renders with every navigation; handing
// React the identical <ul> element lets it bail out of reconciling the whole subtree, so only the cheap
// <aside> wrapper re-renders to keep its localized label current instead of rebuilding ten badges each time.
const RAIL_ITEMS = (
  <ul className={RAIL_LIST_CLASSES}>
    <li className={FLOAT_CELL_CLASSES["0s"]}>
      <SkillIcon src={html} alt="HTML" />
    </li>
    <li className={FLOAT_CELL_CLASSES["0.9s"]}>
      <SkillIcon src={css} alt="CSS" delay="0.2s" />
    </li>
    <SwappingSkillPair first={{ src: javascript, alt: "JavaScript" }} second={{ src: typescript, alt: "TypeScript" }} delay="0.4s" floatDelay="1.8s" />
    <SwappingSkillPair first={{ src: react, alt: "React" }} second={{ src: nextjs, alt: "NextJS" }} delay="0.6s,8s" floatDelay="2.7s" />
    <SwappingSkillPair first={{ src: inkscape, alt: "Inkscape" }} second={{ src: gimp, alt: "GIMP" }} delay="0.8s,16s" floatDelay="3.6s" />
  </ul>
);

export function Skills() {
  const t = useGT();

  return (
    <aside className={RAIL_CLASSES} aria-label={t`Technical Skills`}>
      {RAIL_ITEMS}
    </aside>
  );
}
