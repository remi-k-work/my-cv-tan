import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { ROBOTS_URL } from "@/domain/links";
import { MachineDocumentCache } from "../machine-document-cache";

it.effect("cached text is encoded, hashed and prepared once, then reused", () =>
  Effect.gen(function* () {
    const cache = yield* MachineDocumentCache;
    const text = "Rémi — search, AI input 👋";
    let builds = 0;
    let renders = 0;
    const cached = yield* cache.cacheResponse(
      Effect.sync(() => {
        builds++;
        return { text };
      }),
      ({ text }) => {
        renders++;
        return text;
      },
      (document) => ({ ...document, kind: "robots", outcome: "ok", contentLocation: ROBOTS_URL })
    );

    const respond = yield* cached;
    const cachedAgain = yield* cached;
    const first = respond(new Request(ROBOTS_URL));
    const second = respond(new Request(ROBOTS_URL));

    assert.strictEqual(cachedAgain, respond, "the prepared responder is reused");
    assert.notStrictEqual(second, first, "each request receives an independent Response");
    assert.strictEqual(builds, 1);
    assert.strictEqual(renders, 1);
    assert.strictEqual(yield* Effect.promise(() => first.text()), text);
    assert.strictEqual(first.headers.get("Content-Length"), `${new TextEncoder().encode(text).byteLength}`);
    assert.match(first.headers.get("ETag") ?? "", /^"[a-f0-9]{64}"$/);
  }).pipe(Effect.provide(MachineDocumentCache.layer))
);
