<!-- stardust:provenance writtenBy=stardust:replica writtenAt=2026-11-21 input="replica of tractorsupply.com AEM-owned pages" -->
# Direction: preserve (replica)

Flow: **replica**. The design is kept; the target spec is the captured current state. There is no
redesign, and no `stardust direct` run. Phase 2 promotion details are appended below when it runs.

## Named deviations

### D1. Local source snapshot replaces the live origin (2026-11-21)

- **Replaces:** live navigation to `https://www.tractorsupply.com` in `extract` (crawl.mjs,
  style-census, cap-probe) and in every Phase 4 gate (`gate.sh` LIVE side).
- **Why:** Akamai Bot Manager answers automated browsers with 403 / "Access Denied". Policy for
  this project: no bot-protection evasion (no `STARDUST_STEALTH`, no headed stealth fallback).
- **Instead:** a person captured each page in their own browser with `stardust/capture-page.js`
  (scrolls to load lazy content, inlines every stylesheet's live CSSOM rules including the React
  header's runtime Emotion CSS, strips scripts, absolutizes URLs). The files live under
  `stardust/source/<path>/index.html` (git-ignored: customer assets, local only) and are served at
  `http://127.0.0.1:8792/<path>/` with `npx http-server stardust/source -p 8792 -c-1`.
- **Effect on measurements:** the gate measures against a frozen snapshot (captured 2026-11-21
  03:50–03:53 local time), not against today's live page. Promos that change on the live site do not
  move the gate. Captured state includes the capturing session's store ("Grassland (Franklin) TN")
  and ZIP; these are hydration states, replicated as captured per the replica rules.
- **Re-capture:** re-run `capture-page.js` on the page and replace its `index.html`.

## Preserve record (2026-11-21)

Mode: PRESERVE. The target spec is the captured current state of https://www.tractorsupply.com
(local snapshot, D1). Synthesized (bounded-single): current/pages/*.json + style census + cap-probe
→ PRODUCT.md · DESIGN.md · DESIGN.json. Permitted deltas: ONLY the entries of
stardust/replica/inconsistency-register.md (empty, so this is a pure replica).
Fidelity: ia verbatim · design verbatim · content verbatim.

### D2. Dynamics triage curated, not probed

`dynamics-detect.mjs` observes network behaviour; the snapshot source has no scripts, so the triage in
`stardust/dynamic-features.md` is curated from captured DOM markers plus the 2026-11-20 live-session
network research.

### Scope

Archetypes: `index` (homepage, landing) and `tsc-cms-credit` (content page). Siblings of the content
archetype: holiday, hometownheroes, vendor-center. `digital-flyer` is out (third-party embed, D2 row 13).
