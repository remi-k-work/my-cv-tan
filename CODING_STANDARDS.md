# Coding Standards

Rules that need judgement, so a linter cannot enforce them. The review reads this file; the implementation does not need to load it.

## Tests

- **A test that claims a property exercises an input where the property matters.** If a test says it covers URL encoding, escaping, citation, or localization, the fixture must contain a value that would fail if that behaviour were removed. A fixture that happens to avoid the property proves only that the code runs.
- **A cross-surface test compares surfaces, not fixture copy.** Build both surfaces from the same input, read one surface's own output, and assert the other relates to it. Restating the same full literal on both sides lets the two copies drift together, so the test stops being a contract.
