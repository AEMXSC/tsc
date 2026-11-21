/* Lower homepage sections + footer for build-home. */
import { esc, items, href, icon, cards, footer, LIVE } from './build-home.mjs';
import { gridCard, compactCard, img, imgLink } from './home-sections.mjs';

export function topSellersPair() {
  const c = cards.targetcontainer_778767391;
  const half = c.cards.length / 2;
  const panel = (title, list) => `<div class="product-panel half"><div class="product-panel-head"><h2>${esc(title)}</h2></div><ul class="product-row">${list.map(gridCard).join('')}</ul><button class="carousel-next" type="button" aria-label="Next">${icon('chevron-right', 24, 24)}</button></div>`;
  const h2s = items('targetcontainer_778767391', 'h2').map((h) => h.text);
  return `
<section class="product-pair">${panel(h2s[0], c.cards.slice(0, half))}${panel(h2s[1] || 'Top Rated', c.cards.slice(half))}</section>`;
}

export function petBrands() {
  const h2 = items('popularbrands_copy_c', 'h2')[0].text;
  const tiles = items('popularbrands_copy_c', 'img');
  const links = items('popularbrands_copy_c', 'a');
  return `
<section class="brand-tiles">
  <h2>${esc(h2)}</h2>
  <ul>${tiles.map((t, n) => `<li><a href="${esc(href(links[n] && links[n].href))}">${img(t)}</a></li>`).join('')}</ul>
</section>`;
}

export function trending() {
  const ps = items('trendinglocally', 'p');
  const badge = `<span class="trend-badge">${esc(ps[0].text)}</span>`;
  return `
<section class="product-panel trending">
  <div class="product-panel-head"><h2>${esc(cards.trendinglocally.h2)}</h2>${badge}</div>
  <p class="product-panel-sub">${esc(ps[1].text)}</p>
  <ul class="product-row">${cards.trendinglocally.cards.map(gridCard).join('')}</ul>
  <button class="carousel-next" type="button" aria-label="Next">${icon('chevron-right', 24, 24)}</button>
</section>`;
}

export function recommended() {
  const c = cards.targetcontainer2;
  const promo = items('targetcontainer2').filter((i) => i.box && i.box[0] >= 721 && i.box[1] >= 5474 && i.box[1] < 5560 && i.t === 'img')[0];
  const h3 = items('targetcontainer2', 'h3')[0].text;
  const p = items('targetcontainer2', 'p')[0].text;
  const link = items('targetcontainer2', 'a').find((a) => /autoship/.test(a.href)).href;
  return `
<section class="recommended">
  <div class="compact-panel half">
    <h2>${esc(c.h2)}</h2>
    <div class="compact-track"><ul class="compact-row">${c.cards.map(compactCard).join('')}</ul>
      <button class="compact-arrow prev" type="button" aria-label="move left">${icon('chevron-left', 24, 24)}</button><button class="compact-arrow next" type="button" aria-label="move right">${icon('chevron-right', 24, 24)}</button></div>
  </div>
  <div class="smart-supply">
    <a href="${esc(href(link))}">${img({ ...promo, alt: promo.alt || h3 })}</a>
    <h3>${esc(h3)}</h3>
    <p>${esc(p)}</p>
    <a class="smart-supply-more" href="${esc(href(link))}">Learn More</a>
  </div>
</section>`;
}

export function storeServices() {
  const h3 = items('storeservices', 'h3').map((h) => h.text);
  const ps = items('storeservices', 'p').map((x) => x.text);
  const descs = ps.filter((t) => t.length > 40);
  const links = items('storeservices', 'a');
  const svc = ['propane', 'trailer', 'pet-vet', 'pet-wash'];
  const more = links.filter((a) => a.text === 'More Info');
  const other = links.filter((a) => a.text === 'Other Locations');
  return `
<section class="store-services">
  <div class="store-services-head">
    <h2>Store Services</h2>
    <p class="store-services-store">${icon('location-pin', 24, 24)}<span>Grassland (Franklin) TN</span></p>
    <a class="store-services-change" href="${LIVE}/tsc/store-locator">Change</a>
    <a class="store-services-all" href="${esc(href((links.find((a) => a.text === 'View All') || {}).href))}">View All</a>
  </div>
  <ul>${h3.map((t, n) => `<li>
    ${icon(svc[n], 32, 32)}
    <div><h3>${esc(t)}</h3><p>${esc(descs[n])}</p>
    <p class="store-services-avail"><strong>Available</strong> at Grassland (Franklin) TN</p>
    <p class="store-services-links"><a href="${esc(href(more[n] && more[n].href))}">More Info</a><a href="${esc(href(other[n] && other[n].href))}">Other Locations</a></p></div>
  </li>`).join('')}</ul>
</section>`;
}

