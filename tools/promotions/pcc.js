/* eslint-disable no-use-before-define, max-len, no-nested-ternary, no-await-in-loop -- one-file tool page; functions are hoisted */
/*
 * Promotion control center for TSC.
 *
 * Ported from keepthebyte/weeks-table tools/promotions, whose timeline (ticks, drag to zoom, boundary
 * labels, details cards) is adapted from the Vitamix commerce admin's Promotion Control Center
 * (aemsites/vitamix, branch product-admin, Apache-2.0). The sources and checks here are TSC's:
 *   - commerce: promotions from the HCL Commerce API (the demo mock), with their start and end dates
 *   - claim:    page wording that claims a deal ("20% off", "save $", "on sale") next to product links
 *   - copy:     dated wording on the pages ("November 23–29, 2026", "through November 29")
 * "Check the site at" works out what each source says at that moment and what would be wrong.
 * "Check the live site" asks the admin API whether each page's live copy is behind its preview, and
 * the source API whether the page was edited since its preview (which these checks can't see yet).
 */

import {
  COMMERCE_API, STORE_ID, slugOf, toProduct,
} from '../../scripts/commerce.js';
import {
  TZ, TZ_LABEL, WEEKDAYS, MONTHS, civil, civilToMs, norm, findDates, CLAIM, ENDS_HEADER,
} from './dates.js';

const COMMERCE_ADMIN = `${COMMERCE_API}/admin`;
const ORG = 'aemxsc';
const REPO = 'tsc';
// the pages that carry dated or deal wording: the homepage, the cohort homepage and the Black Friday pages
const PAGES = [
  '/index',
  '/new',
  '/new/black-friday-now',
  '/new/black-friday/backyard-homesteader',
  '/new/black-friday/pet-centered-family',
  '/new/black-friday/property-maintainer',
  '/new/black-friday/small-ranch-operator',
];

// colours are CSS: .src-<key> sets --c (S2 categorical colours, pcc.css)
const SOURCES = [
  { key: 'commerce', label: 'Commerce promotions' },
  { key: 'claim', label: 'Wording that claims a deal' },
  { key: 'copy', label: 'Dated copy on pages' },
];

// The Experience Workspace host this tool was opened from, so edit links stay in it.
const EW_HOSTS = ['https://da.live', 'https://author.aem.live'];
const EW = (() => {
  const seen = [...(window.location.ancestorOrigins || [])];
  try {
    if (document.referrer) seen.push(new URL(document.referrer).origin);
  } catch { /* no referrer */ }
  return seen.find((o) => EW_HOSTS.includes(o)) || EW_HOSTS[0];
})();
const pageUrl = (path) => (EW === 'https://author.aem.live'
  ? `${EW}/canvas#/${ORG}/${REPO}${path}`
  : `https://da.live/edit#/${ORG}/${REPO}${path}`);

const HOUR = 3600000;
const DAY = 24 * HOUR;
const MIN_ZOOM_MS = 2 * HOUR;
const TICK_UNITS = [
  { kind: 'hour', n: 1, ms: HOUR }, { kind: 'hour', n: 3, ms: 3 * HOUR },
  { kind: 'hour', n: 6, ms: 6 * HOUR }, { kind: 'hour', n: 12, ms: 12 * HOUR },
  { kind: 'day', n: 1, ms: DAY }, { kind: 'day', n: 2, ms: 2 * DAY }, { kind: 'day', n: 7, ms: 7 * DAY },
];
const MAX_TICKS = 16;

const timelineEl = document.querySelector('#pcc-timeline');
const rangeEl = document.querySelector('#pcc-range');
const detailsEl = document.querySelector('#pcc-details');
const backButton = document.querySelector('#pcc-zoom-back');
const atInput = document.querySelector('#pcc-at');
const issuesEl = document.querySelector('#pcc-issues');
const summaryEl = document.querySelector('#pcc-summary');

const state = {
  promos: [], // commerce promotions
  products: new Map(), // partNumber -> { name, href, slug, regular, sale, discountId }
  bySlug: new Map(), // product-page slug -> partNumber
  pages: [], // { path, rows: [{ text, slugs, endsHint }] }
  items: [],
  status: new Map(),
  sources: new Set(SOURCES.map((s) => s.key)),
  view: null,
  history: [],
  at: Date.now(),
  live: null, // results of the live check
  published: new Map(), // path -> { preview, live } (from the live check)
  pending: 0,
};

/* ---------- Central time ---------- */

const ZONE = new Intl.DateTimeFormat('en-US', { timeZone: TZ, timeZoneName: 'short' });
function zoneName(ms) {
  return ZONE.formatToParts(new Date(ms)).find((p) => p.type === 'timeZoneName')?.value || '';
}
function fmt(ms, withZone = true) {
  if (ms == null) return 'open';
  const c = civil(ms);
  const t = `${c.h % 12 || 12}${c.mi ? `:${String(c.mi).padStart(2, '0')}` : ''} ${c.h < 12 ? 'am' : 'pm'}`;
  return `${WEEKDAYS[c.wd]}, ${MONTHS[c.mo - 1]} ${c.d}, ${t}${withZone ? ` ${zoneName(ms)}` : ''}`;
}
function fmtDay(ms) {
  const c = civil(ms);
  return `${WEEKDAYS[c.wd]}, ${MONTHS[c.mo - 1]} ${c.d}`;
}
function toInputValue(ms) {
  const c = civil(ms);
  const z = (n) => String(n).padStart(2, '0');
  return `${c.y}-${z(c.mo)}-${z(c.d)}T${z(c.h)}:${z(c.mi)}`;
}
function fromInputValue(v) {
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(v || '');
  return m ? civilToMs({
    y: +m[1], mo: +m[2], d: +m[3], h: +m[4], mi: +m[5],
  }) : null;
}
function defaultView() {
  const t = civil(Date.now());
  const s = norm(t.y, t.mo, t.d - 14);
  const e = norm(t.y, t.mo, t.d + 28);
  return { start: civilToMs(s), end: civilToMs(e) };
}
function formatDuration(ms) {
  const days = Math.round(ms / DAY);
  if (days >= 14 && days % 7 === 0) return `${days / 7} weeks`;
  if (days >= 1) return `${days} day${days === 1 ? '' : 's'}`;
  return `${Math.round(ms / HOUR)} hours`;
}

