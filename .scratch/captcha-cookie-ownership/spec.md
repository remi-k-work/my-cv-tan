# Captcha commitment cookie ownership

Status: implemented
Date: 2026-12-08
Scope: Move the captcha commitment-cookie policy out of the HTTP handler and into the `Captcha` service while preserving the endpoint, cookie values, verification behavior, and published response.

## Problem Statement

The architecture review’s Captcha candidate asked for one deep module owning issuance and verification. The shallow session module is gone and `Captcha.issue` / `Captcha.verify` is now the interface, but the commitment cookie is still split: `Captcha` seals the answer and parses the cookie during verification, while the HTTP handler owns the cookie name, cookie options, and the `Set-Cookie` attachment. A maintainer changing cookie policy must edit the handler; a test author cannot assert the policy through the service interface; and `issue` returns the internal `sealed` value instead of the browser-facing cookie.

This is a locality problem, not a behavioral defect. The published captcha still works, but its cookie protocol is not owned by the module that owns the rest of the captcha protocol.

## Solution

`Captcha.issue` returns `{ svg, cookie }`, where `cookie` is a validated Effect `Cookies.Cookie`. The service owns the cookie name, the sealed value, and the cookie options. The HTTP handler only attaches the returned cookie to the response with Effect HTTP’s response cookie-update combinator. The handler no longer imports captcha cookie constants or handles `CookiesError`.

The published cookie values do not change: same name, `HttpOnly`, `SameSite=Lax`, path `/`, environment-derived `Secure`, and the same signed commitment value. Verification continues to read that cookie from request headers and compare the submitted answer. Generation, SVG rendering, HMAC sealing, verification failures, error messages, cache-control headers, the endpoint, RPC verification, and the contact-form captcha gate are unchanged.

The cookie name and options move from the feature’s shared constants module into the `Captcha` service because the service becomes their only production consumer. This follows ADR-0004’s rule that a constants module earns its place only by holding constants genuinely shared within the feature. The cache-control value stays shared because the API definition, handler, and test all read it.

No glossary or ADR change is needed. The relevant decisions are local, reversible, and already supported by ADR-0003’s service/runtime boundary and ADR-0004’s locality rule.

## User Stories

1. As a maintainer, I want the captcha commitment-cookie policy to live in `Captcha`, so that the module that seals and verifies the answer also owns the cookie that carries it.

2. As a maintainer, I want the HTTP handler to contain only response attachment, so that changing captcha cookie policy does not require editing a transport module.

3. As a maintainer, I want `Captcha.issue` to return the browser-facing commitment cookie, so that its result expresses what callers actually publish rather than an internal sealing detail.

4. As a maintainer, I want `sealed` to stop being part of the public issue result, so that the internal commitment encoding cannot accidentally become a public contract.

5. As a maintainer, I want the cookie name and options to move out of the shared constants module, so that single-use constants stay beside the behavior that reads them.

6. As a maintainer, I want the cache-control constant to remain shared, so that the API definition and response handler keep one source for the published header.

7. As a maintainer, I want the handler to stop importing captcha cookie constants, so that the transport layer cannot drift from the service’s cookie policy.

8. As a maintainer, I want cookie construction failures to use the existing `CaptchaError` channel, so that the service never returns an invalid cookie and the handler keeps one captcha failure branch.

9. As a maintainer, I want the handler’s redundant `CookiesError` branch removed, so that validation happens once, where the cookie is built.

10. As a security reviewer, I want the returned commitment cookie to be validated before it reaches the response, so that an invalid name, value, or option cannot be published.

11. As a security reviewer, I want `HttpOnly`, `SameSite=Lax`, path `/`, and the environment-derived `Secure` flag preserved exactly, so that this ownership cleanup does not weaken the cookie.

12. As a visitor, I want the captcha challenge to keep issuing the same SVG and the same commitment cookie, so that the challenge remains solvable and verifiable.

13. As a visitor, I want a missing, malformed, or wrong-length commitment to remain a failed verification rather than an error, so that the form still behaves as it does today.

14. As a visitor, I want a wrong answer to remain a failed verification, so that the captcha gate keeps rejecting it.

15. As a contact-form caller, I want the RPC captcha verification to keep reading the same cookie name and value, so that the server-side gate is unaffected.

16. As a test author, I want to assert the cookie policy directly through `Captcha.issue`, so that the service suite proves the policy without going through the HTTP handler.

17. As a test author, I want to build a request cookie header from the issued cookie instead of importing a private name constant, so that the test follows the public seam.

18. As a test author, I want the existing issue-to-verify round-trip test to keep working, so that moving the cookie into the service does not weaken the verification proof.

19. As a test author, I want the HTTP handler test to remain an end-to-end `Set-Cookie` check, so that the transport attachment is still proven.

20. As a test author, I want no new dependency-injection seam or module mock, so that the tests stay on the existing service and handler seams.

21. As a reviewer, I want the published endpoint, status, content type, cache-control, cookie name, cookie options, and verification results to remain unchanged, so that the cleanup contains no hidden behavior change.

22. As a reviewer, I want no new module, registry, or adapter introduced for this fix, so that the change is a deepening of the existing `Captcha` module rather than a new layer.

