/*
 * Commerce panel for Experience Workspace (an editor tool panel, like Cohorts; ported from
 * keepthebyte/weeks-table tools/commerce for TSC's HCL Commerce).
 *
 * Commerce data is referenced, not typed. The panel lets an author:
 * - On this page: see what needs an update first (a typed price commerce no longer has, or a deal
 *   commerce has ended), then every other product the page names, grouped by section.
 * - Products: search the commerce catalogue, pick a product and insert it at the cursor or drag it
 *   into the page. It goes in as the product's name linked to its tractorsupply.com product page;
 *   in a Product carousel block those links render with commerce's price.
 * - Promotions: the promotions running in commerce (products, end date), with a link to change them.
 *
 * Reads the HCL Commerce API through /scripts/commerce.js (for the demo, the mock in workers/commerce).
 */

import {
  COMMERCE_API, STORE_ID, slugOf, toProduct,
} from '../../scripts/commerce.js';

/* eslint-disable no-use-before-define -- render() is defined after the views it redraws */

// The Experience Workspace host this page was opened from, so the SDK loads from it.
const EW_HOSTS = ['https://da.live', 'https://author.aem.live'];
const EW = (() => {
  const seen = [...(window.location.ancestorOrigins || [])];
  try {
    if (document.referrer) seen.push(new URL(document.referrer).origin);
  } catch { /* no referrer */ }
  return seen.find((o) => EW_HOSTS.includes(o)) || EW_HOSTS[0];
})();
const SHOWN = 40; // products listed per search; the foot says when there are more
const TZ = 'America/Chicago';

const app = document.getElementById('app');
const params = new URLSearchParams(window.location.search);
const state = {
  tab: 'page',
  q: '',
  dealsOnly: false,
  products: [],
  promotions: [],
  loaded: false,
  err: { commerce: false, page: false },
  doc: null,
  live: false,
  liveHtml: '', // the editor's document, as the SDK sent it (blocks carry data-block-index)
  selection: null, // { blockIndex } of the block the cursor is in
  editable: true,
  path: '/index',
  actions: null,
  drags: [],
  open: null, // the row whose details are showing
  picked: null, // the product the dock inserts
  toast: null, // { kind: 'done' | 'fail', text }
};

const h = (tag, cls, ...kids) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  kids.flat().forEach((k) => {
    if (k != null && k !== false) el.append(k instanceof Node ? k : String(k));
  });
  return el;
};
const btn = (cls, label, fn, key) => {
  const b = h('button', cls, label);
  b.type = 'button';
  if (key) b.dataset.key = key;
  b.addEventListener('click', fn);
  return b;
};
const SVG = 'http://www.w3.org/2000/svg';
/** The "opens in a new tab" mark: a drawn arrow, with words for screen readers. */
function extMark() {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 10 10');
  svg.setAttribute('class', 'ext');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', 'M3.5 1.5h5v5M8.5 1.5 1.5 8.5');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.5');
  svg.append(path);
  return [svg, h('span', 'sr', ' (opens in a new tab)')];
}
const extLink = (label, href) => {
  const a = h('a', 'linkbtn', label, extMark());
  a.href = href; a.target = '_blank'; a.rel = 'noopener';
  return a;
};
const money = (c) => `$${(c / 100).toFixed(2)}`;
const cents = (d) => (d == null ? null : Math.round(d * 100));
const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const ends = (iso) => new Date(iso).toLocaleDateString('en-US', {
  weekday: 'long', month: 'long', day: 'numeric', timeZone: TZ,
});
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
}[c]));

/** A promotion prices its products now: Active (as an admin set it) and inside its dates. */
const running = (p, now = Date.now()) => p.status === 'Active'
  && Date.parse(p.startDate) <= now && now < Date.parse(p.endDate);

async function getJson(url) {
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
}

/* ---------- data ---------- */