export function legal() {
  return `
<section class="legal-copy">${items('legaldisclaimer_copy', 'p').map((p) => `<p>${esc(p.text)}</p>`).join('')}</section>`;
}

export function siteFooter() {
  const it = footer.items;
  const cols = [];
  it.forEach((i) => {
    if (i.tag === 'h3' && i.box[1] > 7000 && i.box[1] < 7300) cols.push({ x: i.box[0], y: i.box[1], title: i.text, rows: [] });
    else if (cols.length && i.box[1] > 7000 && i.box[1] < 7380 && i.tag !== 'svg') {
      const col = [...cols].reverse().find((c) => c.x === i.box[0] || (i.box[0] >= c.x && i.box[0] < c.x + 260 && i.box[1] > c.y));
      if (col) col.rows.push(i);
    }
  });
  const row = (r, n, rows) => { if (r.tag === 'a') return `<a href="${esc(href(r.href))}">${esc(r.text)}</a>`; if (r.text === 'Call:') return `<p class="footer-call">Call:<a href="tel:${esc(rows[n + 1].text.replace(/D/g, ''))}">${esc(rows[n + 1].text)}</a></p>`; if (n > 0 && rows[n - 1].text === 'Call:') return ''; return `<p class="footer-small">${esc(r.text)}</p>`; };
  const colHtml = (c) => `<div class="footer-col"><h3>${esc(c.title)}</h3>${c.rows.map(row).join('')}</div>`;
  const byX = (x) => cols.filter((c) => c.x === x);
  const legalLinks = it.filter((i) => i.tag === 'a' && i.box[1] > 7380);
  const copy = it.find((i) => /©/.test(i.text));
  const social = ['facebook', 'pinterest', 'instagram', 'youtube', 'tiktok'];
  return `
<footer class="site-footer">
  <form class="footer-signup" action="${LIVE}/tsc/email-signup" onsubmit="return false">
    <span class="footer-signup-icon">${icon('mail', 24, 24)}</span>
    <div class="footer-signup-copy"><h2>Get the top deals, latest trends and more</h2><p>Sign up for emails from Tractor Supply today.</p></div>
    <input aria-label="First Name" placeholder="First Name*"><input aria-label="Last Name" placeholder="Last Name*"><input class="wide" aria-label="Email" placeholder="Email*">
    <button type="submit" disabled>Sign Up</button>
  </form>
  <div class="footer-main">
    ${[44, 306, 562].map((x) => byX(x).map(colHtml).join('')).join('')}
    <div class="footer-stack">${byX(835).map(colHtml).join('')}</div>
    <div class="footer-col footer-connect">
      <h3>Stay Connected</h3><p class="footer-small">Connect &amp; Share with the Tractor Supply Community.</p>
      <p class="footer-social">${social.map((s) => `<a href="${LIVE}/" aria-label="${s}">${icon(s, 24, 24)}</a>`).join('')}</p>
      <h3>Tractor Supply App</h3><p class="footer-small">Shop on the go with the Tractor Supply App</p>
      <a href="${LIVE}/tsc/cms/app.html">Learn More</a>
      <p class="footer-badges">${icon('app-store', 108, 36, 'Download on the App Store')}${icon('google-play', 122, 36, 'Get it on Google Play')}</p>
    </div>
  </div>
  <div class="footer-legal">
    <p class="footer-legal-links">${legalLinks.map((a) => `<a href="${esc(href(a.href))}">${esc(a.text)}${/Privacy Choices/.test(a.text) ? ` ${icon('privacy-choices', 20, 10)}` : ''}</a>`).join('')}</p>
    <p>${esc(copy && copy.text)}</p>
  </div>
</footer>`;
}

export { imgLink };
