# Glossary

Terms this repository uses for the SEO/GEO surfaces. Prefer these names in code,
tests and issues.

## Experience

One authored career or project record: the unit the whole catalogue is built from.
An experience carries a role, a year, a narrative, optional outbound links, an
optional screenshot and its skills. Every experience is exactly one of the two
kinds below, and every surface asks the same question of it rather than each
re-deriving the answer.

## Employment

An experience held at an employer. Its subject in the structured data is an
`EmployeeRole` attached to the employer, which records a historical role without
claiming it is current. Known limitation: the dataset carries no structured
start and end dates, so the role is not date-bounded; a date-aware employment
model is a separate content project.

## Portfolio project

A self-directed experience. Its subject in the structured data is a
`SoftwareSourceCode` when it publishes a repository, and a `CreativeWork` when it
does not.

## Page identity

The canonical facts one page publishes: canonical URL, title, description,
language and image. Every surface projects the same identity; none rebuilds it.
A static page resolves to its source projection for the machine-readable surfaces
and to a localized projection for HTML; an experience does the same.

## Surface

One representation of a page identity. The site has six: the HTML head, the
JSON-LD graph, the Markdown twin, `sitemap.xml`, `llms.txt`, and the HTTP envelope
/ `Link:` headers. A change to one surface is incomplete until the cross-surface
test agrees.

## Twin

The Markdown representation of one page. Always the English source document; it
shares the page's canonical HTML URL and never claims to be a localized HTML
alternate.

## Catalogue

The one authored declaration of pages and public documents, registered so that
adding a page path fails the build until every surface registers it. Every other
view of the catalogue is derived from it, never hand-maintained.

## Localizer

The language a request resolved, paired with the translator for it. A builder
takes one localizer instead of reading the process-wide translator cache, so a
head is a pure function of its arguments and its tests need no primed dictionary
(ADR-0003).

## Source projection

The English-only projection of a page identity that the machine-readable surfaces
read: it resolves the identity translator instead of the request's translator, so
the Markdown twins, `llms.txt`, `sitemap.xml` and `robots.txt` cannot inherit the
visitor's language (ADR-0002).

## Image facts

The written description of a published image — its source, MIME type, width and
height — shared by social cards, the JSON-LD graph and the sitemap so every
surface names the same file with the same dimensions.

## Page head

The head one indexable page publishes: its meta tags, canonical and Markdown
links, and the JSON-LD graph. A page head resolves no translator and no match
state of its own: the route boundary resolves both and hands each branch its
inputs. The boundary then splits by outcome — the root boundary owns the
not-found copy for the whole match chain, because a stale leaf must not be able
to overwrite a not-found state, and the route owns the unavailable fallback that
still names its own canonical. The two are deliberately different heads, and the
cross-surface test proves a not-found page publishes neither canonical nor
structured data.

## Discovery document

A machine-readable document whose job is to point at other crawl surfaces:
`robots.txt`, `sitemap.xml` and `llms.txt`. Discovery documents name other
surfaces, never a redundant reference to themselves, and are English-only
(ADR-0002).

## AI index

`llms.txt`: the concise machine-readable index of pages, experiences and
downloads. Advertised in `robots.txt`, the HTML `Link:` header and the root head.
It is not a sitemap and does not replace one. The `Link:` vocabulary that
advertises it belongs to the AI index, not to discovery generally, and the code
names it `AI_INDEX_*`. One served byte retains the older phrase: the comment
line `robots.txt` publishes above its Sitemap directive is a published value the
semantic freeze holds unchanged, so it reads "AI discovery" while every symbol
around it reads "AI index".

## Negotiated HTML

The localized HTML response. Its language comes from the locale cookie or
`Accept-Language`, it varies on both, and its canonical URL does not change with
the language (ADR-0001).
