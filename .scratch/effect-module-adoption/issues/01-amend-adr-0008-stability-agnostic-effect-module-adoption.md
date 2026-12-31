# 01: Amend ADR-0008 to adopt Effect modules from any stability tier

Part of the [effect-module-adoption spec](../spec.md).

**What to build:** ADR-0008 ("Effect modules own value operations") is amended in place so that stability annotations never gate adoption: any module an Effect package exports, including the experimental and unstable tiers, is adoptable whenever it provides the required semantics; API churn is absorbed by upgrades and pinned behavior tests, never by withholding adoption or re-implementing the module. The status header carries a dated amendment line (`Amended: 2026-12-31`). The Decision section gains the amended rule and the Consequences section states that modules from any stability tier may be imported without tier justification. No new ADR is created, and the amendment names no modules and adds no allowlist.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] ADR-0008 status header carries a dated amendment note.
- [ ] Decision section states that stability annotations never gate adoption and that any exported Effect module is adoptable when it provides the required semantics.
- [ ] Decision or Consequences section states that API churn is absorbed by upgrades and pinned behavior tests, never by withholding adoption or re-implementing the module.
- [ ] Consequences section states that modules from any stability tier may be imported with no tier justification required.
- [ ] No module allowlist, no named modules, and the existing ADR content remain intact.
- [ ] Commit lands first, before the three adoption swaps, and needs no stability-tier justification itself.