async function loadCommerce() {
  try {
    const [r, d] = await Promise.all([
      getJson(`${COMMERCE_API}/search/resources/api/v2/products?storeId=${STORE_ID}&limit=500`),
      getJson(`${COMMERCE_API}/wcs/resources/store/${STORE_ID}/promotion`),
    ]);
    state.promotions = d.Promotion || [];
    const promoOf = new Map();
    state.promotions.filter(running)
      .forEach((x) => x.catalogEntryPartNumbers.forEach((pn) => promoOf.set(pn, x)));
    state.products = (r.contents || []).map(toProduct).map((p) => ({
      ...p,
      now: cents(p.now),
      was: cents(p.was),
      promo: p.was ? promoOf.get(p.partNumber) || null : null,
      thumb: `${p.image}?wid=64&hei=64`,
    })).sort((a, b) => a.name.localeCompare(b.name));
    state.err.commerce = false;
  } catch {
    state.err.commerce = true;
  }
  state.loaded = true;
}

/* ---------- the page: products it names, and the prices it has typed ---------- */

function blockName(el) {
  const table = el.closest('table');
  if (table) return clean(table.querySelector('tr')?.textContent).split('(')[0].trim().toLowerCase();
  const b = el.closest('div[class]');
  return b ? b.classList[0] : 'text';
}

/** Where on the page a mention sits, in the author's words: its block's first heading. */
function sectionOf(el) {
  const block = el.closest('table') || el.closest('div[class]');
  const head = block && [...block.querySelectorAll('h1, h2, h3, h4')].find((x) => x !== el && !x.contains(el) && !el.contains(x));
  if (head) return clean(head.textContent);
  const name = blockName(el).replace(/-/g, ' ');
  return name === 'text' ? 'Page text' : `${name[0].toUpperCase()}${name.slice(1)} block`;
}

/** The block cell an element sits in (div form: block > row > cell). */
function cellOf(el) {
  let c = el;
  while (c && c.parentElement && c.parentElement.parentElement) {
    if (c.parentElement.parentElement.matches('div[class]')) return c;
    c = c.parentElement;
  }
  return null;
}

/** What a mention needs: 'price' (typed price commerce no longer has), 'ended', or null. */
function problem(m) {
  if (m.typedNow != null && m.typedNow !== m.p.now) return 'price';
  if (m.typedWas != null && !m.p.was) return 'ended';
  return null;
}

/** Every place the page names a commerce product: a link to its product page, or its exact name. */
function mentions(doc) {
  const byName = new Map();
  state.products.forEach((p) => { byName.set(p.name.toLowerCase(), p); byName.set(p.title.toLowerCase(), p); });
  const bySlug = new Map(state.products.map((p) => [p.slug, p]));
  const out = []; const seen = new Set();
  doc.querySelectorAll('td, th, p, li, h1, h2, h3, h4, div').forEach((el) => {
    if (el.querySelector('td, p, li, h1, h2, h3, h4, div')) return; // leaf containers only
    const link = el.querySelector('a[href*="/tsc/product/"]');
    const slug = link ? slugOf(link.getAttribute('href')) : '';
    const t = clean(el.textContent).toLowerCase();
    const p = (slug && bySlug.get(slug)) || byName.get(t);
    if (!p || seen.has(el)) return;
    seen.add(el);
    // a typed price counts only in another cell of the same block row (item | price | was)
    const cell = el.closest('td') || cellOf(el);
    const tr = cell && cell.parentElement;
    const cells = tr ? [...tr.children].filter((c) => c !== cell) : [];
    const typed = el.tagName === 'LI' ? [] : cells.map((c) => clean(c.textContent))
      .filter((c) => /^\$\s?\d/.test(c))
      .flatMap((c) => [...c.matchAll(/\$\s?([\d,]+(?:\.\d{2})?)/g)].map((m) => Math.round(parseFloat(m[1].replace(/,/g, '')) * 100)));
    const section = sectionOf(el);
    const key = `${p.partNumber}|${section}`;
    const had = out.find((m) => m.key === key);
    if (had) {
      if (had.typedNow == null && typed.length) Object.assign(had, { typedNow: typed[0], typedWas: typed[1] ?? null });
      if (slug) had.linked = true;
      return;
    }
    out.push({
      key, p, section, linked: !!slug, typedNow: typed[0] ?? null, typedWas: typed[1] ?? null,
    });
  });
  return out;
}

