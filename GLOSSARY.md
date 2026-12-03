# SEO & GEO Glossary

Canonical terms for the portfolio's search, generative-engine, and machine-readable publishing surfaces.

## Domain Records & Projections

**Experience**:
One authored career or project record from which every surface projects. Every **Experience** is either an **Employment** or a **Portfolio project**.
_Avoid_: Entry, item, record

**Employment**:
An **Experience** held at an employer, represented in structured data as an `EmployeeRole` attached to the employer without claiming it is current.
_Avoid_: Job, work history

**Portfolio project**:
A self-directed **Experience**, represented in structured data as `SoftwareSourceCode` when it publishes a repository and `CreativeWork` otherwise.
_Avoid_: Personal project, side project

**Experience listing**:
The shared projection of an **Experience** for list surfaces: its title, canonical URL, **Twin** URL, and summary. A **Twin** lists it without the HTML citation; the **AI index** adds it.
_Avoid_: Entry, list item, experience entry

**Catalogue**:
The single authored declaration of static pages and **Downloadable documents** from which every **Surface** derives.
_Avoid_: Registry, manifest, route table

**Downloadable document**:
A static binary file (such as a PDF resume or certificate bundle) published in the **Catalogue** and linked from discovery and navigation surfaces.
_Avoid_: Public document, attachment

**Page highlights**:
Rotating supporting copy (`eyebrow` and `intro`) displayed around a page's stable heading without altering its **Page identity**.
_Avoid_: Page title copy, rotating header

**Image facts**:
The published metadata of an image—source URL, MIME type, width, and height—shared across social cards, structured data, and the sitemap.
_Avoid_: Image metadata, screenshot info

## Identity & Surfaces

**Page identity**:
The canonical facts one page publishes: canonical URL, title, description, language, and image. A static page's authored summary is its **lead**; an **Experience** derives its identity from its role and narrative.
_Avoid_: Page metadata, SEO record

**Surface**:
One representation of a **Page identity**: HTML head, JSON-LD graph, **Twin**, sitemap, **AI index**, or HTTP envelope and `Link` headers.
_Avoid_: Channel, output, endpoint

**Twin**:
The English-only Markdown representation of a single page at its `twinPath`, sharing the page's canonical HTML URL without claiming to be a localized alternate.
_Avoid_: Markdown twin, md document, markdown representation, mdHref, markdownPath

**Discovery document**:
A machine-readable English-only document (`robots.txt`, `sitemap.xml`, or **AI index**) that points crawlers and AI fetchers at other surfaces without self-referencing.
_Avoid_: Crawl file, bot file

**AI index**:
The concise machine-readable index (`llms.txt`) of pages, **Experiences**, and **Downloadable documents**, advertised via `Link` headers, `robots.txt`, and the root **Page head**.
_Avoid_: AI discovery, LLM index

**Page head**:
The head metadata, canonical and **Twin** links, and JSON-LD graph published for an indexable page, split by route outcome into normal, **Unavailable fallback**, or **Not-found fallback**.
_Avoid_: Head tags, SEO head

**Unavailable fallback**:
A non-cacheable `noindex` 503 response or head emitted when required content cannot be loaded, preserving the route's own canonical URL.
_Avoid_: Error fallback, 503 head

**Not-found fallback**:
A `noindex` 404 response or root-owned head emitted when no route or **Experience** matches, publishing neither a canonical URL nor structured data.
_Avoid_: 404 head, missing page

## Localization

**Localizer**:
The resolved site language paired with its synchronous translator, threaded into pure projections so they never read ambient translation state.
_Avoid_: Translation, translator, locale context

**Source projection**:
The English-only projection of a **Page identity**, built by the same identity builders as any other projection from the English-source `Localizer`, and used by **Twins** and **Discovery documents** so machine-readable bytes never depend on visitor language.
_Avoid_: Default projection, English copy, source-prefixed function families

**Negotiated HTML**:
The localized HTML response whose language is negotiated from the locale cookie or `Accept-Language` and whose canonical URL stays invariant across languages.
_Avoid_: Localized route, translated URL
