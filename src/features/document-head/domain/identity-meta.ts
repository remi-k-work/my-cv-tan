// services, features, and other libraries
import { BRANDED_TITLE } from "@/domain/site";

// types
import type { MetaTag } from "./models";

// constants
import { NOINDEX_FOLLOW } from "@/domain/constants";

// A leaf must explicitly replace this conservative directive before its page can be indexed
export const identityMeta = (title: string, description: string): Array<MetaTag> => [
  { title: BRANDED_TITLE(title) },
  { name: "description", content: description },
  { name: "robots", content: NOINDEX_FOLLOW },
];
