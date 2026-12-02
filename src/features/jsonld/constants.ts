// constants
import { GLOBAL_SOCIAL_IMAGE, HOME_COUNTRY, HOME_LOCALITY } from "@/domain/site";

// The address is protocol data: locality and country code stay as authored
export const POSTAL_ADDRESS = { "@type": "PostalAddress", addressLocality: HOME_LOCALITY, addressCountry: HOME_COUNTRY } as const;

// Matches the og:image published on static pages so JSON-LD extractors see the same sized asset
export const STATIC_PRIMARY_IMAGE = {
  "@type": "ImageObject",
  url: GLOBAL_SOCIAL_IMAGE.src,
  width: GLOBAL_SOCIAL_IMAGE.width,
  height: GLOBAL_SOCIAL_IMAGE.height,
} as const;
