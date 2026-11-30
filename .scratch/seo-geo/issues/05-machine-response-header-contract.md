# 05 — Complete the machine response header assertions

Status: resolved
Type: task
Finding: F4 (narrowed after verification)

## Work

Add the missing success `Cache-Control` assertion to the `mdResponse` unit test in
`src/features/markdown/services/__tests__/responses.test.ts`, using
`CACHEABLE_HEADERS["Cache-Control"]`.

Do not duplicate the existing `Content-Type`, `Content-Language`, `Vary`,
`X-Robots-Tag`, `Content-Location`, `Content-Signal` or `Link` assertions in
`responses.test.ts`, `handlers.test.ts`, `llms.test.ts`, `sitemap.test.ts` or
`robots.test.ts`; those were verified during the audit.

## Acceptance

- The successful unit-level `.md` envelope pins the public cache policy as well as
  the handler-level test already does.
- No production change.

## Comments

Applied. The success `.md` envelope now pins `Cache-Control`. The local dev server
adds `Vary: Origin` to machine responses; the app envelope adds none, and the
tests pin the app envelope. This is a CORS artifact, not locale negotiation.