/* ---------- loading ---------- */

function setStatus(key, text, error = false) {
  state.status.set(key, { text, error });
  const all = [...state.status.values()];
  document.querySelector('#pcc-status-list').replaceChildren(...all.map((s) => el('li', s.error ? 'pcc-status-error' : '', s.text)));
  const problems = all.filter((s) => s.error).map((s) => s.text);
  const notice = document.querySelector('#pcc-notice');
  notice.textContent = problems.join(' · ');
  notice.hidden = !problems.length;
  renderLoad();
}

/** The header's load state: what is loading, or a green dot and the counts once everything is in. */
function renderLoad() {
  const load = document.querySelector('#pcc-load');
  const loading = state.pending > 0 || [...state.status.values()].some((s) => s.text.endsWith('loading…'));
  const ok = !loading && [...state.status.values()].every((s) => !s.error);
  load.classList.toggle('on', ok);
  load.textContent = loading ? 'Loading commerce and pages…'
    : `${state.promos.length} promotions · ${state.products.size} products · ${state.pages.length} pages`;
  load.title = [...state.status.values()].map((s) => s.text).join('\n');
}

async function getJson(url) {
  const resp = await fetch(url, { cache: 'no-store' });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return resp.json();
}

const money = (cents) => (cents == null ? '—' : `$${(cents / 100).toFixed(2)}`);
const cents = (dollars) => (dollars == null ? null : Math.round(dollars * 100));
const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();

function runningAt(p, t) {
  return p.active && (p.start == null || p.start <= t) && (p.end == null || t < p.end);
}

async function loadCommerce() {
  setStatus('commerce', 'Commerce: loading…');
  const [products, promotions] = await Promise.all([
    getJson(`${COMMERCE_API}/search/resources/api/v2/products?storeId=${STORE_ID}&limit=500`),
    getJson(`${COMMERCE_API}/wcs/resources/store/${STORE_ID}/promotion`),
  ]);
  state.promos = (promotions.Promotion || []).map((d) => ({
    id: d.promotionId,
    key: d.promotionId,
    name: d.promotionName || d.promotionId,
    description: d.adminDescription || '',
    active: d.status === 'Active',
    start: d.startDate ? Date.parse(d.startDate) : null,
    end: d.endDate ? Date.parse(d.endDate) : null,
    skus: d.catalogEntryPartNumbers || [],
  }));
  state.products.clear();
  state.bySlug.clear();
  const now = Date.now();
  (products.contents || []).map(toProduct).forEach((p) => {
    // the catalogue prices products as of now: a deal shows as a list (was) price above the offer
    const promo = p.was ? state.promos.find((x) => x.skus.includes(p.partNumber) && runningAt(x, now)) : null;
    state.products.set(p.partNumber, {
      name: p.name,
      href: p.href,
      slug: p.slug,
      regular: cents(p.was ?? p.now),
      sale: p.was ? cents(p.now) : null,
      discountId: promo?.id || null,
    });
    state.bySlug.set(p.slug, p.partNumber);
  });
  setStatus('commerce', `Commerce: ${state.promos.length} promotions, ${state.products.size} products (${COMMERCE_API.replace('https://', '')})`);
}

/** A page as rows of text: each block row (cells joined), and each paragraph, heading or list outside blocks. */
function pageRows(doc) {
  const rows = [];
  const slugs = (node) => [...node.querySelectorAll('a[href]')].map((a) => slugOf(a.getAttribute('href'))).filter(Boolean);
  doc.body.querySelectorAll(':scope > div').forEach((section) => {
    [...section.children].forEach((node) => {
      if (node.matches('div[class]')) {
        const name = node.classList[0];
        if (name === 'section-metadata' || name === 'metadata') return;
        const [head, ...rest] = [...node.children];
        const cells = (r) => [...r.children].map((c) => clean(c.textContent)).filter(Boolean);
        // a column headed "Valid through" makes every date under it an end date
        const endsHint = head ? cells(head).some((t) => t.length < 40 && ENDS_HEADER.test(t)) : false;
        [head, ...rest].filter(Boolean).forEach((r, i) => rows.push({
          text: cells(r).join(' · '), slugs: slugs(r), endsHint: i > 0 && endsHint,
        }));
      } else {
        const text = clean(node.textContent);
        if (text) rows.push({ text, slugs: slugs(node), endsHint: false });
      }
    });
  });
  return rows;
}

