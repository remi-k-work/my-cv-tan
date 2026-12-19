# 05: Contact, education, and remaining UI surfaces

**What to build:** Contact, education, captcha, form feedback, and remaining route surfaces render localized English and Polish copy through v12 tagged templates and injected `M`/`Translate`. No v11 string-call translation pattern remains anywhere in the source.

**Blocked by:** 02 (can run in parallel with 03 and 04).

**Status:** implemented

- [x] The contact feedback helper accepts v12 `Translate`/`M` and uses module-level registered messages for its success, validation, and server-error titles and descriptions; no string-call translator signature remains.
- [x] Contact feedback callers pass `useMessages()` instead of the tagged translator, and inline status/toast consumers keep matching feedback behavior.
- [x] Conditional form labels such as sending versus send use tagged templates inside each branch so both messages remain extractable.
- [x] Contact form fields, address/map UI, hooks, and status surfaces use v12 tagged templates or `useMessages` consistently; static contact and captcha field/validation messages remain registered literal messages.
- [x] Education, certificates, captcha UI, contact/education route components, error-line and not-found UI, and any other remaining component surfaces are converted to v12 tagged templates or `useMessages`; the source contains no literal `gt("...")` call pattern.
- [x] Contact feedback tests use a source/dictionary-aware translator and verify the expected feedback values without a string-only identity translator.
- [x] Focused contact, education, captcha, and component suites pass; full route-surface assertions are completed in ticket 06 after integration and all surface conversions land.
- [x] No unrelated copy, route, data-loading, or UI behavior changes are introduced.

## Comments

- Implementation on 2026-12-19: converted the contact feedback helper to module-level registered `msg` feedback values rendered through injected v12 `Translate`, and switched the inline status and toast consumers to `useMessages()`. Converted captcha, education, certificates, contact form fields, submit/status labels, map popup copy, and the address card to tagged templates; the conditional sending/send branch now renders a tagged template in each branch. Added route-surface assertions for education/certificates, captcha, and address-card copy in both locales. Focused feedback, field, captcha, route-surface, and unavailable-fallback suites pass; the full suite remains red only on the ticket-06 translation-coverage suite, which still imports the removed `gtFallback` API. Verified `gt validate` finds 106 entries and no literal `gt("...")` call remains in `src`.
