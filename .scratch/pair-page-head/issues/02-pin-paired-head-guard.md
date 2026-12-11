# 02: Pin the paired head guard with a compile-time fixture

**What to build:** A type-checked fixture beside the Page head domain tests that proves the paired guard is load-bearing. It fails `npm run type-check` if overview content can be paired with an Experience Page address, or if an uncorrelated success spec can reach `runRouteHead`. It is not a Vitest test and adds no runtime seam.

**Blocked by:** 01

**Status:** implemented

- [x] The fixture pins both negatives with `@ts-expect-error` at the existing `pageHead` and `runRouteHead` interfaces.
- [x] Removing either guard turns `npm run type-check` red; the fixture itself stays green.
- [x] `npm test -- --run` is unaffected because the fixture is not a Vitest test.
- [x] `npm run type-check` passes with the guards in place.
