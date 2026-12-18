import { assert, it } from "@effect/vitest";
import { Effect } from "effect";
import { ExperiencePublication } from "../publication";
import { sampleEmployment } from "@/testing/fixtures";
import type { ExperienceList } from "@/features/experience/domain/models";

it.effect("reuses a publication by Experience list identity without sharing it with a replacement list", () =>
  Effect.map(ExperiencePublication, ({ publish }) => {
    const experiences: ExperienceList = [sampleEmployment];

    const first = publish(experiences);
    const cached = publish(experiences);
    const replacement = publish([...experiences]);

    assert.strictEqual(cached, first);
    assert.notStrictEqual(replacement, first);
    assert.deepStrictEqual(replacement, first);
  }).pipe(Effect.provide(ExperiencePublication.layer))
);
