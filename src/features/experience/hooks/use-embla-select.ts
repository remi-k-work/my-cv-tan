// react
import { useEffect, useState } from "react";

// services, features, and other libraries
import { Array, Option } from "effect";

// types
import type { EmblaCarouselType } from "embla-carousel";

export interface EmblaSelectState {
  selectedIndex: number;
  snapCount: number;
  canScrollPrev: boolean;
  canScrollNext: boolean;
}

// Tracks the navigation state of an Embla carousel in a single subscription owned by the slider,
// so the controls and per-slide inert state share one source of truth that re-renders on snap
// changes (not on scroll frames).
export function useEmblaSelect(emblaApi: EmblaCarouselType | undefined): EmblaSelectState {
  const [state, setState] = useState<EmblaSelectState>({ selectedIndex: 0, snapCount: 0, canScrollPrev: false, canScrollNext: true });

  useEffect(
    () =>
      Option.match(Option.fromNullishOr(emblaApi), {
        onNone: () => {},
        onSome: (api) => {
          const onSelect = (nextApi: EmblaCarouselType) =>
            setState({
              selectedIndex: nextApi.selectedScrollSnap(),
              snapCount: Array.length(nextApi.scrollSnapList()),
              canScrollPrev: nextApi.canScrollPrev(),
              canScrollNext: nextApi.canScrollNext(),
            });

          onSelect(api);
          api.on("reInit", onSelect).on("select", onSelect);

          return () => {
            api.off("reInit", onSelect).off("select", onSelect);
          };
        },
      }),
    [emblaApi]
  );

  return state;
}
