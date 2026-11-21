/* Homepage sections for build-home: one function per captured AEM section family. */
import fs from 'node:fs';
import path from 'node:path';
import { esc, items, visible, href, icon, cards, ROOT } from './build-home.mjs';

const brands = JSON.parse(fs.readFileSync(path.join(ROOT, 'stardust/replica/capture/home-card-brands.json'), 'utf8')).brands;
const titled = (t) => { const b = brands[t]; return b && t.startsWith(b) ? `<strong>${esc(b)}</strong>${esc(t.slice(b.length))}` : esc(t); };

const img = (i, cls = '', eager = false) => `<img${cls ? ` class="${cls}"` : ''} src="${esc(i.src)}" alt="${esc(i.alt)}" width="${i.box[2]}" height="${i.box[3]}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
const imgLink = (i, cls) => (i.link ? `<a class="${cls}" href="${esc(href(i.link))}">${img(i)}</a>` : `<span class="${cls}">${img(i)}</span>`);
const stars = () => `<span class="stars" aria-hidden="true">${icon('star', 16, 16).repeat(5)}</span>`;

export function benefits() {
  const h2 = items('topsearches_copy', 'h2')[0].text;
  const list = [['cart-fast', 'Faster checkout'], ['earn-points', 'Earn points with purchases'], ['special-promotions', 'Special promotions & savings'], ['member-benefits', 'Member-only benefits']];
  return `
<section class="benefits">
  ${icon('lock', 32, 32)}
  <h2>${esc(h2)}</h2>
  <ul class="benefits-list">${list.map(([i, t]) => `<li>${icon(i, 24, 24)}<span>${esc(t)}</span></li>`).join('')}</ul>
  <a class="button pill primary" href="https://www.tractorsupply.com/tsc/AjaxLogonFormCenterLinksDisplayView">Sign in or create an account</a>
</section>`;
}

export function hero() {
  const all = items('herozone_copy');
  const [main, ...side] = all.filter((i) => i.t === 'img');
  const spots = all.filter((i) => i.t === 'a' && i.box[1] >= 500 && i.box[0] < 940 && i.box[1] < 510);
  return `
<section class="hero-zone">
  <div class="hero-zone-main">
    ${img(main, '', true)}
    ${spots.map((s, n) => `<a class="hero-zone-spot hero-zone-spot-${n + 1}" href="${esc(href(s.href))}" aria-label="${esc(main.alt)}"></a>`).join('')}
  </div>
  <div class="hero-zone-side">${side.map((i) => imgLink(i, 'hero-zone-tile')).join('')}</div>
</section>`;
}

export function categories() {
  const h2 = items('popularcategories_co', 'h2')[0].text;
  const tiles = items('popularcategories_co', 'img');
  return `
<section class="popular-categories">
  <h2>${esc(h2)}</h2>
  <ul>${tiles.map((t) => `<li><a href="${esc(href(t.link))}">${img(t)}<span>${esc(t.alt.replace(/ Image$/, ''))}</span></a></li>`).join('')}</ul>
</section>`;
}

export function banners(id, cls = 'promo-banner') {
  return `
<section class="${cls}">${items(id, 'img').filter(visible).map((i) => imgLink(i, 'promo-banner-link')).join('')}</section>`;
}

/* Grid card (Top Sellers, Shop Items On Sale, Trending): rating, title, big price, was/save, CTA */
function gridCard(c) {
  const [rating, count, title, price, ...rest] = c.lines;
  const cta = rest.pop();
  const [dollars, cents] = price.split('.');
  return `<li class="product-card">
  <a class="product-card-image" href="${esc(href(c.href))}"><img src="${esc(c.img)}" alt="${esc(c.alt)}" width="200" height="200" loading="lazy"></a>
  <p class="product-card-rating">${stars()}<span class="product-card-score">${esc(rating)}</span><span class="product-card-count">${esc(count)}</span></p>
  <a class="product-card-title" href="${esc(href(c.href))}">${titled(title)}</a>
  <p class="product-card-price">${esc(dollars)}<sup>.${esc(cents)}</sup></p>
  ${rest.map((r) => `<p class="product-card-${/^Was/.test(r) ? 'was' : 'save'}">${esc(r)}</p>`).join('')}
  <a class="button pill secondary" href="${esc(href(c.href))}">${esc(cta)}</a>
