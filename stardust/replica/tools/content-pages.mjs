/*
 * content-pages.mjs: DA documents for the TSC content pages (credit, holiday, hometownheroes,
 * vendor-center) from stardust/replica/capture/<page>-rows.json (extract-rows.js output).
 * Panels → sections (style from the panel colour); rows → default content, banner, accordion,
 * lob-grid (N columns) or product-carousel (Target recommendation lists → products sheet).
 * Text, hrefs and alts are verbatim; inline HTML is reduced to a, strong/b, em/i, sup, sub, br.
 * Run: node stardust/replica/tools/content-pages.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '../../..');
const LIVE = 'https://www.tractorsupply.com';
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const media = read('stardust/deploy/media-ledger.json');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// snapshot-host links point back at the live site (snapshot folders end in "/": drop it, keep the root)
const live = (h) => {
  const u = (h || '').replace(/^http:\/\/127\.0\.0\.1:8792/, LIVE);
  return u !== `${LIVE}/` && u.startsWith(LIVE) ? u.replace(/\/(?=$|[?#])/, '') : u;
};

const PANEL = {
  'rgb(251, 247, 243)': 'panel', 'rgb(0, 0, 0)': 'panel-dark', 'rgb(223, 235, 197)': 'panel-green',
  'rgb(255, 242, 223)': 'panel-peach', 'rgb(220, 241, 239)': 'panel-teal',
};
const TONE = { 'rgb(218, 56, 50)': 'red', 'rgb(255, 255, 255)': 'card', 'rgb(244, 239, 220)': 'beige' };

function mediaFor(src) {
  const u = new URL(src);
  let name;
  if (/media\.tractorsupply\.com/.test(u.host)) name = `${decodeURIComponent(u.pathname.split('/').pop()).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70)}.jpg`;
  else {
    const file = decodeURIComponent(u.pathname.split('/').pop());
    const map = {
      '20250912-tsc-lp-nc-banner-hometownheroes-d.png': 'hth-nc-banner.png', '911day.jpeg': 'hth-911day.jpeg', 'fvc.jpeg': 'hth-fvc.jpeg',
      'folds-of-honor.jpeg': 'hth-folds-of-honor.jpeg', 'k9sforwarriors.jpeg': 'hth-k9sforwarriors.jpeg',
      'nationallawenforcementofficersmemorialfund.jpeg': 'hth-nleomf.jpeg', 'nationalpolicedogfoundation.jpeg': 'hth-npdf.jpeg',
      'operation-stand-down.jpeg': 'hth-operation-stand-down.jpeg', 'team-rubicon-2025-border.jpeg': 'hth-team-rubicon.jpeg',
      'operation-homefront-border-new.jpeg': 'hth-operation-homefront.jpeg', '20251112-tsc-lp-nc-benefitschart-d.png': 'hth-benefits-chart.png',
      '2023-tsc-lp-vendor-center-hero-d.jpeg': 'vc-hero.jpeg',
    };
    name = map[file];
  }
  const hit = name && media[`media/content/${name}`];
  if (!hit) throw new Error(`no DA media for ${src.slice(0, 100)}`);
  return hit.contentUrl;
}

// inline HTML → the tags an author can type in DA
function clean(html) {
  const $ = cheerio.load(`<div id="x">${html || ''}</div>`, null, false);
  const keep = new Set(['a', 'strong', 'b', 'em', 'i', 'sup', 'sub', 'br', 'u']);
  $('#x *').each((i, el) => {
    if (!keep.has(el.tagName)) { $(el).replaceWith($(el).contents()); return; }
    const href = el.tagName === 'a' ? $(el).attr('href') : null;
    Object.keys(el.attribs || {}).forEach((a) => $(el).removeAttr(a));
    if (href) $(el).attr('href', live(href));
  });
  $('#x *').each((i, el) => { if (!keep.has(el.tagName)) $(el).replaceWith($(el).contents()); });
  return $('#x').html().replace(/\s+/g, ' ').trim();
}

const pic = (i) => `<picture><img src="${mediaFor(i.src)}" alt="${esc(i.alt)}"></picture>`;
const block = (name, rows) => `<div class="${name}">${rows.map((r) => `<div>${r.map((c) => `<div>${c}</div>`).join('')}</div>`).join('')}</div>`;
const meta = (rows) => block('section-metadata', rows);
const cta = (i, pageUrl) => `<p><strong><a href="${esc(live(i.href) || pageUrl)}">${esc(i.text)}</a></strong></p>`;

function itemHtml(i, pageUrl, opts = {}) {
  switch (i.t) {
    case 'img': return i.href ? `<p>${pic(i)}</p><p><a href="${esc(live(i.href))}">${esc(live(i.href))}</a></p>` : `<p>${pic(i)}</p>`;
    case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': { const tag = opts.promote && i.t === 'h2' ? 'h1' : i.t; return `<${tag}>${clean(i.html) || esc(i.text)}</${tag}>`; }
    case 'ul': case 'ol': return `<${i.t}>${i.items.map((li) => `<li>${clean(li.html) || esc(li.text)}</li>`).join('')}</${i.t}>`;
    case 'cta': return i.text ? cta(i, pageUrl) : '';
    case 'details': return '';
    default: return `<p>${clean(i.html) || esc(i.text)}</p>`;
  }
}

export { read, esc, live, PANEL, TONE, mediaFor, clean, pic, block, meta, cta, itemHtml, ROOT, LIVE };
