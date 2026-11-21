/* In-page extractor (run with chrome-devtools evaluate_script sourcePath): the content area of a TSC
 * content page as panels → rows → columns → items. Works on the LOB embed framework (credit,
 * holiday) and on AEM Core Components pages (hometownheroes, vendor-center). Verbatim text, hrefs,
 * image URLs and alts; geometry and the panel colours for the block CSS. */
() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const box = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top + window.scrollY), Math.round(r.width), Math.round(r.height)]; };
  const txt = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim();
  const bg = (e) => { const c = getComputedStyle(e).backgroundColor; return c === 'rgba(0, 0, 0, 0)' ? null : c; };
  const LEAF = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'P', 'UL', 'OL', 'IMG', 'BUTTON', 'SUMMARY', 'DETAILS', 'PICTURE', 'TABLE']);
  const header = document.querySelector('header'); const footer = document.querySelector('footer');
  const inChrome = (e) => (header && header.contains(e)) || (footer && footer.contains(e)) || e.closest('#onetrust-consent-sdk, [id^="QSI"], .experiencefragment header');
  const ctaStyle = (e) => { const cs = getComputedStyle(e); return { bg: cs.backgroundColor, color: cs.color, radius: cs.borderRadius, fs: cs.fontSize, fw: cs.fontWeight, pad: cs.padding, border: cs.border }; };
  const item = (e) => {
    const btn = e.tagName === 'BUTTON' ? e : (e.tagName === 'P' && e.querySelector('button') && txt(e) === txt(e.querySelector('button')) ? e.querySelector('button') : null);
    if (btn) {
      const img = btn.querySelector('img');
      const ba = btn.closest('a') || btn.querySelector('a');
      if (img && vis(img)) return { t: 'img', src: img.currentSrc || img.src, alt: img.alt, box: box(img), href: ba ? ba.href : null, action: btn.getAttribute('onclick') || null };
      return { t: 'cta', text: txt(btn), href: ba ? ba.href : null, action: btn.getAttribute('onclick') || null, box: box(btn), style: ctaStyle(btn) };
    }
    const a = e.closest('a') || e.querySelector(':scope > a');
    if (e.tagName === 'IMG' || e.tagName === 'PICTURE') { const img = e.tagName === 'IMG' ? e : e.querySelector('img'); return img ? { t: 'img', src: img.currentSrc || img.src, alt: img.alt, box: box(img), href: a ? a.href : null } : null; }
    if (e.tagName === 'DETAILS') { const s = e.querySelector('summary'); return { t: 'details', summary: s ? txt(s) : '', body: [...e.children].filter((c) => c.tagName !== 'SUMMARY').map((c) => c.innerHTML).join('').slice(0, 20000), box: box(e) }; }
    if (e.tagName === 'UL' || e.tagName === 'OL') return { t: e.tagName.toLowerCase(), items: [...e.querySelectorAll(':scope > li')].map((li) => ({ text: txt(li), html: li.innerHTML.replace(/\s+/g, ' ').slice(0, 30000) })), box: box(e) };
    const t = txt(e); if (!t && e.tagName !== 'BUTTON') return null;
    const cta = e.tagName === 'BUTTON' || (a && (/button|btn|cta|shopAll/i.test(a.className) || /button|btn|cta/i.test(e.className)));
    return { t: cta ? 'cta' : e.tagName.toLowerCase(), text: t, html: e.innerHTML.replace(/\s+/g, ' ').slice(0, 30000), href: a ? a.href : (e.closest('[onclick]') ? null : null), box: box(e), fs: getComputedStyle(e).fontSize, fw: getComputedStyle(e).fontWeight, color: getComputedStyle(e).color };
  };
  const flatten = (e, out = []) => {
    if (!vis(e) || inChrome(e)) return out;
    if (e.tagName === 'A' && e.querySelector('img') && !e.querySelector('p, h1, h2, h3, h4')) {
      const it = item(e.querySelector('img')); if (it) { it.href = e.href; out.push(it); }
      const cap = txt(e); if (cap) out.push({ t: 'p', text: cap, html: `<a href="${e.href}">${cap}</a>`, box: box(e), caption: true });
      return out;
    }
    if (e.tagName === 'A' && !e.querySelector('img, p, h1, h2, h3, h4, div')) { const t = txt(e); if (t) out.push({ t: 'cta', text: t, href: e.href, box: box(e), fs: getComputedStyle(e).fontSize, fw: getComputedStyle(e).fontWeight, color: getComputedStyle(e).color, bg: bg(e) }); return out; }
    if (LEAF.has(e.tagName)) { const it = item(e); if (it) out.push(it); return out; }
    [...e.children].forEach((c) => flatten(c, out));
    if (!e.children.length && txt(e)) out.push({ t: 'p', text: txt(e), html: e.innerHTML, box: box(e), href: e.closest('a') ? e.closest('a').href : undefined });
    return out;
  };
  const horizontal = (e) => { const k = [...e.children].filter(vis); if (k.length < 2) return null; const tops = k.map((c) => Math.round(c.getBoundingClientRect().top)); return new Set(tops).size === 1 || ['grid'].includes(getComputedStyle(e).display) && getComputedStyle(e).gridTemplateColumns.split(' ').length > 1 ? k : null; };
  const rows = [];
  const walk = (e, panel) => {
    if (!vis(e) || inChrome(e)) return;
    const b = bg(e);
    const isPanel = b && b !== 'rgb(255, 255, 255)' && e.getBoundingClientRect().width > 600 && e.querySelectorAll('img, h2, p').length > 1;
    const p = isPanel ? { bg: b, box: box(e), id: rows.length } : panel;
    const cols = horizontal(e);
    if (cols && !LEAF.has(e.tagName)) { rows.push({ panel: p, layout: 'columns', box: box(e), gridCols: getComputedStyle(e).gridTemplateColumns, cols: cols.map((c) => ({ box: box(c), bg: bg(c), items: flatten(c) })) }); return; }
    if (LEAF.has(e.tagName) || (e.tagName === 'A' && e.querySelector('img'))) { const it = flatten(e); if (it.length) rows.push({ panel: p, layout: 'single', box: box(e), items: it }); return; }
    const kids = [...e.children].filter(vis);
    if (!kids.length) { const it = flatten(e); if (it.length) rows.push({ panel: p, layout: 'single', box: box(e), items: it }); return; }
    kids.forEach((k) => walk(k, p));
  };
  const root = document.querySelector('.container--wcs > .cmp-container') || document.querySelector('main') || document.body;
  walk(root, null);
  return { url: location.href, title: document.title, description: (document.querySelector('meta[name="description"]') || {}).content || '', h1: [...document.querySelectorAll('h1')].filter(vis).map(txt), height: document.documentElement.scrollHeight, rows };
}