</li>`;
}

/* Compact card (Target containers): badge, rating, title, price, was/save, CTA */
function compactCard(c) {
  const L = [...c.lines];
  const badge = /out of 5 stars/.test(L[0]) ? null : L.shift();
  const sr = L.shift();
  const [rating, count, title, price, ...rest] = L;
  const cta = rest.pop();
  const was = rest.join(' ').match(/Was \$[\d,.]+/);
  const save = rest.join(' ').match(/Save \$[\d,.]+/);
  const [p, wasInline, saveInline] = price.split(/(?=Was)|(?=Save)/);
  const w = was || (wasInline ? [wasInline] : null);
  const s = save || (saveInline ? [saveInline] : null);
  return `<li class="compact-card">
  ${badge ? `<span class="visually-hidden">${esc(badge)}</span>` : ''}
  <a class="compact-card-link" href="${esc(href(c.href))}">
    <img src="${esc(c.img)}" alt="${esc(c.alt)}" width="120" height="120" loading="lazy">
    <span class="compact-card-rating"><span class="stars small" aria-hidden="true">${icon('star-orange', 12, 12).repeat(5)}</span><span class="visually-hidden">${esc(sr)}</span><strong aria-hidden="true">${esc(rating)}</strong><span aria-hidden="true">${esc(count)}</span></span>
    <h4>${titled(title)}</h4>
    <span class="compact-card-price${w ? ' sale' : ''}">${esc(p.split('.')[0])}<sup>.${esc((p.split('.')[1] || '').trim())}</sup></span>
    ${w ? `<span class="compact-card-deal"><span class="compact-card-was">${esc(w[0])}</span>${s ? `<span class="compact-card-save">${esc(s[0])}</span>` : ''}</span>` : ''}
  </a>
  <a class="button pill secondary" href="${esc(href(c.href))}">${esc(cta)}</a>
</li>`;
}

export function gridCarousel(id, { extraHead = '', tabs = false, cls = '' } = {}) {
  const c = cards[id];
  const tabList = tabs ? `<ul class="product-tabs" role="tablist">${c.tabs.filter((t, i, a) => a.indexOf(t) === i).map((t, i) => `<li><button type="button" role="tab" aria-selected="${i === 0}">${esc(t)}</button></li>`).join('')}</ul>` : '';
  return `
<section class="product-panel ${cls}">
  <div class="product-panel-head"><h2>${esc(c.h2)}</h2>${extraHead}</div>
  ${tabList}
  <ul class="product-row">${c.cards.map(gridCard).join('')}</ul>
  <button class="carousel-next" type="button" aria-label="Next">${icon('chevron-right', 24, 24)}</button>
</section>`;
}

export function compactCarousel(id, cls = '') {
  const c = cards[id];
  return `
<section class="compact-panel ${cls}">
  <h2>${esc(c.h2)}</h2>
  <div class="compact-track">
    <ul class="compact-row">${c.cards.map(compactCard).join('')}</ul>
    <button class="compact-arrow prev" type="button" aria-label="move left">${icon('chevron-left', 24, 24)}</button>
    <button class="compact-arrow next" type="button" aria-label="move right">${icon('chevron-right', 24, 24)}</button>
  </div>
</section>`;
}

export function disclaimerHeading(id) {
  return `\n<h2 class="deal-heading">${esc(items(id, 'h1')[0].text)}</h2>`;
}

export { img, imgLink, gridCard, compactCard };