async function loadPages() {
  setStatus('pages', 'Pages: loading…');
  const results = await Promise.all(PAGES.map(async (path) => {
    const resp = await fetch(`${path}.plain.html`, { cache: 'no-store' });
    if (!resp.ok) return { path, error: `HTTP ${resp.status}` };
    const doc = new DOMParser().parseFromString(await resp.text(), 'text/html');
    doc.querySelectorAll('script, style').forEach((n) => n.remove());
    return { path, rows: pageRows(doc) };
  }));
  state.pages = results.filter((p) => p.rows);
  const failed = results.filter((p) => p.error);
  if (failed.length) setStatus('pages', `Pages: couldn't read ${failed.map((p) => `${p.path} (${p.error})`).join(', ')}`, true);
  else setStatus('pages', `Pages (preview): ${PAGES.join(', ')}`);
}

/* ---------- deriving the rows ---------- */

const yearOf = () => civil(state.at).y;

function promosFor(sku) {
  return state.promos.filter((p) => p.active && p.skus.includes(sku));
}

function windowOf(promos) {
  if (!promos.length) return { start: null, end: null, none: true };
  const starts = promos.map((p) => p.start ?? -Infinity);
  const ends = promos.map((p) => p.end ?? Infinity);
  const start = Math.min(...starts);
  const end = Math.max(...ends);
  return { start: start === -Infinity ? null : start, end: end === Infinity ? null : end };
}

/** Up to `n` characters of `text` around `phrase`, on word boundaries. */
function around(text, phrase, n = 70) {
  const at = Math.max(0, text.indexOf(phrase));
  const pad = Math.max(0, Math.floor((n - phrase.length) / 2));
  let s = Math.max(0, at - pad);
  let e = Math.min(text.length, at + phrase.length + pad);
  if (s > 0) s = text.indexOf(' ', s) + 1 || s;
  if (e < text.length) e = text.lastIndexOf(' ', e) > at + phrase.length ? text.lastIndexOf(' ', e) : e;
  return `${s > 0 ? '…' : ''}${text.slice(s, e).trim()}${e < text.length ? '…' : ''}`;
}

/** The pages that link a product (by part number), for the details table and the "no page" check. */
function pagesLinking(sku) {
  const slug = state.products.get(sku)?.slug;
  return state.pages.filter((p) => p.rows.some((r) => r.slugs.includes(slug))).map((p) => p.path);
}

function copyItems(page) {
  const items = [];
  const base = {
    source: 'copy', where: page.path, page, edit: pageUrl(page.path), editLabel: 'Edit the page', stale: true,
  };
  const ranges = new Map();
  const ends = new Map();
  const days = [];
  page.rows.forEach((row) => {
    findDates(row.text, yearOf()).forEach((d) => {
      const ctx = around(row.text, d.phrase);
      if (d.kind === 'range') {
        const k = `${d.start}-${d.end}`;
        if (!ranges.has(k)) ranges.set(k, { ...d, ctxs: [] });
        ranges.get(k).ctxs.push(ctx);
      } else if (d.endsBy || row.endsHint) {
        if (!ends.has(d.end)) ends.set(d.end, { ...d, ctxs: [] });
        ends.get(d.end).ctxs.push(ctx);
      } else {
        days.push({ ...d, ctx });
      }
    });
  });
  [...ranges.values()].forEach((d, i) => items.push({
    ...base,
    id: `p:${page.path}:r${i}`,
    label: `“${d.phrase}”${d.ctxs.length > 1 ? ` ×${d.ctxs.length}` : ''}`,
    start: d.start,
    end: d.end,
    copy: { kind: 'range', phrase: d.phrase, start: d.start, end: d.end, ctxs: d.ctxs },
  }));
  [...ends.values()].forEach((d, i) => items.push({
    ...base,
    id: `p:${page.path}:e${i}`,
    label: `Ends ${d.phrase}${d.ctxs.length > 1 ? ` (${d.ctxs.length} places)` : ''}`,
    start: null,
    end: d.end,
    copy: { kind: 'ends', phrase: d.phrase, end: d.end, ctxs: d.ctxs },
  }));
  if (days.length) {
    const sorted = days.sort((a, b) => a.end - b.end);
    items.push({
      ...base,
      id: `p:${page.path}:days`,
      label: `${sorted.length} other date${sorted.length === 1 ? '' : 's'}`,
      start: sorted[0].end - DAY,
      end: sorted[sorted.length - 1].end,
      copy: { kind: 'days', days: sorted },
    });
  }
  return items;
}

function claimItems(page) {
  return page.rows.flatMap((row, i) => {
    const m = CLAIM.exec(row.text);
    const skus = [...new Set(row.slugs.map((s) => state.bySlug.get(s)).filter(Boolean))];
    if (!m || !skus.length) return [];
    const promos = [...new Set(skus.flatMap(promosFor))];
    return [{
      source: 'claim',
      id: `k:${page.path}:${i}`,
      label: `“${around(row.text, m[0], 60)}”`,
      where: page.path,
      claim: around(row.text, m[0], 90),
      skus,
      promos,
      ...windowOf(promos),
      stale: true,
      edit: pageUrl(page.path),
      editLabel: 'Edit the page',
    }];
  });
}

function buildItems() {
  const items = [];
  state.promos.forEach((p) => items.push({
    source: 'commerce',
    id: `c:${p.key}`,
    label: p.name,
    where: `${p.skus.length} products`,
    start: p.start,
    end: p.end,
    promo: p,
    inactive: !p.active,
    edit: COMMERCE_ADMIN,
    editLabel: 'Open commerce',
  }));
  state.pages.forEach((page) => items.push(...claimItems(page), ...copyItems(page)));
  state.items = items;
}

/* ---------- checks at a moment ---------- */

