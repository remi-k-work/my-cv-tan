import { assert, it } from "@effect/vitest";
import { Effect, Layer, Option } from "effect";
import { Data } from "@/features/data/services/data";
import { experiencePageAddress } from "@/domain/experience-address";
import { sampleEducation, sampleEmployment, samplePortfolio } from "@/testing/fixtures";
import { unavailableData } from "@/testing/data";
import { countPropertyReads } from "@/testing/property-reads";
import { TwinDocuments } from "../twin-documents";
import { DiscoveryCatalog } from "@/features/discovery/services/discovery-catalog";
import { MachineDocumentCache } from "@/lib/http/machine-document-cache";

const testLayer = (data: Data["Service"]) =>
  TwinDocuments.layer.pipe(Layer.provideMerge(DiscoveryCatalog.layer), Layer.provide(MachineDocumentCache.layer), Layer.provide(Layer.succeed(Data, data)));

it.effect("data-backed Twins recover required-data failures while the contact Twin stays available", () =>
  Effect.gen(function* () {
    const twins = yield* TwinDocuments;
    const request = new Request("https://www.remiforge.dev/sample-role.md?lang=en");
    const responses = [yield* twins.home(request), yield* twins.education(request), yield* twins.experience(request)];

    for (const response of responses) {
      assert.strictEqual(response.status, 503);
      assert.include(yield* Effect.promise(() => response.text()), "temporarily unavailable");
    }

    const contact = yield* twins.contact(request);
    assert.strictEqual(contact.status, 200);
    assert.include(yield* Effect.promise(() => contact.text()), "# Contact\n");
  }).pipe(Effect.provide(testLayer(unavailableData)))
);

it.effect("the education Twin does not depend on Experience content", () => {
  const data: Data["Service"] = { ...unavailableData, educationList: () => Effect.succeedSome(sampleEducation) };

  return Effect.gen(function* () {
    const twins = yield* TwinDocuments;
    const education = yield* twins.education(new Request("https://www.remiforge.dev/education.md"));
    const home = yield* twins.home(new Request("https://www.remiforge.dev/index.md"));

    assert.strictEqual(education.status, 200);
    assert.include(yield* Effect.promise(() => education.text()), "## Education");
    assert.strictEqual(home.status, 503);
  }).pipe(Effect.provide(testLayer(data)));
});

it.effect("an invalid Experience Twin URL skips the catalog and its slug is never advertised", () => {
  let experienceReads = 0;
  let projectionReads = 0;
  const disallowed = countPropertyReads({ ...sampleEmployment, slug: "api/rpc/data" }, ["txt"], () => {
    projectionReads++;
  });
  const data: Data["Service"] = {
    randomPageHighlights: () => Effect.succeedNone,
    experienceList: () =>
      Effect.sync(() => {
        experienceReads++;
        return Option.some([disallowed]);
      }),
    educationList: () => Effect.succeedNone,
  };

  return Effect.gen(function* () {
    const twins = yield* TwinDocuments;
    const address = experiencePageAddress(disallowed.slug);
    const response = yield* twins.experience(new Request("https://www.remiforge.dev/api%2Frpc%2Fdata.md"));

    assert.strictEqual(response.status, 404);
    assert.isNull(response.headers.get("Content-Location"));
    assert.strictEqual(experienceReads, 0, "an unpublishable URL needs no catalog lookup");

    const home = yield* twins.home(new Request(address.twinUrl));
    assert.notInclude(yield* Effect.promise(() => home.text()), address.twinUrl);
    assert.strictEqual(experienceReads, 1);
    assert.strictEqual(projectionReads, 0);
  }).pipe(Effect.provide(testLayer(data)));
});

