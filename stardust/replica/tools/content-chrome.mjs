/* /nav and /footer DA documents + the captured-state products sheet. */
import { block, section, esc, href, cards, skel, brands, LIVE } from './build-content.mjs';
import { footer } from './build-home.mjs';

export function navDoc() {
  const links = skel.header.links;
  const util = links.filter((l) => l.box[1] < 40 && l.text && l.text !== 'Learn More');
  const nav = links.filter((l) => l.box[1] >= 115);
  return [
    section('<p>Spend $49.99 to unlock Free Delivery on most orders</p>', `<p><a href="${LIVE}/tsc/customer-solutions">Learn More</a></p>`,
      `<ul>${util.map((l) => `<li><a href="${esc(href(l.href))}">${esc(l.text)}</a></li>`).join('')}</ul>`),
    section(`<p><a href="${LIVE}/?cm_sp=Header_Nav-Links-Logo">:tsc-logo:</a></p>`,
      `<ul><li><a href="${LIVE}/tsc/store-locator">:store: <strong>Grassland (Franklin) TN</strong> Open at 8 am</a></li>`
      + `<li><a href="${LIVE}/tsc/customer-solutions">:delivery-truck: Deliver to <strong>37027</strong></a></li>`
      + `<li><a href="${LIVE}/tsc/search">What can we help you find?</a></li>`
      + `<li><a href="${LIVE}/">:sparkle-white: Ask ScoutAI</a></li>`
      + `<li><a href="${LIVE}/tsc/AjaxLogonFormCenterLinksDisplayView">:user: <strong>Sign In / Enroll</strong> Get rewarded!</a></li>`
      + `<li><a href="${LIVE}/tsc/cart">:cart: Cart</a></li></ul>`),
    section(`<ul>${nav.map((l) => `<li><a href="${esc(href(l.href))}">${esc(l.text)}</a></li>`).join('')}</ul>`),
  ].join('\n');
}

export function footerDoc() {
  const it = footer.items;
  const cols = [];
  it.forEach((i) => {
    if (i.tag === 'h3' && i.box[1] > 7000 && i.box[1] < 7300) cols.push({ x: i.box[0], y: i.box[1], title: i.text, rows: [] });
    else if (cols.length && i.box[1] > 7000 && i.box[1] < 7380 && i.tag !== 'svg') {
      const col = [...cols].reverse().find((c) => c.x === i.box[0] || (i.box[0] >= c.x && i.box[0] < c.x + 260 && i.box[1] > c.y));
      if (col) col.rows.push(i);
    }
  });
  const colHtml = (c) => `<h3>${esc(c.title)}</h3>${c.rows.filter((r) => r.tag === 'a').length ? `<ul>${c.rows.filter((r) => r.tag === 'a').map((r) => `<li><a href="${esc(href(r.href))}">${esc(r.text)}</a></li>`).join('')}</ul>` : ''}${c.rows.filter((r) => r.tag !== 'a').map((r) => `<p>${esc(r.text)}</p>`).join('')}`;
  const legal = it.filter((i) => i.tag === 'a' && i.box[1] > 7380);
  const copy = it.find((i) => /©/.test(i.text));
  const social = ['facebook', 'pinterest', 'instagram', 'youtube', 'tiktok'];
  const main = cols.filter((c) => c.x < 1090);
  return [
    section(':mail:', '<h2>Get the top deals, latest trends and more</h2>', '<p>Sign up for emails from Tractor Supply today.</p>', `<p><a href="${LIVE}/tsc/email-signup">Sign Up</a></p>`),
    section(...main.map(colHtml), '<h3>Stay Connected</h3><p>Connect &amp; Share with the Tractor Supply Community.</p>',
      `<p>${social.map((s) => `<a href="${LIVE}/">:${s}:</a>`).join(' ')}</p>`,
      `<h3>Tractor Supply App</h3><p>Shop on the go with the Tractor Supply App</p><p><a href="${LIVE}/tsc/cms/app.html">Learn More</a></p><p>:app-store: :google-play:</p>`),
    section(`<ul>${legal.map((a) => `<li><a href="${esc(href(a.href))}">${esc(a.text)}</a></li>`).join('')}</ul>`, `<p>${esc(copy.text)}</p>`),
  ].join('\n');
}

/* captured-state product sheet: one sheet per carousel, cards in on-screen order */
export function productsSheet() {
  const row = (c) => {
    const L = [...c.lines];
    const compact = /out of 5 stars/.test(L[0]) || /out of 5 stars/.test(L[1] || '');
    if (compact && !/out of 5 stars/.test(L[0])) L.shift();
    if (compact) L.shift();
    const [rating, count, title, price, ...rest] = L;
    const cta = rest.pop();
    const deal = rest.join(' ');
    const [p, inlineDeal = ''] = price.split(/(?=Was)/);
    const all = `${deal} ${inlineDeal}`;
    return {
      brand: brands[title] && title.startsWith(brands[title]) ? brands[title] : '',
      title: brands[title] && title.startsWith(brands[title]) ? title.slice(brands[title].length).trim() : title,
      href: href(c.href), image: c.img, alt: c.alt, rating, count: count.replace(/[()]/g, ''),
      price: p.trim(), was: (all.match(/Was \$[\d,.]+/) || [''])[0], save: (all.match(/Save (?:\$[\d,.]+|\(\d+%\))/) || [''])[0], cta,
    };
  };
  const t = cards.targetcontainer_778767391.cards;
  const sheets = {
    'top-sellers': t.slice(0, t.length / 2), 'top-rated': t.slice(t.length / 2), ready: cards.targetcontainer_9363_526269585.cards,
    gifts: cards.targetcontainer_9363_787237101.cards, sale: cards.targetcontainer.cards, pets: cards.targetcontainer_9363.cards,
    trending: cards.trendinglocally.cards, recommended: cards.targetcontainer2.cards,
  };
  const out = { ':names': Object.keys(sheets), ':version': 3, ':type': 'multi-sheet' };
  Object.entries(sheets).forEach(([k, list]) => {
    const data = list.map(row);
    out[k] = { total: data.length, offset: 0, limit: data.length, data, columns: Object.keys(data[0]) };
  });
  return out;
}