function checksAt(t) {
  const out = [];
  const running = state.promos.filter((p) => runningAt(p, t));
  state.items.forEach((item) => {
    if (item.source === 'claim') {
      const on = item.promos.filter((p) => runningAt(p, t));
      if (!on.length) {
        const names = item.skus.slice(0, 3).map((s) => state.products.get(s)?.name || s).join(', ');
        out.push({
          level: 'error', item, title: `${item.where} says “${item.claim.slice(0, 90)}”`, text: `At this moment no promotion in commerce covers ${names}. The wording is authored, so it stays on the page until someone changes it.`,
        });
      }
    }
    if (item.source === 'copy') {
      const { copy } = item;
      if (copy.kind === 'range' && t < copy.start) {
        out.push({
          level: 'warn', item, title: `${item.where} says “${copy.phrase}”`, text: 'That deal hasn’t started yet at this moment.',
        });
      } else if (copy.kind === 'range' && t >= copy.end) {
        out.push({
          level: 'error', item, title: `${item.where} says “${copy.phrase}”${copy.ctxs.length > 1 ? ` in ${copy.ctxs.length} places` : ''}`, text: `That deal is over at this moment. Update or remove: ${copy.ctxs[0]}`,
        });
      } else if (copy.kind === 'ends' && t >= copy.end) {
        out.push({
          level: 'error', item, title: `${item.where}: ${copy.ctxs.length === 1 ? 'a deal runs' : `${copy.ctxs.length} deals run`} through ${copy.phrase}`, text: `That date has passed at this moment. Update or remove: ${copy.ctxs.slice(0, 2).join('  ')}${copy.ctxs.length > 2 ? ` and ${copy.ctxs.length - 2} more` : ''}`,
        });
      } else if (copy.kind === 'days') {
        const past = copy.days.filter((d) => t >= d.end);
        if (past.length) {
          out.push({
            level: 'warn', item, title: `${item.where}: ${past.length} of ${copy.days.length} other dates are in the past at this moment`, text: past.map((d) => `“${d.ctx}”`).slice(0, 3).join('  ') + (past.length > 3 ? ` and ${past.length - 3} more` : ''),
          });
        }
      }
    }
  });
  running.forEach((p) => {
    if (!p.skus.some((sku) => pagesLinking(sku).length)) {
      out.push({
        level: 'info', item: state.items.find((i) => i.id === `c:${p.key}`), title: `${p.name} runs with no page showing it`, text: 'None of its products is on these pages. Add some to a Product carousel from the Commerce panel.',
      });
    }
  });
  const rank = {
    error: 0, warn: 1, info: 2, ok: 3,
  };
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}

/* ---------- rendering ---------- */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function pickTickUnit(rangeMs) {
  return TICK_UNITS.find((u) => rangeMs / u.ms <= MAX_TICKS) || TICK_UNITS[TICK_UNITS.length - 1];
}
function buildTicks(view) {
  const unit = pickTickUnit(view.end - view.start);
  const c0 = civil(view.start);
  let c = unit.kind === 'hour'
    ? { ...c0, h: Math.floor(c0.h / unit.n) * unit.n, mi: 0 }
    : norm(c0.y, c0.mo, unit.n === 7 ? c0.d - ((c0.wd + 6) % 7) : c0.d);
  const ticks = [];
  for (let guard = 0; guard < 400; guard += 1) {
    const ms = civilToMs(c);
    if (ms > view.end) break;
    if (ms >= view.start) {
      const cc = civil(ms);
      const label = unit.kind === 'hour' && (ticks.length && cc.h !== 0)
        ? `${cc.h % 12 || 12} ${cc.h < 12 ? 'am' : 'pm'}`
        : `${WEEKDAYS[cc.wd]} ${cc.d === 1 || !ticks.length ? `${MONTHS[cc.mo - 1]} ` : ''}${cc.d}`;
      ticks.push({ ms, label });
    }
    c = unit.kind === 'hour' ? norm(c.y, c.mo, c.d, c.h + unit.n) : norm(c.y, c.mo, c.d + unit.n);
  }
  return ticks;
}
/** Weekends (Sat 00:00 to Mon 00:00) inside the view; none past ten weeks, where they'd be noise. */
function weekends(view) {
  if (view.end - view.start > 70 * DAY) return [];
  const out = [];
  const c = civil(view.start);
  let sat = norm(c.y, c.mo, c.d + ((6 - c.wd + 7) % 7) - 7);
  for (let guard = 0; guard < 20; guard += 1) {
    const s = civilToMs(sat);
    if (s > view.end) break;
    const e = civilToMs(norm(sat.y, sat.mo, sat.d + 2));
    if (e > view.start) out.push([s, e]);
    sat = norm(sat.y, sat.mo, sat.d + 7);
  }
  return out;
}
function pct(ms, view) {
  return ((ms - view.start) / (view.end - view.start)) * 100;
}

function visibleItems(view) {
  const order = (i) => SOURCES.findIndex((s) => s.key === i.source);
  return state.items
    .filter((i) => state.sources.has(i.source))
    .filter((i) => ((i.end ?? Infinity) >= view.start && (i.start ?? -Infinity) <= view.end) || i.stale || i.none)
    .sort((a, b) => order(a) - order(b) || (a.start ?? a.end ?? -Infinity) - (b.start ?? b.end ?? -Infinity) || String(a.label).localeCompare(b.label));
}

