<!-- stardust:provenance writtenBy=stardust:replica writtenAt=2026-11-21 input="migrate TSC AEM-owned pages to EDS, keep design" -->
# Journal: Tractor Supply replica (AEMXSC/tsc)

## Setup: repo, site config, source capture (2026-11-21)

**Ask.** Re-platform the pages Tractor Supply already authors in AEM (homepage zone and content
pages) to Edge Delivery Services with Experience Workspace, keeping the current design. Commerce
(HCL PDP/PLP/cart) and Constructor search stay on tractorsupply.com. Then wire the homepage to the
cohort engine (`keepthebyte/aem-optel-clients` homepage-cohorts) and audit before/after.

**Flow.** `replica` (keep design). No `prepare-migration` step in this flow.

**Done.**
- `AEMXSC/tsc` created from `aemdemos/ise-boilerplate` (public), Code Sync connected,
  `aemxsc/tsc` site config created (DA content source, `*@adobe.com` author/publish).
- Cedric's repo pulled to `ed27d0f` (gallery Cohort data and Outcome tabs; engine unchanged).

**Blocked, and how it was resolved.** tractorsupply.com is behind Akamai Bot Manager. The
stardust crawler, run with `STARDUST_STEALTH=0` (no automation-signal spoofing), got HTTP 403 on
the entry page, and a DevTools-driven Chrome got "Access Denied". By policy we do not escalate to
stealth or headed evasion. Instead the pages were captured by a person in their own browser with
`stardust/capture-page.js` (inlines the live CSSOM, so TSC's runtime-styled React header survives;
Ctrl+S "Webpage, Complete" lost it). The captures are served locally and stand in for the live
site for extract and every fidelity gate. Named deviation in `direction.md`.

**Pages in scope (6).** `/`, `/tsc/cms/credit`, `/tsc/cms/holiday`, `/tsc/cms/hometownheroes`,
`/tsc/cms/digital-flyer`, `/tsc/cms/policies-information/vendor-information/vendor-center`.

**Open.** A `/tsc/services/*` page (petvet) for the services template; header/footer strategy
(EDS blocks vs. the shared React header) for pages that link back into HCL.

## extract — 6 pages from the local snapshot (2026-11-21)

crawl.mjs against `http://127.0.0.1:8792` captured 6/6 pages (renderedBy playwright, waitMode medium,
HTTP 200). Vision check: 5 ok; `digital-flyer` suspect (the third-party weekly-ad body did not render).
No record carries a hero headline: TSC heroes are images with the copy in the alt text. Style census at
1440 and 360; cap-probe: one 1440px shell on every page.

## preserve-direction — bounded-single spec, empty register (2026-11-21)

