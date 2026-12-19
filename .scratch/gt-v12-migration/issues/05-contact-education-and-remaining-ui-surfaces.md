# 05: Contact, education, and remaining UI surfaces

**What to build:** Contact, education, captcha, form feedback, and remaining route surfaces render localized English and Polish copy through v12 tagged templates and injected `M`/`Translate`. No v11 string-call translation pattern remains anywhere in the source.

**Blocked by:** 02 (can run in parallel with 03 and 04).

**Status:** ready-for-agent

- [ ] The contact feedback helper accepts v12 `Translate`/`M` and uses module-level registered messages for its success, validation, and server-error titles and descriptions; no string-call translator signature remains.
- [ ] Contact feedback callers pass `useMessages()` instead of the tagged translator, and inline status/toast consumers keep matching feedback behavior.
- [ ] Conditional form labels such as sending versus send use tagged templates inside each branch so both messages remain extractable.
- [ ] Contact form fields, address/map UI, hooks, and status surfaces use v12 tagged templates or `useMessages` consistently; static contact and captcha field/validation messages remain registered literal messages.
- [ ] Education, certificates, captcha UI, contact/education route components, error-line and not-found UI, and any other remaining component surfaces are converted to v12 tagged templates or `useMessages`; the source contains no literal `gt("...")` call pattern.
- [ ] Contact feedback tests use a source/dictionary-aware translator and verify the expected feedback values without a string-only identity translator.
- [ ] Focused contact, education, captcha, and component suites pass; full route-surface assertions are completed in ticket 06 after integration and all surface conversions land.
- [ ] No unrelated copy, route, data-loading, or UI behavior changes are introduced.
