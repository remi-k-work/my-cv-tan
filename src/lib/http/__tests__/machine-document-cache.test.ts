import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { MachineDocumentCache } from "../machine-document-cache";

it.effect("cached text is UTF-8 encoded and hashed once, then reused", () =>
  Effect.gen(function* () {
    const cache = yield* MachineDocumentCache;
    const text = "Rémi — search, AI input 👋";
    let builds = 0;
    let renders = 0;
    const cached = yield* cache.cacheText(
      Effect.sync(() => {
        builds++;
        return { text };
      }),
      ({ text }) => {
        renders++;
        return text;
      }
    );

    const first = yield* cached;
    const second = yield* cached;

    assert.strictEqual(second, first);
    assert.strictEqual(builds, 1);
    assert.strictEqual(renders, 1);
    assert.strictEqual(new TextDecoder().decode(first.body), text);
    assert.strictEqual(first.contentLength, new TextEncoder().encode(text).byteLength);
    assert.match(first.etag, /^"[a-f0-9]{64}"$/);
  }).pipe(Effect.provide(MachineDocumentCache.layer))
);
