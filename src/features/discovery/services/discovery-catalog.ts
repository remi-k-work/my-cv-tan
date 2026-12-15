// services, features, and other libraries
import { Context, Effect, Layer } from "effect";
import { SourceData } from "@/features/data/services/source-data";
import { discoveryCatalog } from "@/features/discovery/domain/catalog";
import { cacheSuccessful } from "@/lib/cache";

// One crawl-policy-checked Source projection feeds Discovery documents and list Twins
export class DiscoveryCatalog extends Context.Service<DiscoveryCatalog>()("my-cv-v4-tan/features/discovery/services/DiscoveryCatalog", {
  make: Effect.gen(function* () {
    const source = yield* SourceData;

    // Cache the derived projection separately so every document shares its maps, groups and listings
    const read = yield* cacheSuccessful(Effect.map(source.experienceList, discoveryCatalog));

    return { read } as const;
  }),
}) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provide(SourceData.layer));
}