PRODUCT.md, DESIGN.md and DESIGN.json synthesized from the capture and the census (Zilla Slab + Roboto,
brand red #a02817, 10px cards, 100px pills, 1440 shell). The inconsistency register is empty, so this is a pure
replica. Dynamics triaged by hand (D2): homepage AEM sections become content blocks; Target/HCL product
carousels, trending-locally and retail media are captured-state; search, cart, store and sign-in link out.

## recreate — homepage prototype, generator-built from the capture (2026-11-21)

`stardust/replica/tools/build-home.mjs` (+ `home-sections.mjs`, `home-lower.mjs`) renders
`stardust/prototypes/index-proposed.html` from the capture JSON: verbatim strings and hrefs, clean
markup, CSS lifted from computed styles. Named deviation: the authoring generator and `pos-diff.mjs`
(text-anchored position diff; `anchor.mjs` sees only the footer because TSC sections are not landmarks).

## source-fidelity-gate — 1440 pixel pass, content parity logged as debt (2026-11-21)

Prototype: 21.1% → 15.1% → 8.19% pixel, height +2px. Content-diff 278 red (button vs link CTAs,
card heading split, responsive footer duplicates, hidden carousel icons); 360 gate not run.
Owner decision: take the desktop-passed prototype to EDS now, come back for parity and mobile.

## handoff — homepage live on EDS (2026-11-21)

Blocks: benefits, hero-zone, tiles, banner, product-carousel, promo-card, store-services; header and
footer from authored /nav and /footer. 35 editorial images rehosted to DA media (8 Dynamic Media
images read from the browser's network log of the snapshot render: the DM path is Akamai-protected
for direct fetches). Product carousels read `/data/products.json` (captured-state sheet; Target/HCL
later). Published-origin gate at 1440: **7.03% pixel, height Δ7px: PASS**. AI readability code 100%
(product-carousel excluded as runtime data; strict 51%). Live: https://main--tsc--aemxsc.aem.live/

## cohorts — POC on /new (2026-11-21)

Rules (`scripts/cohort-rules.js`) sized with Cedric's `size.js` (aem-optel-clients @ ed27d0f) on
24,472 Optel bundles of tractorsupply.com content pages (the Next.js homepage sends no Optel data),
so every share is modelled. Engine, cohort panel, preview and the AEM Experimentation plugin 2.0.0
installed and wired. `/new` = unchanged homepage + 8 hero-slot cohort sections seeded from the
/conf/tsc CF variations and per-cohort cards (tile images rehosted to DA). `verify.js`: ok (22 of 22
sections). Not promoted: the homepage experiment rows wait for the owner's go-ahead.
Privacy fix: Optel aggregates removed from the public repo and from serving; Insights carry no
figures. History still holds commit 0bfffb4 (owner to decide on a history rewrite).

## content pages — four pages on EDS (2026-11-21)

Two source families: TSC's LOB embed framework (credit, holiday) and AEM Core Components
(hometownheroes, vendor-center). One extractor (`stardust/replica/tools/extract-rows.js`, run in the
browser on the snapshot) reduces both to panels → rows → columns → items; one builder
(`content-pages.mjs` + `render-content-pages.mjs`) maps them onto `lob-grid` (cols-1..6, hero, red,
card, beige), `banner`, `accordion` (offer details), `product-carousel` (holiday's Target lists →
`/data/holiday-products.json`) and panel section styles (cream, dark, green, peach, teal). 57 images
rehosted to DA (45 Scene7, 12 AEM Core Image renditions read from the snapshot's network log).
Where the source has no `<h1>` the first heading is authored as `<h1>` (same look). Credit archetype
gate at 1440: 49.5% → 31.1% → 24.0% → 13.6% pixel, height 9 px. AI readability code 100% on all four.
Named deviation: the extractor/builder pair replaces the replica prototype step for these pages
(sibling-tier delivery without per-page prototypes), under the owner's "EDS now, parity later" call.
Content pages published live. Gate at 1440: credit 13.6% (Δh 9px); siblings after one or two fix
rounds: holiday 54%, hometownheroes 30%, vendor-center 41%: logged as debt with the homepage's
360/parity items. 18 internal links localized; /new re-verified (22 of 22 sections).

## cohorts — experiment live on the homepage (2026-11-21)

Owner go-ahead. `/new` published (noindex, canonical /), then the homepage published with
`Experiment: homepage-cohorts`, `Experiment Variants: /new`, `Experiment Split: 90`,
`Experiment Status: Active` (rows added only in `homeDoc()`, so `/new` never carries them).
Checked on aem.live: `?experiment=homepage-cohorts/control` serves the original (22 sections,
cohort none, plugin split 0.1 control); `challenger-1&cohort=paid-search` keeps the URL at / and
shows the paid-search hero. verify.js (live control vs live /new): ok. /new Lighthouse mobile 100,
LCP 1.7 s vs 1.4 s on / (challenger also fetches /new). Rollback: set `Experiment Status` to off
on the homepage metadata and publish; code changes last.

## 2026-11-21: content pages moved to /cms

DA path `aemxsc/tsc/tsc/cms/...` read as a double "tsc". Pages now live at `/cms/<page>` (DA
`aemxsc/tsc/cms/`), generator writes `content/cms/...`, `stardust/redirects.tsv` maps the TSC
paths for `localize-links --redirects` (18 links), and a DA `redirects.json` 301s the old
`/tsc/cms/...` URLs. Old documents unpublished and deleted. Cohort rules keep tractorsupply.com's
own paths (Optel keys).

## 2026-11-21: cardmember cohort, data-checked insights

New rule `cardholder` (after member, before returning): top on-device interest is the credit center;
sized from views that open Citi card servicing (`model.click`). Member model now uses TSC's own
sign-in controls (/tsc/auth, profile button, account, orders, points). Re-sized on the same 30-day
content-page bundles: member 0.1% → 1.4%, cardholder 3.5%, returning 0.9% → 0.4%, none 38.3% →
34.1%; campaign and device shares unchanged. Cardmember hero authored in DA (copy verbatim from
/tsc/cms/credit), no CF variation yet. Insights carry measured known-customer evidence
(stardust/.work/known-customers.js): 18% of views, 45% returning devices where the banner applies.
