/*
 * Small helpers to write DA page HTML (sections, blocks, section and page metadata, FAQ with its
 * JSON-LD) for the generated demo pages. Used by build-new-pages.mjs and build-journey-pages.mjs.
 */
import fs from 'node:fs';

const root = new URL('../../', import.meta.url);
export const read = (p) => fs.readFileSync(new URL(p, root), 'utf8');
export const write = (p, s) => {
  fs.mkdirSync(new URL('.', new URL(p, root)), { recursive: true });
  fs.writeFileSync(new URL(p, root), s);
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const row = (...cells) => `<div>${cells.map((c) => `<div>${c}</div>`).join('')}</div>`;
export const block = (name, rows) => `<div class="${name}">${rows.join('')}</div>`;
const meta = (pairs) => block('section-metadata', pairs.map(([k, v]) => row(k, v)));
export const section = (inner, pairs) => `<div>${inner}${pairs ? meta(pairs) : ''}</div>`;
const ENT = {
  '&amp;': '&', '&rsquo;': '’', '&ndash;': '–', '&middot;': '·',
};
const strip = (h) => h.replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, (e) => ENT[e] ?? e).replace(/\s+/g, ' ').trim();
export const faq = (qa) => block('accordion', qa.map(([q, a]) => row(q, a)));
export const faqLd = (qa) => ({
  '@type': 'FAQPage',
  mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: strip(q), acceptedAnswer: { '@type': 'Answer', text: strip(a) } })),
});
export const page = (sections, metaRows) => `<body>\n<header></header>\n<main>\n${sections.join('\n')}\n<div>${block('metadata', metaRows.map(([k, v]) => row(k, esc(v))))}</div>\n</main>\n<footer></footer>\n</body>\n`;
export const btn = (href, text, primary) => (primary
  ? `<p><strong><a href="${href}">${text}</a></strong></p>`
  : `<p><em><a href="${href}">${text}</a></em></p>`);
export const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;

export const TSC = 'https://www.tractorsupply.com';
export const STORE_PAGE = '/new/store-franklin-tn-37069-2314';