it.effect("an Experience Twin reuses the Discovery catalog's record and page reference", () => {
  let roleReads = 0;
  const experience = countPropertyReads(sampleEmployment, ["role"], () => {
    roleReads++;
  });
  const data: Data["Service"] = {
    randomPageHighlights: () => Effect.succeedNone,
    experienceList: () => Effect.succeedSome([experience]),
    educationList: () => Effect.succeedNone,
  };

  return Effect.gen(function* () {
    const twins = yield* TwinDocuments;
    const response = yield* twins.experience(new Request(experiencePageAddress(experience.slug).twinUrl));

    assert.strictEqual(response.status, 200);
    assert.strictEqual(roleReads, 2, "the catalog headline and Twin details do not repeat the page-reference title projection");
  }).pipe(Effect.provide(testLayer(data)));
});

it.effect("an Experience Twin builds and caches only its requested catalog record", () => {
  let requestedProjections = 0;
  let unrelatedProjections = 0;
  const requested = countPropertyReads(sampleEmployment, ["gitHubLink"], () => {
    requestedProjections++;
  });
  const unrelated = countPropertyReads({ ...samplePortfolio, slug: "unrelated-project" }, ["gitHubLink"], () => {
    unrelatedProjections++;
  });
  const data: Data["Service"] = {
    randomPageHighlights: () => Effect.succeedNone,
    experienceList: () => Effect.succeedSome([requested, unrelated]),
    educationList: () => Effect.succeedNone,
  };

  return Effect.gen(function* () {
    const twins = yield* TwinDocuments;
    const missing = yield* twins.experience(new Request("https://www.remiforge.dev/missing.md"));

    assert.strictEqual(missing.status, 404);
    assert.strictEqual(requestedProjections, 0, "an unknown slug builds no Experience Twin");
    assert.strictEqual(unrelatedProjections, 0, "an unknown slug builds no Experience Twin");

    const address = experiencePageAddress(requested.slug);
    const first = yield* twins.experience(new Request(address.twinUrl));
    assert.strictEqual(first.status, 200);
    assert.strictEqual(requestedProjections, 1, "the first request projects its Twin once");

    const second = yield* twins.experience(new Request(address.twinUrl));
    assert.strictEqual(second.status, 200);
    assert.strictEqual(second.headers.get("ETag"), first.headers.get("ETag"));
    assert.strictEqual(requestedProjections, 1, "a repeated request performs no further projection reads");
    assert.strictEqual(unrelatedProjections, 0, "an unrelated Twin is never projected");
  }).pipe(Effect.provide(testLayer(data)));
});

it.effect("static and experience Twins read each English dataset once and reuse their documents", () => {
  let experienceReads = 0;
  let educationReads = 0;
  const availableData: Data["Service"] = {
    randomPageHighlights: () => Effect.succeedNone,
    experienceList: () =>
      Effect.sync(() => {
        experienceReads++;
        return Option.some([sampleEmployment]);
      }),
    educationList: () =>
      Effect.sync(() => {
        educationReads++;
        return Option.some(sampleEducation);
      }),
  };
  const request = new Request("https://www.remiforge.dev/sample-role.md");

  return Effect.gen(function* () {
    const twins = yield* TwinDocuments;
    const documents = [
      ["home", twins.home],
      ["education", twins.education],
      ["contact", twins.contact],
      ["experience", twins.experience],
    ] as const;

    for (const [name, read] of documents) {
      const first = yield* read(request);
      const second = yield* read(request);
      const etag = first.headers.get("ETag") ?? "";

      assert.match(etag, /^"[a-f0-9]{64}"$/, name);
      assert.strictEqual(second.headers.get("ETag"), etag, `${name} reuses its strong ETag`);
      for (const response of [first, second]) {
        assert.strictEqual(response.status, 200, name);
        yield* Effect.promise(() => response.text());
      }
    }

    assert.strictEqual(experienceReads, 1, "the shared experience read runs once");
    assert.strictEqual(educationReads, 1, "the shared education read runs once");
  }).pipe(Effect.provide(testLayer(availableData)));
});
