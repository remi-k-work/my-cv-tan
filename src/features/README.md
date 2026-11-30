# Feature architecture

Features live under `src/features/<name>/`, each owning its own domain, UI and machine-readable
output. Keep repo-wide shared concepts in `src/domain` (site identity, URLs, the page catalogue,
languages) and shared runtime helpers in `src/lib` / `src/services`; otherwise a model lives with
the feature it is about. Features compose downward — `document-head` reads `jsonld`, `discovery`
reads `markdown` — so keep the import graph acyclic.

`seo-geo` is a **concern label, not a folder**: it names the cross-surface behaviour spread across
`document-head` (HTML head), `jsonld` (structured data), `discovery` (robots/sitemap/llms.txt) and
`markdown` (`.md` twins), which all describe one page identity. There is deliberately no
`src/features/seo-geo`; the tests that keep the surfaces in agreement live in
`src/features/__tests__`.

Copy is authored once in English and registered with `msg`; `src/_gt/` holds the only translations
(`npm run gt:generate` refreshes them). HTML and JSON-LD are localized; the Markdown twins,
`llms.txt` and `sitemap.xml` stay English. Register only human-readable copy with `msg` — never
protocol tokens, `@type`/`@id`, URLs or language codes. `src/features/__tests__` enforces all of this.

`DiscoveryDocuments` owns `robots.txt`, `sitemap.xml` and `llms.txt` as re-runnable
`Effect<Response>` documents; `Markdown` exposes its page-twin catalogue plus the experience twin as
served documents. The routes bind those services directly through `documentRoute`, which adapts each
effect to GET/HEAD and strips visitor state; there is no per-feature handler layer.