function bar(view, s, e, cls, title) {
  const left = Math.max(0, pct(s ?? view.start, view));
  const right = Math.min(100, pct(e ?? view.end, view));
  if (right <= 0 || left >= 100 || right <= left) return null;
  const b = el('div', `pcc-bar ${cls}`);
  if (s == null || s < view.start) b.classList.add('pcc-bar-open-start');
  if (e == null || e > view.end) b.classList.add('pcc-bar-open-end');
  b.style.left = `${left}%`;
  b.style.width = `${Math.max(right - left, 0.3)}%`;
  b.title = title;
  return b;
}

function renderRow(item, view, flagged) {
  const row = el('div', `pcc-row src-${item.source}${flagged ? ' pcc-row-flag' : ''}`);
  row.dataset.itemId = item.id;
  const label = el('div', 'pcc-label');
  label.append(el('span', 'pcc-swatch'), el('span', 'pcc-where', item.where), el('span', 'pcc-name', item.label));
  label.title = `${item.label}\n${fmt(item.start)} → ${fmt(item.end)}`;
  const track = el('div', 'pcc-track');
  const now = state.at;
  const status = (item.start != null && item.start > now) ? 'future' : (item.end != null && item.end <= now) ? 'past' : 'current';
  const title = `${item.label}\n${fmt(item.start)} → ${fmt(item.end)}`;
  const main = item.none ? null : bar(view, item.start, item.end, `pcc-bar-${item.source} pcc-bar-${status}${item.inactive ? ' pcc-bar-past' : ''}`, title);
  if (main) track.append(main);
  if (item.stale) {
    // authored wording stays on the site outside the window where it's true: show that as a hatched red bar
    if (item.none) {
      const b = bar(view, null, null, 'pcc-bar-stale', `${item.label}\nNo promotion covers these products at any time`);
      if (b) track.append(b);
    } else {
      const before = item.start != null ? bar(view, null, item.start, 'pcc-bar-stale', `${item.label}\nWrong before ${fmt(item.start)}`) : null;
      const after = item.end != null ? bar(view, item.end, null, 'pcc-bar-stale', `${item.label}\nWrong from ${fmt(item.end)}`) : null;
      [before, after].filter(Boolean).forEach((b) => track.append(b));
    }
  }
  row.append(label, track);
  return row;
}

function collectBoundaries(items, view) {
  const map = new Map();
  items.filter((i) => i.source === 'commerce' || i.source === 'copy').forEach((i) => {
    [['starts', i.start], ['ends', i.end]].forEach(([kind, ms]) => {
      if (ms == null || ms < view.start || ms > view.end) return;
      if (!map.has(ms)) map.set(ms, { ms, starts: [], ends: [] });
      map.get(ms)[kind].push(i.label);
    });
  });
  return [...map.values()].sort((a, b) => a.ms - b.ms);
}

function plotWidth() {
  const labelWidth = parseFloat(getComputedStyle(timelineEl).getPropertyValue('--pcc-label-w')) || 0;
  return Math.max(1, timelineEl.clientWidth - labelWidth - 12);
}

function renderBoundaries(boundaries, view, grid) {
  const strip = el('div', 'pcc-boundary-strip');
  const width = plotWidth();
  const laneEnds = [];
  boundaries.forEach((b) => {
    const line = el('div', 'pcc-boundary-line');
    line.style.left = `${pct(b.ms, view)}%`;
    grid.append(line);
    const text = fmt(b.ms, false);
    const x = (pct(b.ms, view) / 100) * width;
    const w = text.length * 6 + 10;
    const alignRight = x + w > width;
    const left = alignRight ? x - w : x;
    let lane = laneEnds.findIndex((end) => end <= left);
    if (lane === -1) { lane = laneEnds.length; laneEnds.push(0); }
    laneEnds[lane] = left + w + 4;
    const label = el('button', `pcc-boundary-label${alignRight ? ' pcc-boundary-label-right' : ''}`, text);
    label.type = 'button';
    label.style.left = `${left}px`;
    label.style.top = `${lane * 16}px`;
    label.title = [b.starts.length ? `Starts: ${b.starts.join(', ')}` : '', b.ends.length ? `Ends: ${b.ends.join(', ')}` : '', 'Click to check the site just after this change'].filter(Boolean).join('\n');
    label.addEventListener('click', () => setAt(b.ms + 60000));
    strip.append(label);
  });
  strip.style.height = `${Math.max(1, laneEnds.length) * 16}px`;
  const row = el('div', 'pcc-row pcc-boundary-row');
  row.append(el('div', 'pcc-label pcc-label-head', 'Starts and ends'), strip);
  return row;
}

let lastChecks = [];

