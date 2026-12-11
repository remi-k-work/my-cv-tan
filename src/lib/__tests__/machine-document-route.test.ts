import { createServerEntry, getResponseHeader, setCookie } from "@tanstack/react-start/server";
import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { machineDocumentHandlers } from "../http/machine-document-route.server";

const cookieStateAfter = async (
  document: Parameters<typeof machineDocumentHandlers>[0] = () => Effect.sync(() => new Response("document")),
  signal?: AbortSignal
) => {
  const { GET: route } = machineDocumentHandlers(document);
  const entry = createServerEntry({
    fetch: async (request) => {
      setCookie("locale", "pl");
      try {
        const response = await route({ request });
        const body = await response.text();
        return new Response(`${body}:${getResponseHeader("set-cookie") ?? "none"}`);
      } catch {
        return new Response(`rejected:${getResponseHeader("set-cookie") ?? "none"}`);
      }
    },
  });

  return entry.fetch(new Request("https://www.remiforge.dev/robots.txt", { signal }));
};

it("HEAD preserves GET metadata without transferring the body", async () => {
  const handlers = machineDocumentHandlers(() =>
    Effect.sync(() => new Response("document", { status: 200, headers: { "Cache-Control": "public, max-age=3600", "Content-Language": "en" } }))
  );
  const getResponse = await handlers.GET({ request: new Request("https://www.remiforge.dev/robots.txt") });
  const headResponse = await handlers.HEAD({ request: new Request("https://www.remiforge.dev/robots.txt", { method: "HEAD" }) });

  assert.strictEqual(headResponse.status, getResponse.status);
  assert.deepStrictEqual(Object.fromEntries(headResponse.headers), Object.fromEntries(getResponse.headers));
  assert.strictEqual(await headResponse.text(), "");
  assert.strictEqual(await getResponse.text(), "document");
});

it("cacheable documents emit strong ETags and answer conditional requests without a body", async () => {
  const handlers = machineDocumentHandlers(() =>
    Effect.sync(() => new Response("document", { headers: { "Cache-Control": "public, max-age=3600", "Content-Language": "en" } }))
  );
  const initial = await handlers.GET({ request: new Request("https://www.remiforge.dev/robots.txt") });
  const etag = initial.headers.get("ETag");

  if (etag === null) throw new Error("A cacheable document must publish an ETag");
  assert.match(etag, /^"[a-f0-9]{64}"$/);

  const revalidated = await handlers.GET({
    request: new Request("https://www.remiforge.dev/robots.txt", { headers: { "If-None-Match": `"outdated", W/${etag}` } }),
  });
  assert.strictEqual(revalidated.status, 304);
  assert.strictEqual(revalidated.headers.get("ETag"), etag);
  assert.strictEqual(revalidated.headers.get("Cache-Control"), initial.headers.get("Cache-Control"));
  assert.strictEqual(await revalidated.text(), "");

  const changed = await handlers.GET({ request: new Request("https://www.remiforge.dev/robots.txt", { headers: { "If-None-Match": '"outdated"' } }) });
  assert.strictEqual(changed.status, 200);
  assert.strictEqual(changed.headers.get("ETag"), etag);
});

it("a precomputed document ETag drives conditional requests without rehashing", async () => {
  const etag = '"precomputed"';
  const handlers = machineDocumentHandlers(() =>
    Effect.sync(() => new Response("document", { headers: { "Cache-Control": "public, max-age=3600", ETag: etag } }))
  );

  const initial = await handlers.GET({ request: new Request("https://www.remiforge.dev/robots.txt") });
  assert.strictEqual(initial.headers.get("ETag"), etag);
  assert.strictEqual(await initial.text(), "document");

  const revalidated = await handlers.GET({
    request: new Request("https://www.remiforge.dev/robots.txt", { headers: { "If-None-Match": etag } }),
  });
  assert.strictEqual(revalidated.status, 304);
  assert.strictEqual(revalidated.headers.get("ETag"), etag);
  assert.strictEqual(await revalidated.text(), "");
});

it("a document removes middleware cookie state inside the Effect runtime", async () => {
  const response = await cookieStateAfter();

  assert.strictEqual(await response.text(), "document:none");
});

it("a failed document still removes middleware cookie state", async () => {
  const response = await cookieStateAfter(() => Effect.die("document failed"));

  assert.strictEqual(await response.text(), "rejected:none");
});

it("aborting a document interrupts it and removes middleware cookie state", async () => {
  const abortController = new AbortController();
  let markStarted!: () => void;
  const started = new Promise<void>((resolve) => {
    markStarted = resolve;
  });

  const pending = cookieStateAfter(() => Effect.sync(markStarted).pipe(Effect.andThen(Effect.never)), abortController.signal);

  await started;
  abortController.abort();

  const response = await pending;
  assert.strictEqual(await response.text(), "rejected:none");
});
