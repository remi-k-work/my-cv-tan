// services, features, and other libraries
import { pageAddress } from "./page-addresses";
import { experiencePath, experienceTwinPath } from "./urls";

// types
import type { PageAddress } from "./page-addresses";

// The Experience family's address seam: both paths come from the shared Experience path codec
export const experiencePageAddress = (slug: string): PageAddress<string> => pageAddress(experiencePath(slug), experienceTwinPath(slug));
