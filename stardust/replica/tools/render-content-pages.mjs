/* Entry: node stardust/replica/tools/render-content-pages.mjs → content/tsc/cms/<page>.html + content/data/holiday-products.json */
import fs from 'node:fs';
import path from 'node:path';
import { read, esc, live, PANEL, TONE, block, meta, itemHtml, mediaFor, clean, ROOT } from './content-pages.mjs';

const PAGES = {
  credit: 'tsc/cms/credit',
  holiday: 'tsc/cms/holiday',
  hometownheroes: 'tsc/cms/hometownheroes',
  'vendor-center': 'tsc/cms/policies-information/vendor-information/vendor-center',
};
const sheets = {};

function productRows(ol) {
  return ol.items.map((li) => li);
}

function gridBlock(cols, pageUrl, extraClass = '') {
  const widths = cols.map((c) => c.box[2]);
  const hero = cols.length === 2 && Math.max(...widths) / Math.min(...widths) > 1.8;
  const tone = TONE[cols[cols.length - 1].bg] || TONE[cols[0].bg] || '';
  const cls = ['lob-grid', `cols-${cols.length}`, hero ? 'hero' : '', tone, extraClass].filter(Boolean).join(' ');
  // the second CTA in a cell is the secondary action (TSC: black "Manage Account" next to the red apply)
  const linksOnly = cols.every((c) => c.items.length === 1 && ['p', 'cta'].includes(c.items[0].t) && (c.items[0].href || /<a /.test(c.items[0].html || '')));
  if (linksOnly) return block(`lob-grid cols-${cols.length} buttons`, [cols.map((c) => { const i = c.items[0]; const href = i.href || ((i.html || '').match(/href="([^"]+)"/) || [])[1]; return `<p><strong><a href="${esc(live(href) || pageUrl)}">${esc(i.text)}</a></strong></p>`; })]);
  const cellHtml = (c) => { let n = 0; return c.items.map((i) => { const h = itemHtml(i, pageUrl); if (i.t !== 'cta' || !h) return h; n += 1; return n > 1 ? h.replace('<strong>', '<em>').replace('</strong>', '</em>') : h; }).join(''); };
  return block(cls, [cols.map(cellHtml)]);
}

function renderRow(r, page, pageUrl, opts) {
  if (r.layout === 'columns') {
    const olCol = r.cols.findIndex((c) => c.items.some((i) => i.t === 'ol' && i.items.length > 6));
    if (olCol >= 0) {
      const products = read(`stardust/replica/capture/${page}-products.json`);
      const h = r.cols[olCol].items.find((i) => /^h\d$/.test(i.t));
      const list = products.find((p) => h && p.headings.includes(h.text)) || products[Object.keys(sheets).length % products.length];
      const name = `${page}-${(h ? h.text : 'products').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      sheets[name] = list.items.map((p) => ({ brand: '', title: p.title, href: p.href, image: p.image, alt: p.alt, rating: p.rating, count: p.count, price: p.price, was: p.was, save: '', cta: p.cta || 'Add to Cart' }));
      const others = r.cols.filter((c, n) => n !== olCol);
      return [gridBlock(others, pageUrl), block('product-carousel compact', [[`<h2>${esc(h ? h.text : '')}</h2>`], [`<a href="/data/${page}-products.json">/data/${page}-products.json</a>`], [name]])].join('') + meta([['Style', 'split']]);
    }
    return gridBlock(r.cols, pageUrl);
  }
  return r.items.map((i) => {
    if (i.t === 'details') return block('accordion', [[esc(i.summary), clean(i.body) ? `<p>${clean(i.body)}</p>` : '']]);
    if (i.t === 'img' && i.href && i.box[2] > 900) return block('banner', [[`<picture><img src="${mediaFor(i.src)}" alt="${esc(i.alt)}"></picture>`, `<a href="${esc(live(i.href))}">${esc(live(i.href))}</a>`]]);
    const html = itemHtml(i, pageUrl, opts);
    if (opts.promote && /^<h1>/.test(html)) opts.promote = false;
    return html;
  }).join('');
}

// rows that sit side by side as single items (logo walls, link rows) become one grid row
function mergeSideBySide(rows) {
  const out = [];
  rows.forEach((r) => {
    const prev = out[out.length - 1];
    const one = r.layout === 'single' && r.items.length === 1 && ['img', 'p', 'cta'].includes(r.items[0].t);
    if (one && prev && prev.merge && Math.abs(prev.box[1] - r.box[1]) < 6 && (prev.panel || {}).id === (r.panel || {}).id) {
      prev.cols.push({ box: r.box, items: r.items });
      return;
    }
    if (one) { out.push({ ...r, layout: 'columns', merge: true, cols: [{ box: r.box, items: r.items }] }); return; }
    out.push(r);
  });
  return out.map((r) => (r.merge && r.cols.length === 1 ? { ...r, layout: 'single', items: r.cols[0].items } : r));
}

for (const [page, urlPath] of Object.entries(PAGES)) {
  const d = read(`stardust/replica/capture/${page}-rows.json`);
  const pageUrl = `https://www.tractorsupply.com/${urlPath}`;
  const opts = { promote: d.h1.length === 0 };
  const sections = [];
  mergeSideBySide(d.rows).forEach((r) => {
    const key = r.panel ? `p${r.panel.id}` : 'none';
    const style = r.panel ? PANEL[r.panel.bg] : null;
    if (!sections.length || sections[sections.length - 1].key !== key) {
      // first section: the source's gap under the 170px header (spacer components), rounded to the offset classes
      const gap = sections.length ? 0 : Math.max(0, r.box[1] - 170 - 16);
      const offset = [0, 32, 76].reduce((a, b) => (Math.abs(b - gap) < Math.abs(a - gap) ? b : a), 0);
      sections.push({ key, style, parts: [], offset: offset || null, narrow: false });
    }
    if (r.layout === 'single' && r.items.some((i) => i.t === 'img' && !i.href && i.box[2] < 1300 && i.box[2] > 900)) sections[sections.length - 1].narrow = true;
    sections[sections.length - 1].parts.push(renderRow(r, page, pageUrl, opts));
  });
  const body = sections.map((s) => {
    let html = s.parts.join('');
    const split = html.includes('<div><div>Style</div><div>split</div></div>');
    if (split) html = html.replace(/<div class="section-metadata"><div><div>Style<\/div><div>split<\/div><\/div><\/div>/g, '');
    const narrow = /<picture>/.test(html) && s.narrow ? 'narrow-media' : null;
    const styles = [s.style, split ? 'split' : null, narrow, s.offset ? `offset-${s.offset}` : null, s.key === 'none' && /<p>/.test(html) && !/<picture>/.test(html) ? 'content-legal' : null].filter(Boolean);
    return `<div>${html}${styles.length ? meta([['Style', styles.join(', ')]]) : ''}</div>`;
  });
  body.push(`<div>${block('metadata', [['Title', esc(d.title)], ['Description', esc(d.description)], ['Template', 'content'], ['Robots', 'noindex, nofollow']])}</div>`);
  // served without TSC's /tsc prefix (DA: aemxsc/tsc/cms/...); stardust/redirects.tsv maps the old paths
  const outPath = urlPath.replace(/^tsc\//, '');
  const out = path.join(ROOT, 'content', `${outPath}.html`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `<body>\n<header></header>\n<main>\n${body.join('\n')}\n</main>\n<footer></footer>\n</body>\n`);
  console.log(`wrote content/${outPath}.html (${sections.length} sections)`);
}

if (Object.keys(sheets).length) {
  const out = { ':names': Object.keys(sheets), ':version': 3, ':type': 'multi-sheet' };
  Object.entries(sheets).forEach(([k, data]) => { out[k] = { total: data.length, offset: 0, limit: data.length, data, columns: Object.keys(data[0]) }; });
  fs.writeFileSync(path.join(ROOT, 'content/data/holiday-products.json'), `${JSON.stringify(out, null, 1)}\n`);
  console.log(`wrote content/data/holiday-products.json (${Object.keys(sheets).join(', ')})`);
}
void productRows;