async function showPublished(path) {
  const res = await fetch(`${path}.plain.html`).catch(() => null);
  state.err.page = !res || !res.ok;
  const html = state.err.page ? '' : await res.text();
  state.doc = new DOMParser().parseFromString(html, 'text/html');
  render();
}

/* ---------- inserting a product reference ---------- */

const refHtml = (p) => `<a href="${esc(p.href)}">${esc(p.name)}</a>`;
const canInsert = () => typeof state.actions?.sendHTML === 'function';

function say(kind, text) { state.toast = { kind, text }; render(); }

function insert(p) {
  try {
    state.actions.sendHTML(refHtml(p));
    say('done', `Inserted ${p.name} at the cursor. In a Product carousel it shows commerce's price.`);
  } catch (e) {
    say('fail', `Couldn't insert ${p.name}: ${e.message}. Put the cursor in the page and try again.`);
  }
}

/** The Product carousel the cursor is in, in the live document: { index, block, title } or null. */
function selectedCarousel() {
  const at = state.selection?.blockIndex;
  if (!state.live || at == null || at < 0) return null;
  const doc = new DOMParser().parseFromString(state.liveHtml, 'text/html');
  const block = [...doc.querySelectorAll('div[data-block-index]')][at];
  if (!block || !block.classList.contains('product-carousel')) return null;
  const title = clean(block.querySelector('h1, h2, h3, h4')?.textContent) || 'Product carousel';
  return { index: at, block, title };
}

/** Adds the product as a new row of the selected carousel, through the editor (guarded replace). */
async function addToCarousel(p) {
  const found = selectedCarousel();
  if (!found) { say('fail', 'Click inside a Product carousel in the page first.'); return; }
  if (state.editable === false) { say('fail', 'This page is read-only in the editor.'); return; }
  const block = found.block.cloneNode(true);
  const has = [...block.querySelectorAll('a')].some((a) => slugOf(a.getAttribute('href')) === p.slug);
  if (has) { say('done', `${p.name} is already in ${found.title}.`); return; }
  const make = (tag) => block.ownerDocument.createElement(tag);
  const [rowEl, cell, para, link] = [make('div'), make('div'), make('p'), make('a')];
  link.href = p.href;
  link.textContent = p.name;
  para.append(link);
  cell.append(para);
  rowEl.append(cell);
  block.append(rowEl);
  block.removeAttribute('data-block-index');
  block.querySelectorAll('[data-block-index]').forEach((n) => n.removeAttribute('data-block-index'));
  try {
    const result = await state.actions.sendHTML(block.outerHTML, {
      replace: true,
      expected: { html: state.liveHtml, blockIndex: found.index },
    });
    if (!result?.ok) throw new Error(result?.error || 'no response');
    await state.actions.saveDocument?.();
    say('done', `Added ${p.name} to ${found.title}. It shows first, with commerce's price, in preview.`);
  } catch (e) {
    say('fail', `Couldn't add ${p.name} (${e.message}): the page changed. Click inside the carousel again.`);
  }
}

function draggable(el, p) {
  if (typeof state.actions?.makeDraggable !== 'function') return;
  el.classList.add('drag');
  state.actions.makeDraggable({
    element: el,
    getData: () => ({ data: { 'text/html': refHtml(p), 'text/plain': p.name } }),
    onResult: ({ ok, error }) => {
      if (ok) say('done', `Added ${p.name} to the page. A carousel shows it only if it is in one of the carousel's rows.`);
      else if (error !== 'cancelled') say('fail', `Couldn't drop ${p.name} there (${error}). Try a table cell or paragraph.`);
    },
  }).then((dispose) => state.drags.push(dispose)).catch(() => {});
}

/* ---------- parts ---------- */

function priceLine(p) {
  return h(
    'div',
    'price',
    h('b', '', money(p.now)),
    p.was ? h('s', '', money(p.was)) : null,
    p.was ? h('span', 'save', `Save ${money(p.was - p.now)}`) : null,
  );
}
const promoLine = (p) => (p.promo ? h('p', '', `${p.promo.promotionName}, until ${ends(p.promo.endDate)}`) : null);
const shortPrice = (p) => (p.was ? `${money(p.now)}, was ${money(p.was)}` : money(p.now));