23. As a future architect, I want `Captcha` to remain transport-neutral, so that a non-HTTP caller could still serialize the returned cookie with Effect’s cookie helpers instead of receiving a full HTTP response.

24. As a future architect, I want response mutation to stay at the HTTP boundary, so that the service does not become coupled to `HttpServerResponse` or a particular transport.

25. As a future architecture review, I want this caveat resolved in code rather than papered over in the review document, so that the same friction is not raised again.

## Implementation Decisions

- `Captcha.issue` returns the rendered SVG and a typed Effect `Cookies.Cookie`. The former `sealed` field is removed from the public result; sealing remains an internal implementation detail.

- The `Captcha` service owns the commitment cookie name and options. The feature’s shared constants module keeps only the cache-control value that is genuinely shared by the API definition, handler, and test.

- The cookie is constructed with Effect’s validated cookie constructor during issuance. A construction failure is mapped into the existing `CaptchaError` channel rather than thrown or returned as invalid data.

- The HTTP handler destructures the issued cookie and attaches it to the response with Effect HTTP’s response cookie-update combinator. It no longer imports captcha cookie constants and no longer has a `CookiesError` recovery branch.

- The handler keeps its existing `CaptchaError` recovery path: a sealing or cookie-construction failure still logs with context — now naming issuance rather than sealing, since both share the path — and returns the current “temporarily unavailable” response.

- Verification keeps its current signature and behavior. It reads the captcha cookie from request headers by the service-owned name, parses the sealed commitment, and returns `false` for missing, malformed, or mismatched values.

- Cookie values and policy remain identical: the same cookie name, the same signed commitment value, `HttpOnly`, `SameSite=Lax`, path `/`, and `Secure` derived from production mode.

- No new module, service, registry, adapter, or test-only seam is introduced. The change deepens the existing `Captcha` module and narrows the handler.

- The architecture-review HTML remains a dated snapshot and is not updated. The fix is recorded in code and tests.

- No glossary term and no ADR are added. The change is local, reversible, and follows ADR-0003 and ADR-0004.

## Testing Decisions

A good test asserts externally visible behavior through the same seam callers cross. It does not assert private storage, internal helper composition, call counts, or framework-owned response construction.

### Test seams

- **Service seam:** `Captcha.issue` and `Captcha.verify`. This is the existing seam used by the service suite and the highest point at which cookie policy can be asserted without involving HTTP.

- **Transport seam:** the existing captcha HTTP handler request. This remains the end-to-end check that the service-issued cookie is attached as `Set-Cookie`.

No new seam is introduced. The existing service-layer test and the existing handler request test are sufficient.

### Service coverage

- Add a focused issue test that captures `{ svg, cookie }` and asserts the cookie name, `HttpOnly`, `SameSite`, path, and environment-derived secure flag.

- Update the issue-to-verify round-trip test to build the request cookie header from the issued cookie’s value rather than a private `sealed` variable.

- Update the missing, malformed, wrong-length, and wrong-answer cases to use the issued cookie’s name where they currently import the cookie-name constant.

- Keep the alphabet, strength, final-character, cross-challenge, and cross-signing-key assertions unchanged.

### Handler coverage

- Keep the existing `GET /api/captcha` test as the end-to-end check for status, content type, cache-control, `Set-Cookie`, and verification through `Captcha.verify`.

- Do not duplicate every cookie-option assertion in the handler test; the service test now owns the policy.

### Prior art

The existing captcha service test and captcha handler test already use the service interface and a real web handler. The shape follows the repository’s established pattern of focused service tests plus one transport-level integration check.

### Verification plan

- Run the captcha service and handler suites.
- Run the full test suite.
- Run type-check, lint, formatting, and the production build.
- Confirm the built output contains no new client-only or test-only dependency.

## Out of Scope

- Changing captcha generation, SVG rendering, noise, alphabet, length, HMAC sealing, or verification semantics.
- Changing the captcha endpoint, response status, content type, cache-control, or error copy.
- Changing the cookie name, cookie values, `HttpOnly`, `SameSite`, path, or secure-flag policy.
- Moving response attachment into the service or returning a full `HttpServerResponse` from `Captcha.issue`.
- Changing RPC captcha verification, the contact-form gate, or any other RPC handler.
- Changing locale cookies, session cookies, shared middleware, or other response cookies.
- Adding a new module, registry, adapter, or test-only injection point.
- Testing an impossible misconfiguration of static cookie constants through a new seam.
- Updating the architecture-review HTML, adding a glossary term, or recording an ADR.

## Further Notes

- The caveat is resolved at the definition seam, not by pretending the HTTP handler should never touch a response. The handler still calls a cookie operation; that operation only attaches an already-validated cookie. That is the transport boundary, not captcha policy.

- Removing `sealed` from the issue result is intentional. `sealed` was the internal commitment encoding; the browser-facing value is the cookie. Callers that need to inspect or serialize the cookie can use Effect’s cookie helpers.

- The handler’s `CookiesError` branch disappears because the service now guarantees a valid cookie. If the cookie construction fails, `Captcha.issue` fails with `CaptchaError` before the handler has a response to attach anything to.

- The review’s “cookie options live inside Captcha” target is now met without coupling the service to HTTP response construction.
