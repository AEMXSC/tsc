# Tractor Supply (TSC) on AEM Edge Delivery

A demo: Tractor Supply's AEM-owned pages (the homepage and the `/tsc/cms` content pages) rebuilt on
Edge Delivery Services and authored in Experience Workspace. Same pages, same words, same look as
tractorsupply.com; only the platform changes. Commerce, search and product pages stay on the real site.

It is also where several SC demo tools live: homepage cohorts, a promotion control center, a commerce
mock, Brand Visibility planning and AEM Content Fragments in Experience Workspace.

| | |
|---|---|
| Live | https://main--tsc--aemxsc.aem.live/ |
| Preview | https://main--tsc--aemxsc.aem.page/ |
| Content | Experience Workspace, `aemxsc/tsc` |
| Not indexed | Every page is `noindex`; this is a demo, not affiliated content |

![The homepage on Edge Delivery](docs/img/readme/homepage.png)

## What's in it

| Feature | Try it | Code |
|---|---|---|
| [Site replica](#site-replica) | [Homepage](https://main--tsc--aemxsc.aem.live/) | `blocks/`, `styles/`, `stardust/` |
| [Homepage cohorts](#homepage-cohorts) | [`/new?demo`](https://main--tsc--aemxsc.aem.live/new?demo), [gallery](https://main--tsc--aemxsc.aem.live/tools/cohorts/gallery.html) | `scripts/cohort*.js`, `tools/cohorts/`, `cohorts/` |
| [Promotion control center](#promotion-control-center) | [Promotions](https://main--tsc--aemxsc.aem.live/tools/promotions/index.html) | `tools/promotions/` |
| [Commerce mock and panel](#commerce-mock-and-panel) | [Commerce panel](https://main--tsc--aemxsc.aem.live/tools/commerce/index.html) | `workers/commerce/`, `tools/commerce/`, `blocks/product-carousel/` |
| [Brand Visibility](#brand-visibility) | [Brand Visibility panel](https://main--tsc--aemxsc.aem.live/tools/brand-visibility/index.html) | `tools/brand-visibility/`, `brand-visibility/` |
| [Content Fragments](#content-fragments-in-experience-workspace) | Experience Workspace, signed in | `tools/content-fragments/`, `scripts/cf-*.js`, `blocks/cf-card/` |
| [Personal AI agents](#personal-ai-agents) | [`/new?agent=chatgpt-agent`](https://main--tsc--aemxsc.aem.live/new?agent=chatgpt-agent) | `scripts/cohorts.js`, `scripts/cohort-rules.js` |

The tools are Experience Workspace panels. Opened standalone, they show the published page and save
nothing; open them from the editor to work on a page.

## Site replica

The homepage and content pages were rebuilt from tractorsupply.com with
[stardust](https://github.com/adobe/skills) (same-design migration). They were checked against the
live site with a pixel diff: 7.03% difference at 1440 px.

What a crawler without JavaScript gets from the homepage, which is how most AI bots read it
([stardust/audit/before-after.md](stardust/audit/before-after.md)):

| Served HTML | tractorsupply.com (Next.js) | This replica (EDS) |
|---|---|---|
| Words in the main content | 18 | 1,066 |
| `<h1>` | 0 | 1 |
| Document size | 1,311 KB | 56 KB |
| `<script>` elements | 104 | 2 |
| Lighthouse performance, mobile | not run | 100 |

The tractorsupply.com figures were captured on 2026-11-20 and the replica's on 2026-11-21.

Content pages: [credit](https://main--tsc--aemxsc.aem.live/cms/credit),
[holiday](https://main--tsc--aemxsc.aem.live/cms/holiday),
[Hometown Heroes](https://main--tsc--aemxsc.aem.live/cms/hometownheroes) and more under `/cms/`.

## Homepage cohorts

The homepage gives each kind of visitor a first view that fits why they came: paid search, email,
social, a weather site, Neighbor's Club members, cardmembers, four personas, returning visitors,
phones and personal AI agents. It runs as a 90/10 experiment, so every cohort is measured against a
holdout that sees the untouched homepage.

- **The rules** come from TSC's Optel data (2 Nov – 2 Dec 2026) and live in
  [scripts/cohort-rules.js](scripts/cohort-rules.js). The same file sizes the cohorts, serves them
  and measures them.
- **The cohort page** is `/new`: the homepage unchanged, plus one section per cohort. Section
  Metadata decides who sees what, so authors control it in Experience Workspace.
- **Demo mode:** `/new?demo` adds a presenter dock. **Visitor** switches between scenarios, and
  **Explain sections** labels each section with who sees it and the Optel finding behind it. Force a
  cohort with `?cohort=<rule id>`, for example
  [`/new?demo&insights&cohort=weather`](https://main--tsc--aemxsc.aem.live/new?demo&insights&cohort=weather).

![A weather-site visitor gets a storm-prep hero; Explain sections shows why](docs/img/readme/cohorts-hero.png)

The **cohort gallery** shows every experience side by side, where the traffic comes from (Sankey) and
how each cohort performs against its holdout.

![Cohort gallery: every experience side by side](docs/img/readme/cohort-gallery.png)

![Cohort data: entry source to device to rule to experience](docs/img/readme/cohort-data.png)

In the editor, the **Cohorts panel** lists which sections each group gets on the page being edited.

<img src="docs/img/readme/cohorts-panel.png" alt="Cohorts panel in Experience Workspace" width="360">

The engine and skill come from `keepthebyte/aem-optel-clients` (`homepage-cohorts`).

## Promotion control center

Commerce promotions and the content that depends on them, on one timeline. It finds the dated copy on
pages ("Ends November 29", "12/1/26 – 12/24/26") and flags what is wrong at any moment: a page still
advertising a deal that has ended, or a page edited since its preview. Pick a time with **Check the
site at**, or click a moment on the timeline. **Check the live site** re-reads the published pages.

![Promotion control center](docs/img/readme/promotions.png)

## Commerce mock and panel

`workers/commerce/` is a Cloudflare Worker that stands in for TSC's HCL Commerce: products, prices and
promotions, with demo state kept in a Durable Object
(`https://tsc-commerce.compass-xsc.workers.dev`). The **Commerce panel** lets an author search the
catalogue and add a product to the selected product carousel. The carousel then renders it with
today's price.

<img src="docs/img/readme/commerce.png" alt="Commerce panel: the catalogue with deals" width="360">

## Brand Visibility

The Brand Visibility panel, adapted from `keepthebyte/aem-optel-clients`, with TSC data. It maps each
topic by demand (prompts a month) and by how often the brand is named against the leader, then sorts
topics into **Claim**, **Defend** or **Win**. Authors pick Focus, Watch or Skip per topic, and
**Plan** turns those picks into page changes. Choices save to Experience Workspace when the panel is
opened from the editor. The data, with its sources and dates, is in
[brand-visibility/brand-visibility.json](brand-visibility/brand-visibility.json).

![Brand Visibility: decide which topics to claim, defend or win](docs/img/readme/brand-visibility.png)

## Content Fragments in Experience Workspace

AEM Content Fragments (from `/conf/tsc` on AEM Cloud Service), placed and edited from Experience
Workspace. It is vendored from [AEMXSC/da-content-fragments](https://github.com/AEMXSC/da-content-fragments).
The panel's Content Advisor places a fragment as its own section, and edits preview live in the page.
The fragment's text is written into the page itself, so crawlers and agents read it without
JavaScript. Needs an Experience Workspace sign-in.

## Personal AI agents

Personal AI agents (ChatGPT agent, Claude, Google, Manus, Meta) get their own experience on the
cohort page: the task as plain links and facts in the first screen, with nothing that moves. Some
agents browse as ordinary Chrome and don't identify themselves. For those, the page asks an "agent
front door" Worker before choosing, with an 800 ms cap. Try
[`/new?agent=chatgpt-agent`](https://main--tsc--aemxsc.aem.live/new?agent=chatgpt-agent).

## What crawlers and AI agents see

Authored content is in the served HTML: headings, heroes, banners, cohort sections and Content
Fragment text. The homepage serves 1,080 words in `<main>` without JavaScript (checked 2026-12-18).

Two things are not in the served HTML yet:

- **Product names in the carousels.** They are filled after page load from `/data/products.json` and
  the commerce Worker. This is the same pattern as any "list loaded from JSON" block. The fix is the
  one the Content Fragments panel already uses: write the key fields (name, price, link) into the
  page when it is authored, and let the block enhance them.
- **Header and footer links.** They load as fragments.

## Develop

```sh
npm ci
npm run lint
npx -y @adobe/aem-cli up --no-open   # http://localhost:3000
```

- Rules for code and agents: [AGENTS.md](AGENTS.md). No build step, no runtime dependencies,
  PageSpeed 100, and never edit `scripts/aem.js`.
- Design: [DESIGN.md](DESIGN.md), [PRODUCT.md](PRODUCT.md).
- Merging `main` ships code. Content publishes separately from Experience Workspace.
- **Demo safety:** don't preview, publish or overwrite content on `aemxsc/tsc` without the owner's
  OK. Never commit tokens or domain keys.

Built on `aemdemos/ise-boilerplate` (Universal Editor models in `ue/`, feature flags in
`scripts/feature-flags/`). Its docs are in [docs/](docs/).
