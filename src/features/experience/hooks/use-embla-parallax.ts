// react
import { useEffect, useRef } from "react";

// services, features, and other libraries
import { Array, Number, Option, pipe } from "effect";
import { PARALLAX_LAYER_ATTRIBUTE } from "@/features/experience/domain/constants";

// types
import type { EmblaCarouselType, EmblaEventType } from "embla-carousel";

// constants
const PARALLAX_FACTOR = 0.12;
// The layer is 118% of the clipped frame, leaving 9% of frame width on each side; 7.5% of the
// layer width stays inside that overhang so the frame never exposes an edge.
const PARALLAX_MAX_OFFSET_PERCENT = 7.5;
const PARALLAX_LAYER_SELECTOR = `[${PARALLAX_LAYER_ATTRIBUTE}]`;

// Turns the gap between a slide's snap and the rail's scroll progress into the layer's
// counter-translation as a percentage of the layer width, clamped to the painted overhang
export const parallaxOffsetPercent = (scrollSnap: number, scrollProgress: number): number =>
  Number.clamp((scrollProgress - scrollSnap) * PARALLAX_FACTOR * 100, {
    minimum: -PARALLAX_MAX_OFFSET_PERCENT,
    maximum: PARALLAX_MAX_OFFSET_PERCENT,
  });

// Embla's reference parallax tween: subscribe once, write each visible slide's layer transform
// directly on scroll frames (no React state), and re-measure layers when Embla re-initialises
export function useEmblaParallax(emblaApi: EmblaCarouselType | undefined): void {
  const tweenNodes = useRef<ReadonlyArray<HTMLElement | null>>([]);

  useEffect(() => {
    if (!emblaApi) return;

    const setTweenNodes = (api: EmblaCarouselType) => {
      tweenNodes.current = Array.map(api.slideNodes(), (slideNode) => slideNode.querySelector<HTMLElement>(PARALLAX_LAYER_SELECTOR));
    };

    const tweenParallax = (api: EmblaCarouselType, eventName?: EmblaEventType) => {
      const engine = api.internalEngine();
      const scrollProgress = api.scrollProgress();
      const slidesInView = api.slidesInView();
      const isScrollEvent = eventName === "scroll";

      Array.forEach(api.scrollSnapList(), (scrollSnap, snapIndex) => {
        Array.forEach(engine.slideRegistry[snapIndex], (slideIndex) => {
          if (isScrollEvent && !Array.contains(slidesInView, slideIndex)) return;

          pipe(
            Array.get(tweenNodes.current, slideIndex),
            Option.flatMap(Option.fromNullishOr),
            Option.match({
              onNone: () => {},
              onSome: (layer) => {
                layer.style.transform = `translateX(${parallaxOffsetPercent(scrollSnap, scrollProgress)}%)`;
              },
            })
          );
        });
      });
    };

    const handleReInit = (api: EmblaCarouselType, eventName?: EmblaEventType) => {
      setTweenNodes(api);
      tweenParallax(api, eventName);
    };

    setTweenNodes(emblaApi);
    tweenParallax(emblaApi);

    emblaApi.on("reInit", handleReInit).on("scroll", tweenParallax).on("select", tweenParallax);

    return () => {
      emblaApi.off("reInit", handleReInit).off("scroll", tweenParallax).off("select", tweenParallax);
    };
  }, [emblaApi]);
}
