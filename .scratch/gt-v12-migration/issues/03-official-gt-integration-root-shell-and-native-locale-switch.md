# 03: Official GT integration, root shell, and native locale switch

**What to build:** The site runs through the official General Translation v12 TanStack Start integration instead of removed v11 initialization, middleware, snapshot, and provider plumbing. The root shell renders the negotiated site language, keeps `<html lang>` and document semantics correct, and the language changer switches locale through the integration's native full-page reload with a plain current-flag visual.

**Blocked by:** 02.

**Status:** ready-for-agent

- [ ] The GT TanStack Start Vite plugin is registered with the explicit translation-loader path; compiler options stay at the default disabled mode, with no Babel pass, auto-JSX injection, or direct compiler dependency.
- [ ] The router factory wires the v12 router integration; the manual initializer, no-op reload override, and removed request middleware are deleted.
- [ ] The root loader reads the negotiated GT locale, maps it to the existing site-language model, and returns only the language needed for route state, headers, and the document shell; the manual translation snapshot, provider wrapper, and translation payload are removed.
- [ ] The document shell keeps `<html lang>` tied to the negotiated site language and renders the skip link as a direct tagged template.
- [ ] Root chrome, header/navigation helper, skills, and toast surfaces use v12 tagged templates or `useMessages` with injected `Translate`; the navigation helper keeps module-level registered messages for its static labels and social-profile names, and no literal v11 string-call translation remains in these shell surfaces.
- [ ] The language changer removes transitions, router invalidation, the no-op reload override, and the flag-flip/animation wrapper; it renders the current flag directly with the existing button styling and labels its switch action with tagged templates in each locale branch.
- [ ] The route-surface rendering setup uses v12 provider/condition-store initialization per locale against the committed dictionaries; focused root-shell and language-switch rendering assertions pass in English and Polish, including the simplified flag markup.
- [ ] No browser/DOM harness or new production abstraction is added; full repository green is deferred to ticket 06 once all surfaces land.