function thumb(p) {
  const img = h('img', 'thumb');
  img.src = p.thumb; img.alt = ''; img.width = 32; img.height = 32; img.loading = 'lazy';
  return img;
}

/** A row that opens: thumbnail, name, one line under it, marks on the right; details below. */
function row({
  key, p, sub, marks, detail, onOpen,
}) {
  const open = state.open === key;
  const li = h('li', `row${open ? ' open' : ''}`);
  const head = btn('rhead', '', () => {
    state.open = open ? null : key;
    onOpen?.(!open);
    render();
  }, `row-${key}`);
  head.setAttribute('aria-expanded', String(open));
  head.title = p.partNumber;
  head.append(thumb(p), h('span', 'rtext', h('span', 'what', p.name), h('span', 'heading', sub)), h('span', 'marks', marks));
  li.append(head);
  if (open) li.append(h('div', 'detail', detail));
  return li;
}

function check(kind, text, action) {
  const c = h('div', `check ${kind}`, h('p', '', text));
  if (action) c.append(action);
  return c;
}

const retry = (label, fn) => btn('linkbtn', label, async () => { await fn(); render(); }, `retry-${label}`);

/* ---------- On this page ---------- */

function mentionRow(m) {
  const pr = problem(m);
  let mark = h('span', 'mark', 'No typed price');
  if (pr === 'price') mark = h('span', 'mark up', `Page says ${money(m.typedNow)}`);
  else if (pr === 'ended') mark = h('span', 'mark up', 'Deal ended');
  else if (m.typedNow != null) mark = h('span', 'mark', 'Matches');
  const detail = [
    priceLine(m.p),
    promoLine(m.p),
    pr === 'price' ? h('p', 'note', `The page has ${money(m.typedNow)} typed; commerce says ${money(m.p.now)}. Update the typed price.`) : null,
    pr === 'ended' ? h('p', 'note', `The page still shows a was price of ${money(m.typedWas)}; commerce has ended the deal. Remove the was price.`) : null,
    h('p', 'dim', `In: ${m.section}${m.linked ? ' · linked to its product page' : ''}`),
    h('div', 'links', extLink('Product page', m.p.href)),
  ];
  return row({
    key: m.key, p: m.p, sub: pr ? m.section : shortPrice(m.p), marks: [mark, m.linked ? h('span', 'here', 'Linked') : null], detail,
  });
}

function pageTab() {
  if (state.err.page) {
    return [check('error', `Couldn't read ${state.path}. The panel can't tell which products it names.`, retry('Retry', () => showPublished(state.path)))];
  }
  if (!state.doc) return [h('p', 'gets', 'Reading the page…')];
  const intro = h('p', 'gets', state.live
    ? 'Products this page names. Product carousels show commerce\'s price; fix any price typed into the page that is out of date.'
    : `Products the published ${state.path} names. Open this panel from the editor to follow your edits.`);
  const found = mentions(state.doc);
  if (!found.length) return [intro, check('ok', 'This page names no commerce products. Add one from Products.')];
  const todo = found.filter(problem);
  const fine = found.filter((m) => !problem(m));
  const out = [intro];
  if (todo.length) {
    out.push(check('warn', `${todo.length} of ${plural(found.length, 'product mention')} need an update.`));
    out.push(h('ul', 'rows', todo.map(mentionRow)));
  } else if (found.some((m) => m.typedNow != null)) {
    out.push(check('ok', `${plural(found.length, 'product mention')}, every typed price matches commerce.`));
  } else {
    out.push(check('ok', `${plural(found.length, 'product mention')}, none with a typed price to keep up to date.`));
  }
  // the rest, grouped by where they sit on the page; folded away when something needs fixing
  const groups = h('div', '');
  [...new Set(fine.map((m) => m.section))].forEach((s) => {
    groups.append(h('h2', 'grp', s), h('ul', 'rows', fine.filter((m) => m.section === s).map(mentionRow)));
  });
  if (!fine.length) return out;
  if (!todo.length) { out.push(groups); return out; }
  const more = h('details', 'more', h('summary', '', `${fine.length} more, nothing to update`), groups);
  more.open = fine.some((m) => m.key === state.open);
  out.push(more);
  return out;
}

