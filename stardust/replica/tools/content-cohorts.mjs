/*
 * /new: the cohort page. An unchanged copy of the homepage sections (the `default` experience,
 * identical to what the holdout sees on /), plus one hero-slot section per cohort, seeded from the
 * /conf/tsc Content Fragment variations (homepage-hero) and per-cohort cards (homepage-cards-*).
 * Insights quote TSC Optel data: cohorts/cohorts.json and the measured known-customer evidence.
 */
import fs from 'node:fs';
import path from 'node:path';
import { block, section, esc, ROOT } from './build-content.mjs';
import { homeSections } from './content-home.mjs';
import { render, fragmentData } from '../../../scripts/cf-render.js';

const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const cfs = read('stardust/.work/tsc-cfs.json').items;
const variations = read('stardust/.work/hero-variations.json').items;
const sizing = read('cohorts/cohorts.json');
const media = read('stardust/deploy/media-ledger.json');
const LIVE = 'https://www.tractorsupply.com';

const fields = (f) => Object.fromEntries((f.fields || []).map((x) => [x.name, x.values && x.values[0]]));
const byPath = Object.fromEntries(cfs.map((f) => [f.path, f]));
const pct = (x) => `${(x * 100).toFixed(1)}%`;
const ruleStats = Object.fromEntries((sizing.rules || []).map((r) => [r.id, r]));
const PERIOD = '30 days to Nov 20, 2026, modelled from tractorsupply.com content-page entries';

// Findings checked against TSC Optel data (content pages, 30 days to Nov 20, 2026): cohorts.json
// for each group's clicks; stardust/.work/known-customers.js for the known-customer evidence,
// measured per view (bots excluded), which the modelled memory rules (member, returning) cannot show.
const INSIGHTS = {
  'paid-search': 'Paid-search visitors arrive with a job, not to browse: their top links are PetVet clinic pricing (5%), the weekly ad (3%) and the store locator (3%). Answer the ad first.',
  email: 'Email visitors are the most engaged entry group: 24% click nothing (42% across all views) and 32% go on to another page. Continue the emailed offer.',
  social: 'Social visitors leave without a click more often than any other group: 68% click nothing and 7% go on. Lead with inspiration.',
  weather: 'Weather-site visitors open storm preparedness first: the storm banner, then flashlights and lanterns (small group, 114 sampled views).',
  member: 'Members go to their account (34%), sign-in (25%) and the credit center (15%) first. Measured across the site, 3.6% of views click sign-in, account, orders or reward points.',
  cardholder: 'TSC cardmembers are a group Optel can see: 6.1% of views open the TSC credit card account (Citi servicing), the top link on phones (7%) and for visitors no other rule matches. Their next step is card servicing or the credit center.',
  returning: "Returning customers are many more than this rule's 0.4%, which only counts visitors back with a remembered interest that no earlier group takes. Where the cookie banner applies, 45% of visits arrive with it already answered (a device seen before), and 18% of views show a known customer: card account 6%, sign-in or orders 4%, email 3%, the TSC app 2%.",
  mobile: 'On phones the top links are the TSC credit card account (7%) and PetVet clinic pricing (5%), then the menu and search. One in five phone views (20%) shows a known customer, so "first visit on a phone" is an upper bound.',
  agent: 'Personal AI agents need facts as text, nothing behind carousels or hover.',
};
const insight = (id) => INSIGHTS[id] || '';
// Section Metadata carries only a note id; the text (with TSC's numbers) goes to the notes sheet
// /cohorts/insights.json, previewed and never published (homepage-cohorts content-model.md).
const NOTES = {};
const note = (id, text) => { if (!text) return ''; NOTES[id] = text; return id; };
export const notesSheet = () => {
  const data = Object.entries(NOTES).map(([id, n]) => ({ id, note: n }));
  return { total: data.length, limit: data.length, offset: 0, data, ':type': 'sheet' };
};
void ruleStats; void pct; void PERIOD;

// add Section Metadata rows to a section, merging into its existing metadata block if it has one
function withMeta(html, rows) {
  const cells = rows.map(([k, v]) => `<div><div>${esc(k)}</div><div>${esc(v)}</div></div>`).join('');
  if (html.includes('<div class="section-metadata">')) return html.replace('<div class="section-metadata">', `<div class="section-metadata">${cells}`);
  return html.replace(/<\/div>$/, `${block('section-metadata', rows.map(([k, v]) => [esc(k), esc(v)]))}</div>`);
}

