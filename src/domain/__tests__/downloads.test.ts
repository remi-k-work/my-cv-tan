import { assert, it } from "@effect/vitest";
import { cvPdfHref, downloadableDocument } from "@/domain/downloads";

it("the visitor's CV comes from the keyed Downloadable document inventory", () => {
  for (const language of ["en", "pl"] as const) {
    const path = downloadableDocument(`cv-${language}`).path;

    assert.strictEqual(cvPdfHref(language), path);
    assert.strictEqual(path, language === "en" ? "/my-cv.pdf" : "/my-cv-pl.pdf");
  }
});