/* ---------- Products ---------- */

function productsTab() {
  const input = h('input', 'field');
  input.type = 'search'; input.placeholder = 'Search products'; input.value = state.q; input.dataset.key = 'q';
  input.setAttribute('aria-label', 'Search commerce products');
  input.oninput = () => { state.q = input.value; render(); };
  const only = btn('ichip', 'On a deal only', () => { state.dealsOnly = !state.dealsOnly; render(); }, 'deals');
  only.setAttribute('aria-pressed', String(state.dealsOnly));
  const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (p) => words.every((w) => `${p.name} ${p.partNumber}`.toLowerCase().includes(w));
  const all = state.products.filter((p) => hit(p) && (!state.dealsOnly || p.was));
  const list = h('ul', 'rows');
  all.slice(0, SHOWN).forEach((p) => {
    const li = row({
      key: `p|${p.partNumber}`,
      p,
      sub: shortPrice(p),
      marks: [p.was ? h('span', 'mark ok', 'On a deal') : null],
      detail: [priceLine(p), promoLine(p), h('p', 'dim', `Part number ${p.partNumber}`), h('div', 'links', extLink('Product page', p.href))],
      onOpen: (opened) => { state.picked = opened ? p : null; },
    });
    draggable(li, p);
    list.append(li);
  });
  const none = state.q ? `No product matches "${state.q}".` : 'No product is on a deal.';
  return [
    h('p', 'gets', canInsert()
      ? 'Click inside a Product carousel in the page, then pick a product to add it there with today\'s price. Or insert it at the cursor as a link to its product page.'
      : 'The commerce catalogue. Open this panel from the editor to add products.'),
    input,
    h('div', 'filters', only),
    all.length ? list : check('ok', none),
    all.length > SHOWN ? h('p', 'foot', `Showing ${SHOWN} of ${all.length}. Refine the search to see the rest.`) : null,
  ];
}

/* ---------- Promotions ---------- */

function productNames(items) {
  const names = items.map((p) => p.name);
  return names.slice(0, 6).join(' · ') + (names.length > 6 ? ` · ${names.length - 6} more` : '');
}

function promotionsTab() {
  const out = [h('p', 'gets', 'Commerce sets each deal: products, price and end date. End one and its products go back to the regular price everywhere commerce is read.')];
  if (!state.promotions.length) { out.push(check('ok', 'Commerce has no promotions.')); return out; }
  state.promotions.forEach((d) => {
    const active = running(d);
    const items = state.products.filter((p) => p.promo?.promotionId === d.promotionId);
    out.push(h(
      'section',
      'promo',
      h('h2', '', d.promotionName, h('span', `mark ${active ? 'ok' : 'up'}`, active ? 'Running' : 'Ended')),
      h('p', 'gets', `${active ? plural(items.length, 'product') : 'No products while ended'} · until ${ends(d.endDate)}`),
      d.adminDescription ? h('p', 'dim', d.adminDescription) : null,
      active && items.length ? h('p', 'gets', productNames(items)) : null,
      h('div', 'links', extLink('Change the deal in commerce', `${COMMERCE_API}/admin`)),
    ));
  });
  return out;
}

/* ---------- frame: header, body, dock ---------- */

const TABS = [['page', 'On this page'], ['products', 'Products'], ['promotions', 'Promotions']];

