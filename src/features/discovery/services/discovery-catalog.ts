// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { Data } from "@/features/data/services/data";
import { requireData } from "@/features/data/domain/required";
import { discoveryCatalog } from "@/features/discovery/domain/catalog";
import { cacheSuccessful } from "@/lib/cache";

// constants
import { SOURCE_LANGUAGE } from "@/domain/language";

// One crawl-policy-checked Source projection feeds Discovery documents and list Twins
export class DiscoveryCatalog extends Context.Service<DiscoveryCatalog>()("my-cv-v4-tan/features/discovery/services/DiscoveryCatalog", {
  make: Effect.gen(function* () {
    const data = yield* Data;

    // One cached read owns the Source dataset and derived projection shared by every document
    const read = yield* cacheSuccessful(Effect.map(requireData(data.experienceList(SOURCE_LANGUAGE), "experience list"), discoveryCatalog));

    return { read } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
