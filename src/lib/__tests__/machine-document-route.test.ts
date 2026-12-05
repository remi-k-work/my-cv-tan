// tanstack
import { createServerEntry, getResponseHeader, setCookie } from "@tanstack/react-start/server";

// services, features, and other libraries
import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { machineDocumentHandlers } from "../machine-document-route.server";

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

it("GET and HEAD share one handler, and HEAD preserves GET metadata without transferring the body", async () => {
  const handlers = machineDocumentHandlers(() => Effect.sync(() => new Response("document", { status: 200, headers: { "Content-Language": "en" } })));
  const getResponse = await handlers.GET({ request: new Request("https://www.remiforge.dev/robots.txt") });
  const headResponse = await handlers.HEAD({ request: new Request("https://www.remiforge.dev/robots.txt", { method: "HEAD" }) });

  assert.strictEqual(handlers.GET, handlers.HEAD);
  assert.strictEqual(headResponse.status, getResponse.status);
  assert.deepStrictEqual(Object.fromEntries(headResponse.headers), Object.fromEntries(getResponse.headers));
  assert.strictEqual(await headResponse.text(), "");
  assert.strictEqual(await getResponse.text(), "document");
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