function renderTimeline() {
  const { view } = state;
  rangeEl.replaceChildren(`${fmtDay(view.start)} – ${fmtDay(view.end)}`, el('small', '', formatDuration(view.end - view.start)));
  backButton.disabled = !state.history.length;
  const grid = el('div', 'pcc-plot pcc-grid');
  weekends(view).forEach(([s, e]) => {
    const w = el('div', 'pcc-weekend');
    w.style.left = `${Math.max(0, pct(s, view))}%`;
    w.style.width = `${Math.min(100, pct(e, view)) - Math.max(0, pct(s, view))}%`;
    grid.append(w);
  });
  const axis = el('div', 'pcc-axis');
  buildTicks(view).forEach((tick) => {
    const line = el('div', 'pcc-gridline');
    line.style.left = `${pct(tick.ms, view)}%`;
    grid.append(line);
    const label = el('div', 'pcc-tick', tick.label);
    label.style.left = `${pct(tick.ms, view)}%`;
    axis.append(label);
  });
  const header = el('div', 'pcc-row pcc-header');
  header.append(el('div', 'pcc-label pcc-label-head', TZ_LABEL), axis);
  lastChecks = checksAt(state.at);
  const flagged = new Set(lastChecks.filter((c) => c.level === 'error' || c.level === 'warn').map((c) => c.item?.id));
  const items = visibleItems(view);
  const rows = el('div', 'pcc-rows');
  items.forEach((item) => rows.append(renderRow(item, view, flagged.has(item.id))));
  if (!items.length) rows.append(el('p', 'pcc-empty', state.pending ? 'Loading…' : 'Nothing scheduled in this timeframe.'));
  const overlay = el('div', 'pcc-plot pcc-overlay');
  const now = Date.now();
  if (now >= view.start && now <= view.end) {
    const marker = el('div', 'pcc-now');
    marker.style.left = `${pct(now, view)}%`;
    marker.append(el('span', 'pcc-now-label', 'Now'));
    overlay.append(marker);
  }
  if (state.at >= view.start && state.at <= view.end && Math.abs(state.at - now) > 5 * 60000) {
    const check = el('div', 'pcc-check');
    check.style.left = `${pct(state.at, view)}%`;
    check.append(el('span', 'pcc-check-label', `Checking ${fmt(state.at, false)}`));
    overlay.append(check);
  }
  overlay.append(el('div', 'pcc-selection'));
  timelineEl.replaceChildren(grid, header, renderBoundaries(collectBoundaries(items, view), view, grid), rows, overlay);
  renderChecks();
  renderDetails(items);
}

function issueRow(level, title, text, item) {
  const li = el('li', `pcc-issue pcc-issue-${level}`);
  const icon = {
    error: '✕', warn: '!', info: 'i', ok: '✓',
  }[level];
  const body = el('div');
  body.append(el('b', '', title), el('small', '', text));
  li.append(el('span', 'pcc-issue-icon', icon), body);
  li.append(item?.edit ? extLink(item.editLabel || 'Open', item.edit) : el('span'));
  return li;
}

const SVG = 'http://www.w3.org/2000/svg';
/** A quiet link that opens in a new tab, with the drawn arrow the Commerce panel uses. */
function extLink(label, href) {
  const a = el('a', 'linkbtn', label);
  a.href = href; a.target = '_blank'; a.rel = 'noopener';
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 10 10');
  svg.setAttribute('class', 'ext');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', 'M3.5 1.5h5v5M8.5 1.5 1.5 8.5');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.4');
  path.setAttribute('stroke-linecap', 'round');
  svg.append(path);
  a.append(svg, el('span', 'sr-only', ' (opens in a new tab)'));
  return a;
}

function renderChecks() {
  atInput.value = toInputValue(state.at);
  const running = state.promos.filter((p) => runningAt(p, state.at));
  const errors = lastChecks.filter((c) => c.level === 'error').length;
  const warns = lastChecks.filter((c) => c.level === 'warn').length;
  const when = Math.abs(state.at - Date.now()) < 5 * 60000 ? 'Now' : `At ${fmt(state.at)}`;
  if (state.pending) { summaryEl.textContent = 'Loading commerce and pages…'; issuesEl.replaceChildren(); return; }
  summaryEl.textContent = `${when}: ${running.length} promotion${running.length === 1 ? '' : 's'} running. ${errors ? `${errors} wrong` : 'Nothing wrong'}${warns ? `, ${warns} to look at` : ''}.`;
  const list = lastChecks.map((c) => issueRow(c.level, c.title, c.text, c.item));
  if (state.live) state.live.forEach((r) => list.push(issueRow(r.level, r.title, r.text, r.item)));
  if (!list.length) list.push(issueRow('ok', 'Everything lines up at this moment', 'No page claims a deal commerce isn’t running, and no dated copy is outside its dates.'));
  issuesEl.replaceChildren(...list);
}

function detailCard(item) {
  const card = el('article', `pcc-detail src-${item.source}`);
  card.dataset.itemId = item.id;
  card.tabIndex = -1;
  const head = el('div', 'pcc-detail-head');
  head.append(el('span', 'pcc-swatch'), el('h4', '', item.label));
  if (item.edit) head.append(extLink(item.editLabel || 'Open', item.edit));
  card.append(head, el('p', 'pcc-detail-when', `${fmt(item.start)} → ${fmt(item.end)}${item.start && item.end ? ` (${formatDuration(item.end - item.start)})` : ''}`));
  const p = item.promo;
  card.append(el('p', 'pcc-detail-meta', [p.key, p.description, p.active ? '' : 'switched off'].filter(Boolean).join(' · ')));
  const deps = state.items.filter((i) => i.promos?.includes(p));
  if (deps.length) card.append(el('p', 'pcc-detail-meta', `Depends on it: ${deps.map((d) => `${d.where} ${d.label}`).join(' · ')}`));
  const table = el('table', 'pcc-detail-table');
  const tr = el('tr');
  ['Product', 'Regular', 'Sale now', 'On pages'].forEach((h) => tr.append(el('th', '', h)));
  const thead = el('thead'); thead.append(tr);
  const tbody = el('tbody');
  p.skus.forEach((sku) => {
    const prod = state.products.get(sku) || {};
    const row = el('tr');
    const link = el('a', '', prod.name || sku);
    link.href = prod.href || '#'; link.target = '_blank'; link.rel = 'noopener';
    link.title = 'Opens the product page on tractorsupply.com in a new tab';
    const td = el('td'); td.append(link);
    const on = pagesLinking(sku);
    row.append(td, el('td', '', money(prod.regular)), el('td', '', prod.discountId === p.id ? money(prod.sale) : '—'), el('td', on.length ? '' : 'pcc-dim', on.length ? on.join(', ') : 'none'));
    tbody.append(row);
  });
  table.append(thead, tbody);
  const scroll = el('div', 'pcc-detail-scroll'); scroll.append(table);
  card.append(scroll);
  return card;
}

