/* Entry: node stardust/replica/tools/render-content.mjs → content/{index,nav,footer}.html + content/data/products.json */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './build-content.mjs';
import homeDoc from './content-home.mjs';
import { navDoc, footerDoc, productsSheet } from './content-chrome.mjs';

const out = path.join(ROOT, 'content');
fs.mkdirSync(path.join(out, 'data'), { recursive: true });
const wrap = (body) => `<body>\n<header></header>\n<main>\n${body}\n</main>\n<footer></footer>\n</body>\n`;
const write = (f, s) => { fs.writeFileSync(path.join(out, f), s); console.log(`wrote content/${f} (${(s.length / 1024).toFixed(1)} KB)`); };
write('index.html', wrap(homeDoc()));
write('nav.html', wrap(navDoc()));
write('footer.html', wrap(footerDoc()));
write('data/products.json', `${JSON.stringify(productsSheet(), null, 1)}\n`);

const { default: cohortDoc, notesSheet } = await import('./content-cohorts.mjs');
write('new.html', wrap(cohortDoc()));
// the notes sheet: uploaded to DA at /cohorts/insights.json and previewed, never published
fs.mkdirSync(path.join(out, 'cohorts'), { recursive: true });
write('cohorts/insights.json', `${JSON.stringify(notesSheet(), null, 1)}
`);
