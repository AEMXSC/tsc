/* Homepage DA document (body fragment). Sections follow the captured data-aem-item order. */
import { pic, block, section, meta, link, fileFor, esc, items, href, cards, slug } from './build-content.mjs';

const imgs = (id) => items(id, 'img').filter((i) => i.box && i.box[2] > 0);
// banner rows: picture | link (link text is the URL, the authoring convention for image links)
const banner = (id, variant = '') => block(`banner${variant ? ` ${variant}` : ''}`, imgs(id).map((i) => {
  const a = i.link || (items(id, 'a').find((x) => x.box && Math.abs(x.box[1] - i.box[1]) < 4 && Math.abs(x.box[0] - i.box[0]) < 4) || {}).href;
  return [pic(fileFor(i), i.alt), a ? link(a) : ''];
}));
const carousel = (sheet, title, variant, extra = '') => block(`product-carousel ${variant}`, [
  [`<h2>${esc(title)}</h2>${extra}`],
  [`<a href="/data/products.json">/data/products.json</a>`],
  [sheet],
]);

function benefits() {
  const list = [['cart-fast', 'Faster checkout'], ['earn-points', 'Earn points with purchases'], ['special-promotions', 'Special promotions &amp; savings'], ['member-benefits', 'Member-only benefits']];
  return section(block('benefits', [
    [`<h2>${esc(items('topsearches_copy', 'h2')[0].text)}</h2>`],
    [`<ul>${list.map(([i, t]) => `<li>:${i}: ${t}</li>`).join('')}</ul>`],
    [`<p><strong><a href="https://www.tractorsupply.com/tsc/AjaxLogonFormCenterLinksDisplayView">Sign in or create an account</a></strong></p>`],
  ]));
}

function hero() {
  const all = items('herozone_copy');
  const [main, ...side] = all.filter((i) => i.t === 'img');
  const spots = all.filter((i) => i.t === 'a' && i.box[1] >= 500 && i.box[0] < 940 && i.box[1] < 510);
  return section(block('hero-zone', [
    [pic(fileFor(main), main.alt), `<ul>${spots.map((s) => `<li>${link(s.href)}</li>`).join('')}</ul>`],
    ...side.map((i) => [pic(fileFor(i), i.alt), link(i.link)]),
  ]));
}

function tiles(id, variant) {
  const h2 = items(id, 'h2')[0].text;
  const links = items(id, 'a');
  return section(`<h2>${esc(h2)}</h2>`, block(`tiles${variant ? ` ${variant}` : ''}`, imgs(id).map((t, n) => {
    const label = t.alt.replace(/ Image$/, '');
    const h = t.link || (links[n] && links[n].href);
    return [pic(fileFor(t), t.alt), variant === 'brands' ? link(h) : `<a href="${esc(href(h))}">${esc(label)}</a>`];
  })));
}

function storeServices() {
  const h3 = items('storeservices', 'h3').map((h) => h.text);
  const descs = items('storeservices', 'p').map((x) => x.text).filter((t) => t.length > 40);
  const links = items('storeservices', 'a');
  const more = links.filter((a) => a.text === 'More Info');
  const other = links.filter((a) => a.text === 'Other Locations');
  const icons = ['propane', 'trailer', 'pet-vet', 'pet-wash'];
  return section(block('store-services', [
    ['<h2>Store Services</h2><p>:location-pin: Grassland (Franklin) TN</p>', `<p><a href="https://www.tractorsupply.com/tsc/store-locator">Change</a></p><p><a href="${esc(href((links.find((a) => a.text === 'View All') || {}).href))}">View All</a></p>`],
    ...h3.map((t, n) => [`<p>:${icons[n]}:</p><h3>${esc(t)}</h3><p>${esc(descs[n])}</p><p><strong>Available</strong> at Grassland (Franklin) TN</p>`,
      `<p><a href="${esc(href(more[n] && more[n].href))}">More Info</a></p><p><a href="${esc(href(other[n] && other[n].href))}">Other Locations</a></p>`]),
  ]));
}

function recommended() {
  const c = cards.targetcontainer2;
  const promo = items('targetcontainer2').find((i) => i.t === 'img' && /dynamicmedia/.test(i.src));
  const h3 = items('targetcontainer2', 'h3')[0].text;
  const p = items('targetcontainer2', 'p')[0].text;
  const l = items('targetcontainer2', 'a').find((a) => /autoship/.test(a.href)).href;
  return section(carousel('recommended', c.h2, 'compact'),
    block('promo-card', [[pic(fileFor(promo), h3)], [`<h3>${esc(h3)}</h3><p>${esc(p)}</p><p><a href="${esc(href(l))}">Learn More</a></p>`]]), meta('split'));
}

export function homeSections() {
  const h1 = (id, tag) => section(`<${tag}>${esc(items(id, 'h1')[0].text)}</${tag}>`, meta('deal-heading'));
  const trendSub = items('trendinglocally', 'p');
  return [
    benefits(),
    hero(),
    tiles('popularcategories_co'),
    section(banner('retailmediabanner', 'stack')),
    section(carousel('top-sellers', cards.targetcontainer_778767391.h2, 'grid'), carousel('top-rated', 'Top Rated', 'grid'), meta('pair')),
    section(banner('promotionalbannerzon_865876099')),
    section(carousel('ready', cards.targetcontainer_9363_526269585.h2, 'compact')),
    h1('legaldisclaimer_copy_1015580170', 'h1'),
    section(banner('promotionalbannerzon_328895419')),
    section(carousel('gifts', cards.targetcontainer_9363_787237101.h2, 'compact')),
    section(banner('promotionalbannerzon_1819991872', 'pair')),
    section(carousel('sale', cards.targetcontainer.h2, 'grid sale', `<p><a href="https://www.tractorsupply.com/tsc/sale">Shop All</a></p><ul>${[...new Set(cards.targetcontainer.tabs)].map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`)),
    h1('legaldisclaimer_copy_725795866', 'h2'),
    section(banner('promotionalbannerzon')),
    section(carousel('pets', cards.targetcontainer_9363.h2, 'compact')),
    tiles('popularbrands_copy_c', 'brands'),
    section(banner('dynamicncbanner')),
    section(carousel('trending', cards.trendinglocally.h2, 'grid trending', `<p>${esc(trendSub[0].text)}</p><p>${esc(trendSub[1].text)}</p>`)),
    recommended(),
    storeServices(),
    section(...items('legaldisclaimer_copy', 'p').map((p) => `<p>${esc(p.text)}</p>`), meta('legal')),
    section(block('metadata', [['Title', 'For Life Out Here | Tractor Supply Co.'], ['Description', 'Tractor Supply Co. is the source for farm supplies, pet and animal feed and supplies, clothing, tools, fencing, and so much more. Buy online and pick up in store is available at most locations. Tractor Supply Co. is your source for the Life Out Here lifestyle!'], ['Robots', 'noindex, nofollow']])),
  ];
}

// The homepage runs the cohort experiment: 90% get /new (challenger), 10% keep this page (control).
// Only the homepage carries these rows; /new reuses homeSections() without them.
const EXPERIMENT = [['Experiment', 'homepage-cohorts'], ['Experiment Variants', '/new'], ['Experiment Split', '90'], ['Experiment Status', 'Active']];

export default function homeDoc() {
  const s = homeSections();
  const rows = EXPERIMENT.map(([k, v]) => `<div><div>${k}</div><div>${v}</div></div>`).join('');
  s[s.length - 1] = s[s.length - 1].replace('<div class="metadata">', `<div class="metadata">${rows}`);
  return s.join('\n');
}

export { slug };
