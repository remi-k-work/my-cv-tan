// The download catalogue in src/domain/public-documents.ts is one declaration; the header nav and every
// documented surface read it. This pins the nav's CV href to a listed PDF so the two projections
// cannot drift the way they did when the header nav carried its own copy of the CV hrefs.

import { assert, it } from "@effect/vitest";
import { cvPdfHref, DOWNLOADABLE_DOCUMENTS } from "@/domain/public-documents";

it("the header nav's CV href is the catalogue's CV entry for the requested language", () => {
  const hrefs = DOWNLOADABLE_DOCUMENTS.map(({ href }) => href);

  for (const preferredLanguage of ["en", "pl"] as const) {
    assert.include(hrefs, cvPdfHref(preferredLanguage), `${preferredLanguage} CV`);
  }

  // Each language resolves to its own document, so a single-language regression is caught here
  assert.notStrictEqual(cvPdfHref("en"), cvPdfHref("pl"));
});
