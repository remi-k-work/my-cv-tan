# 03: Emit Twin frontmatter with Effect's YAML serializer

Part of the [effect-module-adoption spec](../spec.md).

**What to build:** **Twin** frontmatter is produced by Effect's YAML serializer (`Yaml.stringify`) instead of the hand-rolled string-quoting emitter. The private frontmatter builder wraps the serializer's output (which ends with a newline) between two `---` delimiter lines; keys keep their insertion order. A flat record of string values is total by construction, so the serialization result is unwrapped with `Result.getOrThrow` and a comment stating why failure is unreachable; the old quoting, unsafe-character matching, and emitter code are deleted with no fallback emitter. Emitted YAML is idiomatic: plain scalars where safe, literal blocks for multi-line values, escaped lone surrogates, numeric-looking strings kept quoted. Frontmatter tests are rewritten to extract the emitted frontmatter, decode it with Effect's YAML parser, compare values with the input facts, and assert structure (exactly two delimiter lines, key order) rather than quote or escape byte spelling; the hostile-content case must stay inside the frontmatter and round-trip to the original value.

**Blocked by:** 01 (ADR-0008 amendment)

**Status:** ready-for-agent

- [ ] The hand-rolled frontmatter quoting, unsafe-character regex, and emitter code are deleted; no fallback emitter remains.
- [ ] The private frontmatter builder wraps `Yaml.stringify` output between two `---` delimiter lines with keys in insertion order, and unwraps the serializer result with `Result.getOrThrow` plus a totality comment.
- [ ] Emitted frontmatter is valid YAML with stable values: plain scalars where safe, literal blocks for multi-line values, escaped lone surrogates, numeric-looking strings still quoted as strings.
- [ ] Frontmatter tests decode the emitted frontmatter with Effect's YAML parser and assert values equal the input facts plus exactly two delimiter lines and key order; no byte pins on quote or escape style remain.
- [ ] The hostile-content case (value containing a delimiter line, control characters, C1 characters, line separators, a lone surrogate) stays inside the frontmatter and round-trips to the original value.
- [ ] Cross-surface identity and discovery coverage tests are updated from exact-quoted canonical pins to structural or decoded assertions and pass; no other frontmatter byte pins exist.
- [ ] Lint, typecheck, and tests are green before the commit; the commit is independently revertible with no stability-tier justification required.
