import { AI_INDEX, ROBOTS_URL } from "@/domain/links";
import type { MachineDocument } from "../machine-documents";

const EMPTY_CACHE_ENTRY = { body: new Uint8Array(), contentLength: 0 } as const;

// A served Twin names both the page it describes and its own location
export const servedTwin: MachineDocument = {
  kind: "twin",
  outcome: "ok",
  ...EMPTY_CACHE_ENTRY,
  etag: '"cached"',
  canonical: "https://www.remiforge.dev/",
  contentLocation: "https://www.remiforge.dev/index.md",
};

// @ts-expect-error robots.txt has no data dependency, so it can never be unavailable
export const unavailableRobots: MachineDocument = { kind: "robots", outcome: "unavailable", body: "", contentLocation: ROBOTS_URL };

// @ts-expect-error only a Twin has a slug that can miss, so only a Twin can be not found
export const missingAiIndex: MachineDocument = { kind: "aiIndex", outcome: "notFound", body: "", contentLocation: AI_INDEX.url };

// @ts-expect-error a served Twin must name its canonical page, not only its own location
export const servedTwinWithoutCanonical: MachineDocument = {
  kind: "twin",
  outcome: "ok",
  ...EMPTY_CACHE_ENTRY,
  etag: '"cached"',
  contentLocation: AI_INDEX.url,
};

// @ts-expect-error every cacheable document must carry the strong ETag of its cached body
export const servedTwinWithoutEtag: MachineDocument = {
  kind: "twin",
  outcome: "ok",
  ...EMPTY_CACHE_ENTRY,
  canonical: "https://www.remiforge.dev/",
  contentLocation: "https://www.remiforge.dev/index.md",
};
