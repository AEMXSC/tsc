/*
 * build-home.mjs: renders stardust/prototypes/index-proposed.html (replica archetype, homepage).
 *
 * Recreation, not copying: every string, href and image URL comes verbatim from the capture JSON
 * in stardust/replica/capture/ (taken from the source snapshot, direction.md D1); the markup and
 * CSS are authored clean. Geometry and styles come from the computed-style captures there.
 * Run: node stardust/replica/tools/build-home.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '../../..');
const CAP = path.join(ROOT, 'stardust/replica/capture');
const read = (f) => JSON.parse(fs.readFileSync(path.join(CAP, f), 'utf8'));
const skel = read('home-skeleton.json');
const byX = (list) => [...list].sort((a, b) => (a.box[2] ? a.box[0] : 1e6) - (b.box[2] ? b.box[0] : 1e6));
const rawCards = read('home-cards.json');
const cards = Object.fromEntries(Object.entries(rawCards).map(([k, v]) => [k, { ...v, cards: k === 'targetcontainer_778767391' ? [...byX(v.cards.slice(0, v.cards.length / 2)), ...byX(v.cards.slice(v.cards.length / 2))] : byX(v.cards) }]));
const footer = read('home-footer.json');

const LIVE = 'https://www.tractorsupply.com';
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const sec = (id) => skel.sections.find((s) => s.id === id);
const items = (id, t) => sec(id).items.filter((i) => !t || i.t === t);
const visible = (i) => i.box && i.box[2] > 0;
// links into the snapshot server point back at the live site (commerce stays there)
const href = (h) => (h || '#').replace(/^http:\/\/127\.0\.0\.1:8792/, LIVE);
const icon = (name, w, h, alt = '') => `<img class="icon icon-${name}" src="icons/${name}.svg" width="${w}" height="${h}" alt="${esc(alt)}">`;

/* ---------- header ---------- */
function header() {
  const links = skel.header.links;
  const util = links.filter((l) => l.box[1] < 40 && l.text && l.text !== 'Learn More');
  const nav = links.filter((l) => l.box[1] >= 115);
  return `
<header class="site-header">
  <div class="promo-bar">
    <p class="promo-bar-text">Spend $49.99 to unlock Free Delivery on most orders</p>
    <span class="promo-bar-sep" aria-hidden="true">|</span>
    <a class="promo-bar-more" href="${LIVE}/tsc/customer-solutions"><span>Learn More</span>${icon('chevron-right-white', 24, 24)}</a>
    <ul class="promo-bar-links">${util.map((l) => `<li><a href="${esc(href(l.href))}">${esc(l.text)}</a></li>`).join('')}</ul>
  </div>
  <div class="masthead">
    <a class="masthead-logo" href="${LIVE}/?cm_sp=Header_Nav-Links-Logo">${icon('tsc-logo', 180, 44, 'Tractor Supply Co.')}</a>
    <a class="masthead-store" href="${LIVE}/tsc/store-locator">${icon('store', 50, 32)}<span><strong>Grassland (Franklin) TN</strong><span><span>Open</span> at 8 am</span></span></a>
    <a class="masthead-deliver" href="${LIVE}/tsc/customer-solutions">${icon('delivery-truck', 32, 32)}<span><span class="masthead-deliver-label">Deliver to</span><strong>37027</strong></span></a>
    <form class="masthead-search" action="${LIVE}/tsc/search" role="search">
      <label class="masthead-search-box">${icon('search', 24, 24)}<input type="search" name="q" placeholder="What can we help you find?" aria-label="Search">${icon('mic', 24, 24)}</label>
    </form>
    <a class="masthead-scout" href="${LIVE}/">${icon('sparkle-white', 16, 16)}<span>Ask ScoutAI</span></a>
    <a class="masthead-account" href="${LIVE}/tsc/AjaxLogonFormCenterLinksDisplayView">${icon('user', 38, 38)}<span><strong>Sign In / Enroll</strong><span class="masthead-account-reward">Get rewarded!</span></span></a>
    <a class="masthead-cart" href="${LIVE}/tsc/cart" aria-label="Cart">${icon('cart', 35, 35)}</a>
  </div>
  <nav class="category-nav" aria-label="Shop by category">
    <ul>${nav.map((l) => `<li><a href="${esc(href(l.href))}">${esc(l.text)}</a></li>`).join('')}</ul>
    <button class="category-nav-more" type="button" aria-label="More categories">${icon('more-vertical', 25, 24)}</button>
  </nav>
</header>`;
}

export { header, sec, items, visible, href, icon, cards, footer, skel, LIVE, ROOT };