function renderDetails(items) {
  const at = items.filter((i) => i.source === 'commerce' && runningAt(i.promo, state.at));
  const h = el('h3', '', `${at.length || 'No'} promotion${at.length === 1 ? '' : 's'} running ${Math.abs(state.at - Date.now()) < 5 * 60000 ? 'now' : `at ${fmt(state.at)}`}`);
  detailsEl.replaceChildren(h, ...at.map(detailCard));
  if (!at.length && !state.pending) detailsEl.append(el('p', 'pcc-empty-details', 'Pick another moment on the timeline, or show Commerce promotions.'));
}

/* ---------- live check: is each page's live copy behind its preview? ---------- */

let sdkToken;
/** The signed-in author's token, from the Experience Workspace SDK (only inside the workspace). */
async function workspaceToken() {
  if (window.parent === window) return null;
  if (!sdkToken) {
    sdkToken = import(`${EW}/nx/utils/sdk.js`).then(async ({ default: sdk }) => (await sdk).token);
  }
  return sdkToken;
}

/** When each page was last saved in the editor: path -> ms, from the source API's folder lists. */
async function savedTimes(token) {
  const out = new Map();
  const folders = [...new Set(state.pages.map((p) => p.path.replace(/\/[^/]*$/, '')))];
  await Promise.all(folders.map(async (folder) => {
    const resp = await fetch(`https://admin.da.live/list/${ORG}/${REPO}${folder}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!resp.ok) throw new Error(`source API ${resp.status} for ${folder || '/'}`);
    (await resp.json()).filter((x) => x.ext === 'html').forEach((x) => out.set(`${folder}/${x.name}`, x.lastModified));
  }));
  return out;
}

async function liveCheck(button) {
  button.disabled = true;
  button.textContent = 'Checking…';
  const now = Date.now();
  setAt(now);
  const results = [];
  try {
    const token = await workspaceToken();
    if (!token) throw new Error('Open this tool from Experience Workspace to check the live site');
    const headers = { Authorization: `Bearer ${token}`, 'x-content-source-authorization': `Bearer ${token}` };
    const saved = await savedTimes(token);
    let same = 0;
    // one page at a time, with a pause: the admin API is rate limited
    for (const page of state.pages) {
      await new Promise((r) => { setTimeout(r, 250); });
      const web = page.path === '/index' ? '/' : page.path;
      const resp = await fetch(`https://admin.hlx.page/status/${ORG}/${REPO}/main${web}`, { headers });
      if (!resp.ok) throw new Error(`admin API ${resp.status}`);
      const s = await resp.json();
      const preview = Date.parse(s.preview?.lastModified || '');
      const live = Date.parse(s.live?.lastModified || '');
      const item = { edit: pageUrl(page.path), editLabel: 'Edit the page' };
      const edited = saved.get(page.path);
      // the editor saves a few seconds after a preview: only a later save is an edit
      if (edited && Number.isFinite(preview) && edited > preview + 60000) {
        results.push({
          level: 'warn', item, title: `${page.path}: edited since its last preview`, text: `Saved in the editor ${fmt(edited)}; previewed ${fmt(preview)}. These checks read the preview, so they don’t see those edits yet: preview the page, then check again.`,
        });
      }
      if (!Number.isFinite(live)) {
        results.push({
          level: 'warn', item, title: `${page.path} isn’t published`, text: 'Visitors can’t see it; the checks above describe its preview.',
        });
      } else if (Number.isFinite(preview) && preview > live + 1000) {
        results.push({
          level: 'warn', item, title: `${page.path}: the live site is behind the preview`, text: `Live shows the version published ${fmt(live)}; the preview changed ${fmt(preview)}. Publish the page to put the changes live.`,
        });
      } else {
        same += 1;
      }
    }
    results.unshift({
      level: same === state.pages.length ? 'ok' : 'warn', item: null, title: `Live matches preview on ${same} of ${state.pages.length} pages`, text: `Checked ${fmt(now)}. Where they match, every check above holds for the live site too.`,
    });
  } catch (e) {
    results.push({
      level: 'warn', item: null, title: 'Couldn’t check the live site', text: e.message,
    });
  }
  state.live = results;
  button.disabled = false;
  button.textContent = 'Check the live site';
  renderTimeline();
}

/* ---------- controls ---------- */

function setAt(ms) {
  state.at = ms;
  if (Math.abs(ms - Date.now()) > 5 * 60000) state.live = null;
  buildItems();
  renderTimeline();
  syncUrl();
}

function setView(start, end, push = true) {
  let s = start;
  let e = end;
  if (e - s < MIN_ZOOM_MS) { const mid = (s + e) / 2; s = mid - MIN_ZOOM_MS / 2; e = mid + MIN_ZOOM_MS / 2; }
  if (push) state.history.push(state.view);
  state.view = { start: Math.round(s), end: Math.round(e) };
  renderTimeline();
  syncUrl();
}

function syncUrl() {
  const url = new URL(window.location.href);
  url.searchParams.set('from', new Date(state.view.start).toISOString());
  url.searchParams.set('to', new Date(state.view.end).toISOString());
  if (Math.abs(state.at - Date.now()) > 5 * 60000) url.searchParams.set('at', new Date(state.at).toISOString());
  else url.searchParams.delete('at');
  window.history.replaceState(null, '', url);
}

function applyUrl() {
  const q = new URLSearchParams(window.location.search);
  const from = Date.parse(q.get('from') || '');
  const to = Date.parse(q.get('to') || '');
  const at = Date.parse(q.get('at') || '');
  state.view = Number.isFinite(from) && Number.isFinite(to) && to > from ? { start: from, end: to } : defaultView();
  state.at = Number.isFinite(at) ? at : Date.now();
}

function renderFilters() {
  const box = document.querySelector('#pcc-source-filters');
  SOURCES.forEach((s) => {
    const label = el('label', `pcc-filter src-${s.key}`);
    const input = el('input');
    input.type = 'checkbox';
    input.checked = true;
    input.addEventListener('change', () => {
      if (input.checked) state.sources.add(s.key); else state.sources.delete(s.key);
      renderTimeline();
    });
    const cb = el('span', 'cbox');
    cb.append(input, el('span', 'cmark'));
    label.append(cb, el('span', 'pcc-swatch'), el('span', '', s.label));
    box.append(label);
  });
}

let drag = null;
const plotRect = () => timelineEl.querySelector('.pcc-overlay').getBoundingClientRect();
const xToMs = (x, rect) => state.view.start + Math.min(1, Math.max(0, (x - rect.left) / rect.width)) * (state.view.end - state.view.start);

timelineEl.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.pcc-boundary-label') || e.button !== 0) return;
  const rect = plotRect();
  if (e.clientX < rect.left || e.clientX > rect.right) return;
  drag = { x0: e.clientX, rect };
  timelineEl.setPointerCapture(e.pointerId);
  timelineEl.classList.add('pcc-dragging');
  e.preventDefault();
});
timelineEl.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const { rect } = drag;
  const a = Math.min(Math.max(Math.min(drag.x0, e.clientX), rect.left), rect.right);
  const b = Math.min(Math.max(Math.max(drag.x0, e.clientX), rect.left), rect.right);
  const sel = timelineEl.querySelector('.pcc-selection');
  sel.style.display = 'block';
  sel.style.left = `${a - rect.left}px`;
  sel.style.width = `${b - a}px`;
  sel.textContent = `${fmtDay(xToMs(a, rect))} – ${fmtDay(xToMs(b, rect))}`;
});
function endDrag(e, apply) {
  if (!drag) return;
  const { x0, rect } = drag;
  drag = null;
  timelineEl.classList.remove('pcc-dragging');
  const sel = timelineEl.querySelector('.pcc-selection');
  if (sel) sel.style.display = 'none';
  if (!apply) return;
  if (Math.abs(e.clientX - x0) >= 6) {
    setView(xToMs(Math.min(x0, e.clientX), rect), xToMs(Math.max(x0, e.clientX), rect));
    return;
  }
  const hit = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.classList?.contains('pcc-bar'));
  const id = hit?.closest('.pcc-row')?.dataset.itemId;
  const item = id && state.items.find((i) => i.id === id);
  if (item?.source === 'commerce' && item.start != null) {
    // a promotion bar checks the moment it ends (or starts, if it hasn't yet)
    const t = Date.now();
    setAt(item.start > t ? item.start + 60000 : (item.end ?? t) + 60000);
    return;
  }
  setAt(Math.round(xToMs(e.clientX, rect) / 60000) * 60000);
}
timelineEl.addEventListener('pointerup', (e) => endDrag(e, true));
timelineEl.addEventListener('pointercancel', (e) => endDrag(e, false));