function tilesFor(cohort) {
  const cards = byPath[`/content/dam/tsc/homepage-cards-${cohort}`];
  if (!cards) return '';
  const paths = (cards.fields.find((x) => x.name === 'tiles') || {}).values || [];
  const tiles = paths.map((p) => byPath[p]).filter(Boolean).map((t) => {
    const f = fields(t);
    const name = t.path.split('/').pop();
    const img = media[`media/cohorts/${name}.jpg`];
    const label = String(f.label).replace(/!+$/, '');
    return `<li><picture><img src="${img.contentUrl}" alt="${esc(label)}"></picture><a href="${LIVE}${esc(f.url)}">${esc(label)}</a></li>`;
  });
  return tiles.length ? `<ul>${tiles.join('')}</ul>` : '';
}

// a body written as "Label: /path." pairs (the agent fragment) becomes a list of links
function bodyHtml(body) {
  const pairs = [...String(body || '').matchAll(/([^.:]+?):\s*(\/\S+?)\.(?=\s|$)/g)];
  if (pairs.length < 2) return `<p>${esc(body)}</p>`;
  return `<ul>${pairs.map(([, label, p]) => `<li><a href="${LIVE}${esc(p)}">${esc(label.trim())}</a></li>`).join('')}</ul>`;
}

// the AEM fragment each cohort hero comes from (da-content-fragments panel: edit + live preview)
const HERO_FRAGMENT = '/content/dam/tsc/homepage-hero';

// fragment URLs are tractorsupply.com paths; an authored one may already be absolute (card servicing)
const abs = (u) => (/^https?:\/\//.test(u || '') ? u : `${LIVE}${u}`);

// the hero's text row comes from the same template and renderer as the Content Fragments panel
// (da-content-fragments), so a panel "Apply to page" and this build give the same markup
const HERO_TEMPLATE = fs.readFileSync(path.join(ROOT, 'tools/content-fragments/templates/tsc-cohort-hero.html'), 'utf8').trim();
// the site's redirects (published as /redirects.json, which the panel reads): links to moved pages stay local
const REDIRECTS = Object.fromEntries(fs.readFileSync(path.join(ROOT, 'stardust/redirects.tsv'), 'utf8')
  .split('\n').map((l) => l.trim().split('\t')).filter(([s, d]) => s && d));

function cohortHero(v) {
  const id = v.name;
  const hero = render(HERO_TEMPLATE, fragmentData(v, { path: HERO_FRAGMENT, variation: id, linkBase: LIVE, redirects: REDIRECTS,
  }));
  const tiles = tilesFor(id);
  // tiles (other fragments) are the block's second row, after the template's text row
  const heroBlock = tiles ? `${hero.slice(0, -'</div>'.length)}<div><div>${tiles}</div></div></div>` : hero;
  return section(heroBlock, block('section-metadata', [['Slot', 'hero'], ['Cohorts', id], ['Insight', note(`hero-${id}`, insight(id))], ['Fragment', HERO_FRAGMENT], ['Variation', id]]));
}

export default function cohortDoc() {
  const s = homeSections();
  s[0] = withMeta(s[0], [['Hide For', 'member'], ['Insight', note('benefits-guests', 'Members are already signed in: the sign-in benefits band is for guests.')]]);
  s[1] = withMeta(s[1], [['Slot', 'hero'], ['Cohorts', 'default']]);
  s[3] = withMeta(s[3], [['Hide For', 'mobile, agent'], ['Insight', note('sponsored-below-fold', 'Sponsored banners push the first task below the fold on a phone.')]]);
  s[19] = withMeta(s[19], [['Promote', 'weather, returning'], ['Insight', note('store-services-returning', 'Returning visitors open PetVet clinic pricing (23%) and the store locator (11%) among their first clicks.')]]);
  const meta = s.pop();
  const heroes = variations.map(cohortHero);
  const doc = [...s.slice(0, 2), ...heroes, ...s.slice(2)];
  doc.push(meta.replace("['Robots', 'noindex, nofollow']", '').replace(
    '<div><div>Robots</div><div>noindex, nofollow</div></div>',
    '<div><div>Robots</div><div>noindex, nofollow</div></div><div><div>Cohorts</div><div>on</div></div><div><div>Canonical</div><div>/</div></div>',
  ));
  return doc.join('\n');
}
