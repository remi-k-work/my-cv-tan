# SEO & GEO Glossary

Canonical terms for the portfolio's search, generative-engine, and machine-readable publishing surfaces, plus the site's motion vocabulary.

## Domain Content & Projections

**Experience**:
One authored career or project record published across the portfolio's **Surfaces**, with a required screenshot described by **Image facts**. Every **Experience** is either an **Employment** or a **Portfolio project**.
_Avoid_: Entry, item, record

**Experience kind**:
Whether an **Experience** is an **Employment** or a **Portfolio project**.
_Avoid_: Experience type, category

**Employment**:
An **Experience** held at an employer, whether current or historical.
_Avoid_: Job, work history

**Portfolio project**:
A self-directed **Experience**, regardless of whether its source code is public.
_Avoid_: Personal project, side project

**Source content**:
The authored English copy and datasets underlying every **Source projection**, independent of the visitor's language.
_Avoid_: Default-language data, machine data

**Page address**:
The language-invariant address facts of a page: its canonical path, **Canonical URL**, **Twin** path, and **Twin** URL.
_Avoid_: Page URL, route, link

**Experience page reference**:
A **Page address** plus the localized title and language of an **Experience** page.
_Avoid_: Experience identity, lightweight page identity

**Experience listing**:
The shared projection of an **Experience** for list surfaces: its title, canonical URL, **Twin** URL, and summary. A **Twin** lists it without an HTML citation; the **AI index** adds that citation.
_Avoid_: Entry, list item, experience entry

**Discovery entry**:
One **Static page** or **Downloadable document** as listed by **Discovery documents**, with the facts those documents need to name it.
_Avoid_: Catalogue entry, crawl entry, list item

**Downloadable document**:
A static binary file, such as a PDF resume or certificate bundle, published by the site and listed by **Discovery documents** and navigation **Surfaces**.
_Avoid_: Public document, attachment

**Page highlights**:
Rotating supporting copy displayed around a page's stable heading without altering its **Page identity**.
_Avoid_: Page title copy, rotating header

**Page read**:
One localized dataset a page loader can request: **Page highlights**, the **Experience** list, or the education list. A **Page read** may be unavailable.
_Avoid_: Data read, page dataset, loader query

**Image facts**:
The published source, format, and dimensions of an image used on a page. A **Social card** can use an image distinct from the images shown in page content.
_Avoid_: Image metadata, screenshot info

## Identity & Surfaces

**Generative-engine optimization (GEO)**:
The optimization of machine discovery, consistent **Page identity**, and citation through **Discovery documents**, **Twins**, and **Structured-data graphs**. Prefer the specific **Surface** or projection name over this scope label in code and design documents.
_Avoid_: Geographic optimization, AI SEO

**Canonical URL**:
The single stable HTML address of a page, shared across languages and cited by its **Page head**, **Twin**, sitemap, and **AI index**. A **Machine document** address, query variant, or language preference never creates another **Canonical URL**.
_Avoid_: Clean URL, page URL, retrieval URL

**Page identity**:
The canonical facts one page publishes: **Canonical URL**, title, description, and language. Images and **Social card** facts belong to the **Surface** that publishes them, not to the identity itself.
_Avoid_: Page metadata, SEO record

**Page type**:
The kind of page a **Page head** and its **Structured-data graph** describe: `overview`, `education`, `contact`, or `experience`. The first three are the **Static page** kinds.
_Avoid_: Page kind, route type, loader type

**Lead**:
The authored sentence published below a **Static page** heading in its **Twin**; distinct from rotating **Page highlights** and the page's search description.
_Avoid_: Intro, summary, subtitle

**Static page**:
One of the site's three fixed HTML pages (`/`, `/education`, `/contact`) with authored copy and a **Twin**.
_Avoid_: List page, top-level page

**Surface**:
One published representation for a consumer: **Negotiated HTML** or a **Machine document**, together with the HTTP response that carries it. A **Page head** and **Structured-data graph** are parts of Negotiated HTML, not separate **Surfaces**.
_Avoid_: Channel, output, endpoint

**Twin**:
The English-only Markdown representation of a single page. It cites the page's canonical HTML URL and is not a localized alternate.
_Avoid_: Markdown document, localized alternate

**Discovery document**:
A machine-readable English-only document (`robots.txt`, `sitemap.xml`, or **AI index**) that points crawlers and AI fetchers at other **Surfaces**. Its discovery relations never point back to the document itself.
_Avoid_: Crawl file, bot file

**Crawl policy**:
The rules that decide which public addresses crawlers may fetch and which addresses **Discovery documents** may advertise. `robots.txt` and `sitemap.xml` share one policy so they cannot disagree.
_Avoid_: Robots rules, crawl filter

