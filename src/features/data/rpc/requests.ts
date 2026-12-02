// services, features, and other libraries
import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { ExperienceList } from "@/features/experience/domain/models";
import { PageHighlights } from "@/features/data/domain/page-highlights";
import { RpcLogger } from "@/services/rpc-logger";
import { EducationList } from "@/features/education/domain/models";

export class RpcData extends RpcGroup.make(
  Rpc.make("randomPageHighlights", {
    success: Schema.Option(PageHighlights),
  }),

  Rpc.make("experienceList", {
    success: Schema.Option(ExperienceList),
  }),

  Rpc.make("educationList", {
    success: Schema.Option(EducationList),
  })
).middleware(RpcLogger) {}