function renderTop(root) {
  const top = h('header', 'top');
  top.append(h('div', 'bar', h('span', `status${state.live ? ' on' : ''}`, state.live ? `Following your edits to ${state.path}` : `Published ${state.path}`)));
  const bar = h('div', 'tabs');
  bar.setAttribute('role', 'tablist');
  bar.setAttribute('aria-label', 'Commerce');
  TABS.forEach(([id, label], k) => {
    const t = btn('tab', label, () => { state.tab = id; state.open = null; render(); }, `tab-${id}`);
    t.id = `tab-${id}`;
    t.setAttribute('role', 'tab');
    t.setAttribute('aria-selected', String(state.tab === id));
    t.setAttribute('aria-controls', 'panel');
    t.tabIndex = state.tab === id ? 0 : -1;
    t.addEventListener('keydown', (ev) => {
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      const next = TABS[(k + (ev.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length][0];
      state.tab = next; state.open = null;
      render();
      app.querySelector(`[data-key="tab-${next}"]`)?.focus();
    });
    bar.append(t);
  });
  top.append(bar);
  root.append(top);
}

function renderBody(root) {
  const body = h('div', 'body');
  body.id = 'panel';
  body.setAttribute('role', 'tabpanel');
  body.setAttribute('aria-labelledby', `tab-${state.tab}`);
  if (state.err.commerce) {
    body.append(check('error', 'Couldn\'t reach commerce. Product carousels show their product links until it is back.', retry('Retry', loadCommerce)));
  } else if (!state.loaded) {
    body.append(h('p', 'gets', 'Reading commerce…'));
  } else {
    const views = { page: pageTab, products: productsTab, promotions: promotionsTab };
    body.append(...views[state.tab]().filter(Boolean));
  }
  root.append(body);
}

function renderDock(root) {
  const t = state.toast;
  const pick = state.tab === 'products' && canInsert() && state.picked;
  if (!t && !pick) return;
  const dock = h('footer', 'dock');
  if (t) {
    const box = h('div', `toast ${t.kind}`, h('p', '', t.text));
    box.setAttribute('role', 'status');
    box.append(h('div', 'tacts', btn('linkbtn', 'Dismiss', () => { state.toast = null; render(); }, 'dismiss')));
    dock.append(box);
  }
  if (pick) {
    const carousel = selectedCarousel();
    if (carousel) {
      dock.append(
        btn('primary', `Add to ${carousel.title}`, () => addToCarousel(pick), 'add'),
        btn('linkbtn', 'Insert at the cursor instead', () => insert(pick), 'insert'),
      );
    } else {
      dock.append(
        btn('primary', `Insert ${pick.name} at the cursor`, () => insert(pick), 'insert'),
        h('p', 'foot', 'To add it to a Product carousel, click inside the carousel in the page first.'),
      );
    }
  }
  root.append(dock);
}

function render() {
  const key = document.activeElement?.dataset?.key;
  const pos = document.activeElement?.selectionStart;
  state.drags.splice(0).forEach((d) => { try { d(); } catch { /* gone */ } });
  app.replaceChildren();
  renderTop(app);
  renderBody(app);
  renderDock(app);
  if (key) {
    const el = app.querySelector(`[data-key="${CSS.escape(key)}"]`);
    if (el) { el.focus(); if (pos != null && el.setSelectionRange) el.setSelectionRange(pos, pos); }
  }
}

/* ---------- start ---------- */

async function boot() {
  render();
  const commerce = loadCommerce().then(render);
  const inFrame = window.parent !== window;
  if (!inFrame || params.has('path')) {
    state.path = params.get('path') || '/index';
    await commerce; await showPublished(state.path);
    return;
  }
  const nx = params.get('nx') ? `https://${params.get('nx')}--da-nx--adobe.aem.live` : EW;
  const timer = setTimeout(() => {
    app.append(h('p', 'check error', 'No handshake from Experience Workspace after 8s. Open this from the tool panel; header-rewriting extensions and Grammarly break the handshake.'));
  }, 8000);
  const { default: DA_SDK } = await import(`${nx}/nx/utils/sdk.js`);
  const sdk = await DA_SDK;
  clearTimeout(timer);
  state.actions = sdk.actions;
  state.path = (sdk.context || sdk.project || {}).path || '/index';
  await commerce;
  if (typeof sdk.actions?.subscribeLiveDocument === 'function') {
    sdk.actions.subscribeLiveDocument(({ html, selection, editable }) => {
      state.live = true;
      state.err.page = false;
      state.liveHtml = html;
      state.selection = selection || null;
      if (typeof editable === 'boolean') state.editable = editable;
      state.doc = new DOMParser().parseFromString(html, 'text/html');
      render();
    });
    setTimeout(() => { if (!state.doc) showPublished(state.path); }, 2500);
  } else {
    await showPublished(state.path);
  }
}

boot().catch((e) => app.append(h('p', 'check error', `Could not start: ${e.message}`)));
