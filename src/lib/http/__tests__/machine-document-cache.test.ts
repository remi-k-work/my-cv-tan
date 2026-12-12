import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { ROBOTS_URL } from "@/domain/links";
import { machineDocumentResponse } from "../machine-documents";
import { MachineDocumentCache } from "../machine-document-cache";

it.effect("cached text is UTF-8 encoded and hashed once, then reused by responses", () =>
  Effect.gen(function* () {
    const cache = yield* MachineDocumentCache;
    const text = "Rémi — search, AI input 👋";
    let builds = 0;
    const cached = yield* cache.cacheText(
      Effect.sync(() => {
        builds++;
        return text;
      })
    );

    const first = yield* cached;
    const second = yield* cached;
    const response = machineDocumentResponse({ ...first, kind: "robots", outcome: "ok", contentLocation: ROBOTS_URL }, new Request(ROBOTS_URL));

    assert.strictEqual(second, first);
    assert.strictEqual(builds, 1);
    assert.strictEqual(new TextDecoder().decode(first.body), text);
    assert.strictEqual(yield* Effect.promise(() => response.text()), text);
    assert.match(first.etag, /^"[a-f0-9]{64}"$/);
  }).pipe(Effect.provide(MachineDocumentCache.layer))
);
