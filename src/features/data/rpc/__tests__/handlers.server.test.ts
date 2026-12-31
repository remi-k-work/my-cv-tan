import { assert, it } from "@effect/vitest";
import { Array, Effect, Layer, Option, Record } from "effect";
import { RpcClient } from "effect/rpc";
import { vi } from "vite-plus/test";
import { PAGE_READ_SCHEMAS } from "@/features/data/domain/page-reads";
import { Data } from "@/features/data/services/data";
import { requestLanguage } from "@/lib/request-language";
import { rpcClientLayer } from "@/testing/rpc-client";
import { pageHighlights, sampleEducation, sampleEmployment } from "@/testing/fixtures";
import { RpcData } from "../requests";
import { makeRpcDataHandler } from "../handlers.server";
import type { RpcClientError } from "effect/rpc";
import type { SiteLanguage } from "@/domain/language";
import type { PageReadKey, PageReads } from "@/features/data/domain/page-reads";

vi.mock("@/lib/request-language", () => ({ requestLanguage: vi.fn<typeof requestLanguage>() }));

const RPC_URL = "https://www.remiforge.dev/api/rpc/data";
const pageReadKeys = Record.keys(PAGE_READ_SCHEMAS);

const invoke = <K extends PageReadKey>(
  webHandler: { readonly handler: (request: Request) => Promise<Response> },
  read: K
): Effect.Effect<Option.Option<PageReads[K]>, RpcClientError.RpcClientError> =>
  Effect.scoped(
    Effect.flatMap(RpcClient.make(RpcData), (client) => client[read]() as Effect.Effect<Option.Option<PageReads[K]>, RpcClientError.RpcClientError>).pipe(
      Effect.provide(rpcClientLayer(RPC_URL, webHandler))
    )
  );

it.effect("every declared Page read round-trips through the data RPC with the negotiated language", () =>
  Effect.scoped(
    Effect.gen(function* () {
      let forwarded: Array<readonly [PageReadKey, SiteLanguage]> = Array.empty();
      const samples: PageReads = {
        randomPageHighlights: pageHighlights,
        experienceList: [sampleEmployment],
        educationList: sampleEducation,
      };
      const dataLayer = (available: boolean) =>
        Layer.succeed(Data, {
          randomPageHighlights: (language) =>
            Effect.sync(() => {
              forwarded = Array.append(forwarded, ["randomPageHighlights", language] as const);
              return available ? Option.some(samples.randomPageHighlights) : Option.none();
            }),
          experienceList: (language) =>
            Effect.sync(() => {
              forwarded = Array.append(forwarded, ["experienceList", language] as const);
              return available ? Option.some(samples.experienceList) : Option.none();
            }),
          educationList: (language) =>
            Effect.sync(() => {
              forwarded = Array.append(forwarded, ["educationList", language] as const);
              return available ? Option.some(samples.educationList) : Option.none();
            }),
        });

      let language: SiteLanguage = "en";
      vi.mocked(requestLanguage).mockImplementation(() => language);

      const availableHandler = yield* Effect.acquireRelease(
        Effect.sync(() => makeRpcDataHandler(dataLayer(true))),
        (handler) => Effect.promise(() => handler.dispose())
      );

      for (const read of pageReadKeys) {
        for (const expectedLanguage of ["en", "pl"] as const) {
          language = expectedLanguage;
          const value = yield* invoke(availableHandler, read);
          assert.deepStrictEqual(value, Option.some(samples[read]));
        }
      }
      assert.deepStrictEqual(
        forwarded,
        Array.flatMap(pageReadKeys, (read) => [[read, "en"] as const, [read, "pl"] as const])
      );

      forwarded = Array.empty();
      const unavailableHandler = yield* Effect.acquireRelease(
        Effect.sync(() => makeRpcDataHandler(dataLayer(false))),
        (handler) => Effect.promise(() => handler.dispose())
      );

      for (const read of pageReadKeys) {
        language = "pl";
        const value = yield* invoke(unavailableHandler, read);
        assert.deepStrictEqual(value, Option.none());
      }
      assert.deepStrictEqual(
        forwarded,
        Array.map(pageReadKeys, (read) => [read, "pl"] as const)
      );
    })
  )
);
