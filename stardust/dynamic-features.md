<!-- stardust:provenance writtenBy=stardust:replica (dynamics triage, curated) writtenAt=2026-11-21 readArtifacts="stardust/current/pages/index.html, stardust/current/_crawl-log.json" -->
# Dynamic features: triage

Named deviation D2: `dynamics-detect.mjs` probes network behaviour on the source, and our source is a
static snapshot with scripts stripped (direction.md D1), so it cannot observe XHR. This table is
curated from the captured DOM markers (`data-aem-item`, `data-cnstrc-*`, product-card markup) and from
the earlier live-session research (DevTools network log of tractorsupply.com, 2026-11-20).

Dispositions: **content** (authored in DA, static), **captured-state** (replicated as captured, labelled,
restore at delivery from the named runtime), **link-out** (stays on tractorsupply.com), **decided-out**.

| # | Feature | Where | Runtime on tractorsupply.com | Disposition (interim tier) | Later tier |
|---|---|---|---|---|---|
| 1 | Hero zone, promo banners, popular categories, pet brands, store services, legal disclaimers | home `herozone`, `promotionalbannerzon*`, `popularcategories`, `popularbrands`, `storeservices`, `legaldisclaimer*` | AEM CFs/XFs rendered client-side by the Next homepage zone | **content**: EDS blocks authored in DA; shared promos can read `/conf/tsc` CFs | Cohort variants per section (homepage-cohorts) |
| 2 | Product carousels: Top Sellers, Shop Items On Sale, Recommended for You | `targetcontainer`, `targetcontainer2`, `targetcontainer_778767391` | Adobe Target + HCL product API | **captured-state**: product cards as captured, links to PDPs on tractorsupply.com | `product-recs` block calling Target/HCL (plain JS, lazy) |
| 3 | Category carousels inside Target containers ("Ready for what the day brings", "Great deals on gifts", "Spoil your pets for less") | `targetcontainer_9363*` | Target offer of AEM content | **content** (tiles are authored imagery + links) | Target or cohort slot |
| 4 | Trending in Franklin | `trendinglocally` | store-scoped recs (store cookie) | **captured-state** (capturing session's store) | store-aware recs |
| 5 | Retail media banner ("Sponsored") | `retailmediabanner` | ad server | **captured-state** image + link | ad slot (delayed.js) |
| 6 | Neighbor's Club banner | `dynamicncbanner` | sign-in state | **captured-state** (guest) | signed-in variant via cohort rule `member` |
| 7 | Personalized bar | `personalizedbar` | sign-in state | captured empty → **omitted** (0px in capture) | cohort slot |
| 8 | Header search + autosuggest | header, `data-cnstrc-*` | Constructor | **link-out**: form submits to `https://www.tractorsupply.com/tsc/search/<q>`; no autosuggest | Constructor JS client in a plain-JS header block |
| 9 | Store selector, Deliver to, Sign in, Cart | header | HCL + store cookies | **captured-state** labels, **link-out** targets | header island (shared React header) or plain JS |
| 10 | Ask ScoutAI | header button | TSC AI assistant | **link-out** (opens tractorsupply.com) | embed script in delayed phase |
| 11 | Footer email signup | footer `#footerSignup` | ESP form | **captured-state** form, submit disabled with a note | EDS form to their ESP |
| 12 | Qualtrics feedback tab | `#QSIFeedbackButton` | Qualtrics tag | **decided-out** for the demo host (martech; no tags on aem.page) | delayed.js |
| 13 | Digital flyer body | `/tsc/cms/digital-flyer` | third-party weekly-ad embed | **decided-out**: widget did not render in the capture, page left out of archetypes | embed block with the vendor's script |
