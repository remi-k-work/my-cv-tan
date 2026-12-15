// services, features, and other libraries
import { String, pipe } from "effect";
import { pageAddress } from "./page-addresses";

// encodeURIComponent leaves parentheses raw, which can otherwise terminate a Markdown link destination
const experiencePath = (slug: string) =>
  pipe(encodeURIComponent(slug.toWellFormed()), String.replaceAll("(", "%28"), String.replaceAll(")", "%29"), (segment) => `/${segment}`);

// The Experience family's address seam: every Surface shares this path codec and URL pairing
export const experiencePageAddress = (slug: string) => pipe(experiencePath(slug), (path) => pageAddress(path, `${path}.md`));
