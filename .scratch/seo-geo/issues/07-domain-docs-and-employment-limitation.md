# 07 — Record the hard-to-reverse decisions and the employment limitation

Status: resolved
Type: task
Decision: Q12, Q10; Finding: F6

## Work

1. Create `docs/adr/0001-single-url-language-negotiation.md`:
   one URL per page, language negotiated via cookie/`Accept-Language`, no
   `hreflang`, English-only machine surfaces. Record the trade-off (Googlebot
   sees English; Polish is not independently addressable) and the trigger to
   revisit (`/pl/` URLs if Polish organic demand justifies the architecture).
2. Create `docs/adr/0002-english-only-machine-surfaces.md`:
   `.md`, `llms.txt`, `sitemap.xml`, `robots.txt` are fixed English source
   documents with `Content-Language: en` and no `Vary`; HTML/JSON-LD are
   localized. Record why mixing the two would make caches and citations
   incoherent.
3. Create `GLOSSARY.md` with terms already used by the code: page identity,
   surface, twin, catalogue, AI index, discovery document.
4. Add a short comment beside the `EmployeeRole` construction in
   `src/features/jsonld/domain/nodes.ts` (or its page-graphs employer edge)
   naming the limitation: historical role without structured dates; a date-aware
   model is a separate content project.

## Acceptance

- ADRs state context, decision, consequences and revisit trigger.
- Glossary terms match the names used in code and tests.
- No behaviour change.

## Comments

Applied. ADR-0001 (single-URL language negotiation), ADR-0002 (English-only machine
surfaces) and `GLOSSARY.md` are in place. The `EmployeeRole` limitation is recorded
beside the node builder: historical role, no structured dates, date-aware model is
a separate content project.
