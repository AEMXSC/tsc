---
_provenance:
  writtenBy: stardust:replica
  mode: bounded-single
  synthesizedFrom:
    - stardust/current/pages/*.json
    - stardust/current/_computed-styles.json (aggregate, 6 pages x 1440/360)
    - stardust/current/DESIGN.json extensions.breakpoints (cap-probe)
colors:
  brand: "#a02817"
  brand-deep: "#922415"
  promo-red: "#b5121b"
  accent-red: "#da3832"
  ink: "#222222"
  black: "#000000"
  surface: "#ffffff"
  cream: "#f9f6f2"
  line: "#cccccc"
  muted: "#68615a"
  forest: "#2f5a2f"
  olive: "#576446"
  link: "#004aad"
typography:
  heading: { family: "Zilla Slab", fallback: "Georgia, serif" }
  body: { family: "Roboto", fallback: "Arial, sans-serif" }
  h1: { size: 48px, weight: 900 }
  h2: { size: 24px, weight: 700 }
  h3: { size: 24px, weight: 700 }
  body-size: 14px
rounded:
  card: 10px
  pill: 100px
spacing:
  container-max: 1440px
components:
  button-pill: { radius: 100px, background: brand, color: surface, weight: 700 }
---

# Design (target = current state)

Replica target for tractorsupply.com, synthesized from the capture (bounded branch); nothing here is
a design decision. Values trace to `stardust/current/_computed-styles.json` and the cap-probe model in
`DESIGN.json`.

- **Palette.** Brand red `#a02817` (most-used non-neutral, 1,340 elements) on white and cream
  `#f9f6f2` surfaces; ink `#222222`. Seasonal greens (`#2f5a2f`, `#576446`) come from campaign
  content, not chrome.
- **Type.** Zilla Slab for headings (174 heading uses), Roboto for body and controls (542 uses).
  Body text sits at 14px; the h2/h3 level is 24px bold.
- **Shape.** 10px card radius (largest area), 100px pill for buttons and the ScoutAI trigger.
- **Layout.** One 1440px shell (`#app-container-id` on home, `.container--wcs` on content pages),
  13 full-bleed and 8 capped modules on the homepage. The hero is the AEM `TscHeroZone` grid
  "1Main2Third" (main tile capped at 933px).
- **Imagery.** Campaign heroes are images with the copy baked in (alt text carries the words);
  replicated as captured.
