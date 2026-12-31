// services, features, and other libraries
import { Record, Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { RpcLogger } from "@/services/rpc-logger";

// types
import type { PageReadKey } from "@/features/data/domain/page-reads";

// constants
import { PAGE_READ_SCHEMAS } from "@/features/data/domain/page-reads";

// Every declared Page read has exactly one RPC member named after it, carrying its value schema wrapped for optional availability
const RpcDataMembers = {
  randomPageHighlights: Rpc.make("randomPageHighlights", {
    success: Schema.Option(PAGE_READ_SCHEMAS.randomPageHighlights),
  }),

  experienceList: Rpc.make("experienceList", {
    success: Schema.Option(PAGE_READ_SCHEMAS.experienceList),
  }),

  educationList: Rpc.make("educationList", {
    success: Schema.Option(PAGE_READ_SCHEMAS.educationList),
  }),
} as const satisfies {
  readonly [K in PageReadKey]: Rpc.Rpc<K, Schema.Void, Schema.Option<(typeof PAGE_READ_SCHEMAS)[K]>>;
};

export class RpcData extends RpcGroup.make(...Record.values(RpcDataMembers)).middleware(RpcLogger) {}
