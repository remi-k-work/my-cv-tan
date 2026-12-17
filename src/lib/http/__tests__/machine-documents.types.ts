import { AI_INDEX, ROBOTS_URL } from "@/domain/links";
import { HOME_URL } from "@/domain/site";

import type { MachineDocument } from "../machine-documents";

const TEXT_ENCODER = new TextEncoder();
const encoded = (text: string) => ({ body: TEXT_ENCODER.encode(text), etag: '"test-etag"' }) as const;

// Compile-time guards keep impossible response envelopes out of the Machine document union
export const servedTwin: MachineDocument = {
  kind: "twin",
  outcome: "ok",
  ...encoded("home"),
  canonical: HOME_URL,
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
  ...encoded("home"),
  contentLocation: AI_INDEX.url,
};

// @ts-expect-error every cacheable document must carry the strong ETag of its cached body
export const servedTwinWithoutEtag: MachineDocument = {
  kind: "twin",
  outcome: "ok",
  body: TEXT_ENCODER.encode("home"),
  canonical: HOME_URL,
  contentLocation: "https://www.remiforge.dev/index.md",
};
