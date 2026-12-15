// services, features, and other libraries
import { pageAddress } from "./page-addresses";
import { encodeUrlSegment } from "./urls";

// The Experience family's address seam: every Surface shares this path codec and URL pairing
export const experiencePageAddress = (slug: string) => {
  const path = `/${encodeUrlSegment(slug)}`;
  return pageAddress(path, `${path}.md`);
};
