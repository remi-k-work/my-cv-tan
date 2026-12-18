import { assert, it } from "@effect/vitest";
import { Cause, ConfigProvider, Effect, Exit, Fiber, Layer, Option, pipe } from "effect";
import { FetchHttpClient } from "effect/http";
import { TestClock } from "effect/testing";
import { Send } from "../send";
import type { SendError } from "@/domain/errors";

const CREDENTIALS = ConfigProvider.layer(ConfigProvider.fromEnvRecord({ EMAILJS_PUB_KEY: "public-key", EMAILJS_PRI_KEY: "private-key" }));

const NAME = "Remi";
const EMAIL = "remi@example.dev";
const SUBJECT = "Project inquiry";
const MESSAGE = "Hello there, I would like to talk about a project.";
const PARAMS = { name: NAME, email: EMAIL, subject: SUBJECT, message: MESSAGE };

const sendWith = (fetch: typeof globalThis.fetch) =>
  pipe(
    Effect.flatMap(Send, ({ send }) => Effect.exit(send(PARAMS))),
    Effect.provide(Send.layer.pipe(Layer.provide(CREDENTIALS))),
    Effect.provideService(FetchHttpClient.Fetch, fetch)
  );

const failureOf = (exit: Exit.Exit<void, SendError>): Option.Option<SendError> =>
  Exit.isSuccess(exit) ? Option.none<SendError>() : Cause.findErrorOption(exit.cause);

it.live("a persistent transient rejection exhausts the retries and carries the final response diagnostics", () =>
  Effect.gen(function* () {
    let attempts = 0;
    const rejected: typeof globalThis.fetch = async () => {
      attempts += 1;
      return new Response(`EmailJS rejection ${attempts}`, { status: attempts === 4 ? 503 : 429 });
    };

    const failure = failureOf(yield* sendWith(rejected));

    if (Option.isNone(failure)) return assert.fail("an upstream rejection must fail the send, not report success");

    assert.strictEqual(attempts, 4);
    assert.strictEqual(failure.value._tag, "SendError");
    assert.strictEqual(failure.value.status, 503);
    assert.strictEqual(failure.value.responseBody, "EmailJS rejection 4");
  })
);

it.live("a transient rejection is retried until the upstream accepts the message", () =>
  Effect.gen(function* () {
    let attempts = 0;
    const eventuallyAccepted: typeof globalThis.fetch = async () => {
      attempts += 1;
      const status = attempts === 1 ? 429 : attempts === 2 ? 503 : 200;
      return new Response(status === 200 ? "OK" : "Try again later", { status });
    };

    assert.isTrue(Exit.isSuccess(yield* sendWith(eventuallyAccepted)));
    assert.strictEqual(attempts, 3);
  })
);

it.live("a permanent upstream rejection is not retried", () =>
  Effect.gen(function* () {
    let attempts = 0;
    const rejected: typeof globalThis.fetch = async () => {
      attempts += 1;
      return new Response("Invalid template", { status: 400 });
    };

    const failure = failureOf(yield* sendWith(rejected));

    if (Option.isNone(failure)) return assert.fail("a permanent rejection must fail the send");

    assert.strictEqual(attempts, 1);
    assert.strictEqual(failure.value.status, 400);
    assert.strictEqual(failure.value.responseBody, "Invalid template");
  })
);

it.live("an unreadable upstream diagnostic body falls back without hiding the response status", () =>
  Effect.gen(function* () {
    let attempts = 0;
    const rejected: typeof globalThis.fetch = async () => {
      attempts += 1;
      const response = new Response("Already consumed", { status: 400 });
      await response.text();
      return response;
    };

    const failure = failureOf(yield* sendWith(rejected));

    if (Option.isNone(failure)) return assert.fail("a permanent rejection must fail the send");

    assert.strictEqual(attempts, 1);
    assert.strictEqual(failure.value.status, 400);
    assert.strictEqual(failure.value.responseBody, "<unreadable body>");
  })
);

it.effect("a stalled upstream request times out without being retried", () =>
  Effect.gen(function* () {
    let attempts = 0;
    const stalled: typeof globalThis.fetch = () => {
      attempts += 1;
      return new Promise<Response>(() => {});
    };

    const fiber = yield* Effect.forkChild(sendWith(stalled));
    yield* TestClock.adjust("10 seconds");
    const failure = failureOf(yield* Fiber.join(fiber));

    if (Option.isNone(failure)) return assert.fail("a stalled request must fail the send");

    assert.strictEqual(attempts, 1);
    assert.isUndefined(failure.value.status);
    assert.isUndefined(failure.value.responseBody);
  })
);

it.live("a transport failure leaves the raw client error as the only cause", () =>
  Effect.gen(function* () {
    // No response ever arrived, so there is no status or body to report
    let attempts = 0;
    const offline: typeof globalThis.fetch = async () => {
      attempts += 1;
      throw new Error("offline");
    };

    const failure = failureOf(yield* sendWith(offline));

    if (Option.isNone(failure)) return assert.fail("a transport failure must fail the send");

    assert.strictEqual(attempts, 1);
    assert.strictEqual(failure.value._tag, "SendError");
    assert.isUndefined(failure.value.status);
    assert.isUndefined(failure.value.responseBody);
  })
);

it.live("an accepted upstream request uses the EmailJS endpoint and encoded JSON payload", () =>
  Effect.gen(function* () {
    let upstreamRequest: Request | undefined;
    const accepted: typeof globalThis.fetch = async (input, init) => {
      upstreamRequest = input instanceof Request ? input : new Request(input, init);
      return new Response("OK", { status: 200 });
    };

    assert.isTrue(Exit.isSuccess(yield* sendWith(accepted)));
    if (upstreamRequest === undefined) return assert.fail("EmailJS must receive a request");

    const request = upstreamRequest;
    assert.strictEqual(request.url, "https://api.emailjs.com/api/v1.0/email/send");
    assert.strictEqual(request.method, "POST");
    assert.strictEqual(request.headers.get("accept"), "application/json");
    assert.strictEqual(request.headers.get("content-type"), "application/json");
    assert.deepStrictEqual(yield* Effect.promise(() => request.json()), {
      service_id: "default_service",
      template_id: "template_mmqusic",
      user_id: "public-key",
      accessToken: "private-key",
      template_params: PARAMS,
    });
  })
);
