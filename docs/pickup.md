# Pick up here

For a coding agent or engineer taking over mid-stream (Claude Code, GitHub Copilot, Antigravity,
Cursor…). Read [AGENTS.md](../AGENTS.md) first for the repo's rules (Edge Delivery, no build step,
no runtime dependencies, lint and PageSpeed requirements). This page is a snapshot taken from the
git history on 2026-12-11. It records what is verifiable; **the open items are the owner's to
fill in**, because they are not written down anywhere else. Update or delete it when it goes stale.

## What this repo is

The Tractor Supply (TSC) demo on AEM Edge Delivery, content authored in Experience Workspace (DA).
Same pages, same words, same look as tractorsupply.com's campaign and editorial pages; commerce,
search and product pages stay on the real site ([PRODUCT.md](../PRODUCT.md), [DESIGN.md](../DESIGN.md)).
It is also the carrier for several SC demo tools.

- Repo `AEMXSC/tsc`. Preview `https://main--tsc--aemxsc.aem.page/`, live `https://main--tsc--aemxsc.aem.live/`
  (both answer 200). Merging `main` ships code; content publishes separately.
- Authoring guides: [docs/AUTHOR-GUIDE.md](AUTHOR-GUIDE.md), [ADMIN-GUIDE.md](ADMIN-GUIDE.md), [DEVELOPER-GUIDE.md](DEVELOPER-GUIDE.md).

## What is in it (from the code and `git log`)

| Area | Where | Last change |
|---|---|---|
| Promotion control center (PCC), with a live check that warns when a page was edited since its preview | `tools/promotions/` | 2026-12-06 |
| HCL commerce mock, Commerce panel, product carousels picked from it | `tools/commerce/`, `workers/commerce/`, `blocks/product-carousel` | 2026-12-06 |
| Cohorts: homepage and cohort pages sized on Optel data (2 Nov to 2 Dec 2026), persona cohorts, holdout, Sankey | `cohorts/`, `tools/cohorts/` | 2026-12-02 |
| Brand Visibility: job against the leader, strategy tiers, readable map | `brand-visibility/`, `tools/brand-visibility/` | 2026-12-03 |
| Recognising personal agents that don't sign page loads, via the agent front door lookup | `scripts/` (see `git show fd0d260`) | 2026-12-02 |
| Layout: header, footer, content pages cap at 1440px and centre on wide screens | `blocks/header`, `blocks/footer`, `styles/` | 2026-12-06 |

## Branches

- `main`: the work above. Clean working tree at the time of writing, no open PRs.
- `origin/bv-advisor`: 4 commits not on `main` (the Brand Visibility Advisor demo, from
  `keepthebyte/aem-optel-clients#56`, AI answer citations per page). A demo branch, last commit
  2026-12-01. Merge it or drop it: the owner's call.
- `agent-lookup`: nothing ahead of `main`.

## Open items

Not recorded anywhere I can read. Ask the owner before assuming any of these, and write the answers here:

1. What is the next demo or customer conversation this site is for, and by when?
2. Which of the tools above (PCC, commerce, cohorts, brand visibility) is the one to demo, and what is unfinished in it?
3. Whether `bv-advisor` should land on `main`.
4. Whether the generic boilerplate README should be replaced with this site's own.
   It still says "Your Project's Title" and points at `ise-boilerplate`.

## Rules that are not obvious from the code

- Follow [AGENTS.md](../AGENTS.md): `npm run lint` passes before every commit; PRs need a
  before and after `aem.page` URL; PageSpeed 100; never edit `scripts/aem.js`; no build step.
- **Demo safety.** Don't preview, publish, delete or overwrite content on `aemxsc/tsc` without the
  owner's say-so. Dry run first, show it, then apply. Keep a copy of anything you overwrite.
- **Tokens.** Never print, log or commit one. Writes to DA and AEM's admin API need both
  `Authorization` and `x-content-source-authorization`; `npx github:adobe-rnd/da-auth-helper token`
  signs in and saves `~/.aem/da-token.json`, which expires within hours.
- Say "Experience Workspace" in docs and to people; URLs and APIs keep `da`.
- Surgical changes: touch only what the task needs, match the surrounding style. Branch off `main`,
  conventional commits, a PR per change. Commit and push only when the owner asks.