backButton.addEventListener('click', () => { const prev = state.history.pop(); if (prev) setView(prev.start, prev.end, false); });
document.querySelector('#pcc-zoom-out').addEventListener('click', () => {
  const { start, end } = state.view;
  setView(start - (end - start) / 2, end + (end - start) / 2);
});
document.querySelector('#pcc-zoom-reset').addEventListener('click', () => { state.history = []; const v = defaultView(); setView(v.start, v.end, false); });
document.querySelector('#pcc-reload').addEventListener('click', () => loadAll());
document.querySelector('#pcc-at-now').addEventListener('click', () => setAt(Date.now()));
document.querySelector('#pcc-at-next').addEventListener('click', () => {
  const edges = state.items.filter((i) => i.source === 'commerce' || i.source === 'copy').flatMap((i) => [i.start, i.end]).filter((ms) => ms != null && ms > state.at + 60000).sort((a, b) => a - b);
  if (edges.length) setAt(edges[0] + 60000);
});
document.querySelector('#pcc-live').addEventListener('click', (e) => liveCheck(e.currentTarget));
atInput.addEventListener('change', () => { const ms = fromInputValue(atInput.value); if (ms) setAt(ms); });

let lastWidth = timelineEl.clientWidth;
new ResizeObserver(() => {
  if (timelineEl.clientWidth === lastWidth) return;
  lastWidth = timelineEl.clientWidth;
  requestAnimationFrame(renderTimeline);
}).observe(timelineEl);

async function loadAll() {
  state.pending = 2;
  state.live = null;
  renderTimeline();
  const run = (fn, key) => fn().catch((e) => setStatus(key, `${key}: ${e.message}`, true)).finally(() => {
    state.pending -= 1;
    buildItems();
    renderTimeline();
    renderLoad();
  });
  await Promise.all([run(loadCommerce, 'commerce'), run(loadPages, 'pages')]);
}

renderFilters();
applyUrl();
loadAll();
