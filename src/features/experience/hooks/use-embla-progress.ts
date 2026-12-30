// react
import { useEffect } from "react";

// services, features, and other libraries
import { Number } from "effect";
import { useMotionValue, useSpring } from "motion/react";

// constants
import { SPRINGS } from "@/lib/motion-tokens";

// types
import type { EmblaCarouselType } from "embla-carousel";
import type { MotionValue } from "motion/react";

// Embla's scroll-progress pipe: subscribe once, push the rail's clamped scroll progress into a
// motion value on scroll frames (no React state), and let a shared spring smooth the fill
export function useEmblaProgress(emblaApi: EmblaCarouselType | undefined): MotionValue<number> {
  const progress = useMotionValue(0);
  const smoothProgress = useSpring(progress, SPRINGS.snappy);

  useEffect(() => {
    if (!emblaApi) return;

    const updateProgress = (api: EmblaCarouselType) => {
      progress.set(Number.clamp(api.scrollProgress(), { minimum: 0, maximum: 1 }));
    };

    updateProgress(emblaApi);
    emblaApi.on("reInit", updateProgress).on("scroll", updateProgress).on("select", updateProgress);

    return () => {
      emblaApi.off("reInit", updateProgress).off("scroll", updateProgress).off("select", updateProgress);
    };
  }, [emblaApi, progress]);

  return smoothProgress;
}
