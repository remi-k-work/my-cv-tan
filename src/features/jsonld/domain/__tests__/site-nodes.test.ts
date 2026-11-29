// Direct unit tests for the site-wide JSON-LD entities published on every page.

import { assert, it } from "@effect/vitest";
import { jsonLdGraph } from "../serialize";
import { siteNodes } from "../site-nodes";
import { CONTACT_EMAIL, PERSON_DESCRIPTION, SITE_DESCRIPTION } from "@/domain/site";
import { translateSource } from "@/domain/helpers";
import { translateFor } from "@/lib/gt-translations";
import { initializeTranslations } from "@/testing/translations";
import { graphOf, nodeOf } from "./fixtures";
import type { PreferredLanguage } from "@/domain/models";

// The site entities read the dictionary through the primed cache, exactly as a request's root
// loader primes it before the head runs
await initializeTranslations();

const siteGraph = (language: PreferredLanguage = "en") => graphOf(jsonLdGraph(siteNodes(translateFor(language))).children);

it("site graph declares the bilingual audience on WebSite and Person", () => {
  const graph = siteGraph();
  assert.deepStrictEqual(nodeOf(graph, "WebSite")?.inLanguage, ["en", "pl"]);
  assert.deepStrictEqual(nodeOf(graph, "Person")?.knowsLanguage, ["en", "pl"]);
  // Do not publish an alias unless it differs from the primary name.
  assert.isUndefined(nodeOf(graph, "Person")?.alternateName);
  // Every site entity carries an extractable description, single-sourced with the meta tags
  assert.strictEqual(nodeOf(graph, "WebSite")?.description, SITE_DESCRIPTION);
  assert.strictEqual(nodeOf(graph, "Person")?.description, PERSON_DESCRIPTION);
  // The contact address is public on the contact page, so the Person entity carries it too
  assert.strictEqual(nodeOf(graph, "Person")?.email, CONTACT_EMAIL);
  // The logo and person image are the square avatar with real dimensions, not the wide OG banner
  assert.deepStrictEqual(nodeOf(graph, "Organization")?.logo, {
    "@type": "ImageObject",
    url: "https://www.remiforge.dev/avatar.jpg",
    width: 288,
    height: 288,
  });
  assert.deepStrictEqual(nodeOf(graph, "Person")?.image, {
    "@type": "ImageObject",
    url: "https://www.remiforge.dev/avatar.jpg",
    width: 288,
    height: 288,
  });
});

it("site graph URLs match the homepage canonical byte for byte and close the Person/Organization triangle", () => {
  const graph = siteGraph();
  assert.strictEqual(nodeOf(graph, "WebSite")?.url, "https://www.remiforge.dev/");
  assert.strictEqual(nodeOf(graph, "Person")?.url, "https://www.remiforge.dev/");
  assert.strictEqual(nodeOf(graph, "Organization")?.url, "https://www.remiforge.dev/");
  // Reciprocal of the page-graph publisher edges: the organization claims its person by @id
  assert.deepStrictEqual(nodeOf(graph, "Organization")?.member, { "@id": "https://www.remiforge.dev/#person" });
  assert.deepStrictEqual(nodeOf(graph, "WebSite")?.author, { "@id": "https://www.remiforge.dev/#person" });
  assert.deepStrictEqual(nodeOf(graph, "WebSite")?.mainEntity, { "@id": "https://www.remiforge.dev/#person" });
  assert.deepStrictEqual(nodeOf(graph, "Person")?.homeLocation, {
    "@type": "Place",
    name: "Rzeszów, Poland",
    address: { "@type": "PostalAddress", addressLocality: "Rzeszów", addressCountry: "PL" },
  });
  // @ids stay host-rooted fragments, so the site entities merge one-to-one with the page graphs
  assert.strictEqual(nodeOf(graph, "WebSite")?.["@id"], "https://www.remiforge.dev/#website");
});

it("site graph translates the human-readable prose for Polish and keeps the protocol fields as authored", () => {
  const graph = siteGraph("pl");

  assert.strictEqual(nodeOf(graph, "WebSite")?.description, translateFor("pl")(SITE_DESCRIPTION));
  assert.strictEqual(nodeOf(graph, "Person")?.description, translateFor("pl")(PERSON_DESCRIPTION));
  assert.strictEqual(nodeOf(graph, "Person")?.jobTitle, "Programista Stron Internetowych");
  assert.include(JSON.stringify(nodeOf(graph, "Person")?.knowsAbout), "Tworzenie Stron Internetowych");

  // The place name is prose, so it is translated; the locality and the country code inside the
  // address are protocol data and must stay byte-identical
  assert.deepStrictEqual(nodeOf(graph, "Person")?.homeLocation, {
    "@type": "Place",
    name: "Rzeszów, Polska",
    address: { "@type": "PostalAddress", addressLocality: "Rzeszów", addressCountry: "PL" },
  });

  // Vocabulary and identifiers never enter the dictionary
  assert.strictEqual(nodeOf(graph, "Person")?.name, "Remi Forge");
  assert.strictEqual(nodeOf(graph, "Person")?.email, CONTACT_EMAIL);
  assert.deepStrictEqual(nodeOf(graph, "WebSite")?.inLanguage, ["en", "pl"]);
  assert.strictEqual(nodeOf(graph, "Person")?.["@id"], "https://www.remiforge.dev/#person");
});

it("an unprimed language reads the English source instead of failing", () => {
  // The fallback is what a head sees before the root loader has primed a language; it must stay
  // usable rather than throwing, and it must never leak a half-translated node
  const graph = graphOf(jsonLdGraph(siteNodes(translateSource)).children);
  assert.strictEqual(nodeOf(graph, "Person")?.description, PERSON_DESCRIPTION);
  assert.strictEqual(nodeOf(graph, "WebSite")?.description, SITE_DESCRIPTION);
});