**Machine document**:
A non-HTML **Surface** published for machine consumers: either a **Twin** or a **Discovery document**.
_Avoid_: machine file, bot response, raw document

**AI index**:
The concise machine-readable index (`llms.txt`) of pages, **Experiences**, and **Downloadable documents**, advertised through the site's discovery relations.
_Avoid_: AI discovery, LLM index

**Document head**:
The complete metadata, links, and **Structured-data graph** of one **Negotiated HTML** document, combining its **Root head** with its **Page head**.
_Avoid_: Merged head, SEO head

**Root head**:
The site-wide metadata and identity/discovery links shared by every **Negotiated HTML** document. Its conservative indexing defaults yield to the current **Page head**.
_Avoid_: Base head, default metadata

**Page head**:
The route-owned metadata, canonical and **Twin** links, and **Structured-data graph** published for an indexable page, or the corresponding **Unavailable fallback** or **Not-found fallback** head.
_Avoid_: Head tags, SEO head

**Social card**:
The Open Graph and Twitter summary of a page's title, description, language, and image. Its shared URL comes from the page's **Page address**, not from the card.
_Avoid_: Social metadata, card metadata, SEO image

**Structured-data graph**:
The connected JSON-LD entities that describe the site, the current page, and their relationships within its **Page head**. It is part of the HTML **Surface**, not a separate **Surface**.
_Avoid_: SEO schema, JSON-LD payload, rich-result data

**Unavailable fallback**:
A non-cacheable `noindex` 503 response or head emitted for a **Surface** when required content cannot be loaded; an HTML fallback head preserves the route's own canonical URL.
_Avoid_: Error fallback, 503 head

**Not-found fallback**:
A `noindex` 404 response or root-owned head emitted when no route or **Experience** matches, publishing neither a canonical URL nor structured data.
_Avoid_: 404 head, missing page

## Localization

**Source language**:
English, the language of **Source content** and every **Machine document**.
_Avoid_: Default language

**Fallback language**:
English, the language of **Negotiated HTML** when the visitor's preferred language is unsupported.
_Avoid_: Default language

**Localizer**:
The resolved site language and translation behavior used to produce one localized projection without reading ambient translation state.
_Avoid_: Translation, translator, locale context

**Message tree**:
A General Translation v12 dictionary value for a translatable message: a plain string when the message has no holes, or an ordered array of literal text and named hole parts such as `["role"]` when it does. English and Polish entries share one hash key and may order their parts differently.
_Avoid_: Message template, placeholder string, flat hash value

**Tagged translation**:
A translatable message authored as a tagged template (`t` for immediate UI copy or `msg` for stored or helper-owned copy) with typed `${{ ... }}` holes, so extraction registers the complete message rather than concatenated fragments.
_Avoid_: String-call translation, concatenated translation, printf string

**Source projection**:
An English-only projection of **Source content** used to build **Machine documents** independently of visitor language. It can include a **Page address**, **Page identity**, **Experience page reference**, **Experience listing**, or **Discovery entry**.
_Avoid_: Default projection, English copy

**Negotiated HTML**:
The localized HTML response whose language is negotiated from the locale cookie or `Accept-Language` and whose canonical URL stays invariant across languages.
_Avoid_: Localized route, translated URL

## Motion & transitions

**Page region**:
The site's main content area that a view transition animates as a single unit when moving between pages, always distinct from the **chrome**.
_Avoid_: main content, content region, page body

**chrome**:
The persistent site frame — the header navigation and skills rail — that stays live and unchanged while the **Page region** transitions between pages.
_Avoid_: header, shell, frame, navigation

**Skill badge**:
One tech-stack emblem displayed in the skills rail as part of the **chrome**.
_Avoid_: skill icon, skill logo, skill tile

**transition types**:
The directional labels a navigation carries that decide which animation the **Page region** plays: forward when entering an **Experience** page, backward when leaving one, and none — a plain cross-fade — for lateral moves between **Static pages**.
_Avoid_: animation type, transition name, VT type

**Shared element**:
A named part of the UI that appears on both pages of a navigation and is morphed by the browser between its two positions instead of cross-fading with the **Page region**; currently the accent halo and an **Experience**'s screenshot panel.
_Avoid_: view-transition name, transition name

**Manuscript**:
One **Experience**'s description prose read as a single passage — the complete text a **Typewriter** reveals and that every **Surface** publishes in full.
_Avoid_: full text, body copy, description block

**Paragraph**:
One sentence-aligned block of a **Manuscript** — the unit a **Typewriter** types and that a **Surface** lays out as one text block.
_Avoid_: chunk, para, slice

**Typewriter**:
The signature effect that reveals a **Manuscript** by typing its **Paragraph**s concurrently in a top-to-bottom staggered wave, each active **Paragraph** with its own cursor.
_Avoid_: typing animation, type effect, chunk typewriter
