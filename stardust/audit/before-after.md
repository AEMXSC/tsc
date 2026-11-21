<!-- stardust:provenance writtenBy=stardust:replica (step 5 audit) writtenAt=2026-11-21 -->
# Homepage: tractorsupply.com today vs the EDS replica

Same design (pixel gate at 1440: 7.03% difference, height within 7 px), same content, new platform.

## What a crawler without JavaScript gets (most AI bots)

| Served HTML | tractorsupply.com (Next.js) | EDS replica |
|---|---|---|
| Words in the main content | 18 | 1,066 |
| `<h1>` | 0 | 1 |
| `<h2>` / `<h3>` | 5 / 7 | 13 / 5 |
| Document size | 1,311 KB (706 KB of it inline script) | 56 KB |
| `<script>` elements | 104 | 2 |
| Images with alt text | 28 / 28 | 35 / 35 |
| JSON-LD | none | none (to add) |

Sources: tractorsupply.com server response captured 2026-11-20; `https://main--tsc--aemxsc.aem.live/`
fetched 2026-11-21. Script: `stardust/.work/served-audit.mjs` (cheerio over the served HTML).

Not yet in either served HTML: product names in the recommendation carousels (client-rendered on
both; on EDS they read the `/data/products.json` sheet). The EDS header and footer load as
fragments, so their links are not in the served document either.

## Lighthouse, mobile (lab)

| Category | EDS replica | tractorsupply.com |
|---|---|---|
| Performance | 100 (LCP 1.4 s, TBT 0 ms, CLS 0) | run in pagespeed.web.dev (see note) |
| Accessibility | 93 | |
| Best practices | 100 | |
| SEO | 61: the demo page is `noindex` on purpose (`is-crawlable`); real gaps `link-text`, `heading-order` | |

Note: the PageSpeed Insights API refuses keyless calls (429), and a local Lighthouse run on
tractorsupply.com hits Akamai Bot Manager. Run https://pagespeed.web.dev/ for the live site from a
browser to fill the right-hand column, field data (CrUX) included.

## Personalization (cohorts)

The EDS homepage runs Cedric's cohort engine natively: `/new` holds the homepage unchanged plus one
hero-slot section per cohort (paid search, email, social, weather, member, TSC cardmember, returning, mobile,
personal AI agent), seeded from the `/conf/tsc` Content Fragment variations. `verify.js` proves the
default view is identical to the homepage. Shares are modelled from tractorsupply.com content-page
Optel data and kept local until TSC clears publishing them.

## Open items

- JSON-LD (Organization, WebSite with SearchAction, Store) and product names server-rendered.
- 360 px gate and the content-diff residuals of the homepage prototype (logged debt).
- Content pages (credit, holiday, hometownheroes, vendor-center): next.

## Content pages (2026-11-21)

Live: `/cms/credit`, `/cms/holiday`, `/cms/hometownheroes`,
`/cms/policies-information/vendor-information/vendor-center` on `main--tsc--aemxsc.aem.live` (DA `aemxsc/tsc/cms/`; the old `/tsc/cms/...` paths 301 to these via `redirects.json`).
These pages are already server-rendered AEM Sites pages on tractorsupply.com, so the gain is
authoring and performance, not crawlability.

| Page | Pixel diff at 1440 (bar 10%) | Height Δ | AI readability (code) |
|---|---|---|---|
| credit (archetype) | 13.6% | 9 px | 100% |
| holiday | 54% (first pass) | 590 px | 100% (strict 61%: Target product lists) |
| hometownheroes | 30% (first pass) | 305 px | 100% |
| vendor-center | 41% (first pass) | 155 px | 100% |

Internal links between migrated pages, nav and footer now stay on the new origin (18 localized).
