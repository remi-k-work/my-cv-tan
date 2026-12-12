// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { Data } from "./data";
import { requireData } from "@/features/data/domain/required";
import { MachineDocumentCache } from "@/lib/http/machine-document-cache";

// constants
import { SOURCE_LANGUAGE } from "@/domain/language";

// The one Source-content lifecycle shared by every Machine document family
export class SourceData extends Context.Service<SourceData>()("my-cv-v4-tan/features/data/services/SourceData", {
  make: Effect.gen(function* () {
    const data = yield* Data;
    const cache = yield* MachineDocumentCache;

    const experienceList = yield* cache.cache(requireData(data.experienceList(SOURCE_LANGUAGE), "experience list"));
    const educationList = yield* cache.cache(requireData(data.educationList(SOURCE_LANGUAGE), "education list"));

    return { experienceList, educationList } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
