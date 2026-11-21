/*
 * build-content.mjs: writes the DA documents for the homepage replica from the capture JSON.
 *   content/index.html   homepage (sections + blocks; body fragment, DA Source API shape)
 *   content/nav.html     header fragment        content/footer.html  footer fragment
 *   content/data/products.json  captured-state product carousels (multi-sheet), read by product-carousel
 * Strings, hrefs and alts are verbatim from the capture; images point at the DA media ledger.
 * Run: node stardust/replica/tools/build-content.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { esc, items, href, cards, skel, LIVE, ROOT } from './build-home.mjs';

const media = JSON.parse(fs.readFileSync(path.join(ROOT, 'stardust/deploy/media-ledger.json'), 'utf8'));
const mediaUrl = (file) => {
  const hit = media[`media/home/${file}`];
  if (!hit || hit.status !== 'uploaded') throw new Error(`media not uploaded: ${file}`);
  return hit.contentUrl;
};
const brands = JSON.parse(fs.readFileSync(path.join(ROOT, 'stardust/replica/capture/home-card-brands.json'), 'utf8')).brands;
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const pic = (file, alt) => `<picture><img src="${mediaUrl(file)}" alt="${esc(alt)}"></picture>`;
const block = (name, rows) => `<div class="${name}">${rows.map((r) => `<div>${r.map((c) => `<div>${c}</div>`).join('')}</div>`).join('')}</div>`;
const section = (...parts) => `<div>${parts.join('')}</div>`;
const meta = (style) => block('section-metadata', [['Style', style]]);
const link = (h) => `<a href="${esc(href(h))}">${esc(href(h))}</a>`;

// image file for a captured src: DM / imagedelivery / Scene7 names were normalized at harvest
const MEDIA = JSON.parse(fs.readFileSync(path.join(ROOT, 'stardust/current/assets/media/home-manifest.json'), 'utf8'));
const DM = {
  'dm-aid--adccba82': 'fw46-110926-tsc-hp-hero1a-d-v5.webp',
  'dm-aid--418dc8a4': '111326-tsc-hp-hero3-hunting-d-v1.webp',
  'dm-aid--91a8e876': 'fw46-110926-tsc-hp-banner-selfreliance-d-v1.webp',
  'dm-aid--42a58341': 'fw46-110926-tsc-hp-banner-valuemodule-fullwidth-toys-d-v3.webp',
  'dm-aid--fd1b3e9e': 'fw46-110926-tsc-hp-banner-halfwidth-blackfridaydeals-d-v2.webp',
  'dm-aid--f6e697f7': 'fw46-110926-tsc-hp-banner-halfwidth-ncfinance-d-v1.webp',
  'dm-aid--53ee5530': 'fw46-110926-tsc-hp-banner-valuemodule-fullwidth-muttnation-d-v2.webp',
  'dm-aid--36063787': 'fw42-101325-tsc-hp-dynamiccomponent-petrx-v1.webp',
  'd9d478c0-0cd9': 'skil-power-scrubber-sponsored.jpg',
  '4335620c-b787': 'skil-power-tools-sponsored.jpg',
  'Banner-FreeDelivery-D': 'fw45-110226-tsc-hp-banner-freedelivery-d-v1.webp',
  'Nonmember%20Desktop': 'nonmember-desktop.webp',
};
const fileFor = (i) => {
  const k = Object.keys(DM).find((x) => i.src.includes(x));
  if (k) return DM[k];
  const m = MEDIA.find((x) => x.alt === i.alt && x.src === 'data-uri');
  if (m) return m.file.includes('retriever') ? 'popularbrands-retriever.png' : m.file.replace(/\.bin$/, '.svg');
  throw new Error(`no media for ${i.alt} ${i.src.slice(0, 60)}`);
};

export { mediaUrl, brands, slug, pic, block, section, meta, link, fileFor, esc, items, href, cards, skel, LIVE, ROOT };
