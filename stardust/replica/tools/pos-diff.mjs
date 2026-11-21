/*
 * pos-diff.mjs <live-url> <build-url> [width]: text-anchored position diff (headings, first image per
 * alt, footer) between the source snapshot and the prototype, at the gate's viewport. TSC sections are
 * not landmarks, so anchor.mjs finds only the footer; this lists dy/dh per heading, top-down, which is
 * what the band breakdown needs. Opens pages through stardust's browser.mjs (setup step 7).
 */
import { pathToFileURL } from 'node:url';

const [, , live, build, w = '1440'] = process.argv;
const { openBrowser, newLiveContext, gotoLive } = await import(pathToFileURL('stardust/scripts/stardust/browser.mjs').href);
const browser = await openBrowser({ mode: 'chrome' });
async function probe(url) {
  const context = await newLiveContext(browser, { viewport: { width: Number(w), height: 900 }, stateUrl: url });
  const page = await context.newPage();
  await gotoLive(page, url);
  await page.evaluate(async () => { await document.fonts.ready; for (let y = 0; y < document.body.scrollHeight; y += 800) { window.scrollTo(0, y); await new Promise((r) => { setTimeout(r, 60); }); } window.scrollTo(0, 0); });
  await page.waitForTimeout(500);
  const o = await page.evaluate(() => {
    const out = {}; const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    document.querySelectorAll('h1,h2,h3,h4,footer,img,button').forEach((e) => {
      if (!vis(e) || e.closest('header')) return;
      const k = e.tagName === 'IMG' ? `img:${(e.alt || e.currentSrc).slice(0, 36)}` : e.tagName === 'FOOTER' ? 'FOOTER' : `${e.tagName === 'BUTTON' ? 'btn' : e.tagName.toLowerCase()}:${e.innerText.trim().slice(0, 36)}`;
      if (k.endsWith(':') || out[k]) return;
      const r = e.getBoundingClientRect(); out[k] = [Math.round(r.left), Math.round(r.top + window.scrollY), Math.round(r.width), Math.round(r.height)];
    });
    out.__h = document.documentElement.scrollHeight; return out;
  });
  await context.close();
  return o;
}
const L = await probe(live);
const B = await probe(build);
await browser.close();
console.log(`height live ${L.__h} build ${B.__h} (Δ ${B.__h - L.__h})`);
let prev = null;
Object.keys(L).filter((k) => k !== '__h' && B[k]).sort((a, b) => L[a][1] - L[b][1]).forEach((k) => {
  const [l, b] = [L[k], B[k]]; const d = [b[0] - l[0], b[1] - l[1], b[2] - l[2], b[3] - l[3]];
  if (d[1] === prev && !d[0] && !d[2] && !d[3]) return; prev = d[1];
  if (d.some(Boolean)) console.log(`${String(l[1]).padStart(5)}  dy ${String(d[1]).padStart(4)}  dx ${String(d[0]).padStart(4)}  dw ${String(d[2]).padStart(4)}  dh ${String(d[3]).padStart(4)}  ${k}`);
});
if (process.env.SHOW) Object.keys(L).filter((k) => new RegExp(process.env.SHOW).test(k)).forEach((k) => console.log("LIVE", JSON.stringify(L[k]), "BUILD", JSON.stringify(B[k] || null), k));
const miss = Object.keys(L).filter((k) => k !== '__h' && !B[k]);
console.log(`missing in build (${miss.length}): ${miss.slice(0, 12).join(' | ')}`);
