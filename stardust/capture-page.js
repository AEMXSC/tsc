/*
 * Capture the current page as one static HTML file, for stardust's replica source.
 * Run it in YOUR OWN browser, on the page you are viewing: DevTools > Console, paste, Enter.
 *
 * Why not Ctrl+S: TSC's React header and footer insert their CSS at runtime (CSSOM), and a
 * saved page keeps the <style> tags but not those rules, so the header renders unstyled.
 * This reads every stylesheet's live rules, inlines them, removes scripts, and downloads
 * <slug>.html. It scrolls the page first so lazy sections and images load.
 */
(async () => {
  const pause = (ms) => new Promise((r) => { setTimeout(r, ms); });
  for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight * 0.8) {
    window.scrollTo(0, y);
    // eslint-disable-next-line no-await-in-loop
    await pause(400);
  }
  window.scrollTo(0, 0);
  await pause(1500);

  const css = [];
  const keepLinks = [];
  [...document.styleSheets].forEach((sheet) => {
    try {
      const rules = [...sheet.cssRules].map((r) => r.cssText).join('\n');
      const base = sheet.href || location.href;
      // make url(...) absolute against the sheet that declared it
      css.push(rules.replace(/url\((['"]?)(?!data:|https?:|\/\/)([^'")]+)\1\)/g, (m, q, u) => `url(${q}${new URL(u, base).href}${q})`));
    } catch (e) {
      if (sheet.href) keepLinks.push(sheet.href); // cross-origin: keep as a link
    }
  });

  const doc = document.documentElement.cloneNode(true);
  doc.querySelectorAll('script, noscript, link[rel="stylesheet"], style, link[rel="preload"], link[rel="modulepreload"]').forEach((n) => n.remove());
  doc.querySelectorAll('img').forEach((img) => {
    const live = img.currentSrc || img.src;
    if (live) img.setAttribute('src', live);
    img.removeAttribute('loading');
  });
  doc.querySelectorAll('[src], [href]').forEach((n) => {
    ['src', 'href'].forEach((a) => {
      const v = n.getAttribute(a);
      if (v && !/^(data:|https?:|\/\/|#|mailto:|tel:|javascript:)/.test(v)) n.setAttribute(a, new URL(v, location.href).href);
    });
  });
  const head = doc.querySelector('head');
  keepLinks.forEach((href) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    head.append(l);
  });
  const style = document.createElement('style');
  style.setAttribute('data-stardust-capture', new Date().toISOString());
  style.textContent = css.join('\n');
  head.append(style);
  head.insertAdjacentHTML('afterbegin', `<!-- stardust capture: ${location.href} at ${new Date().toISOString()} -->`);

  const slug = location.pathname.replace(/^\/|\/$/g, '').replace(/\//g, '_') || 'home';
  const blob = new Blob([`<!DOCTYPE html>\n${doc.outerHTML}`], { type: 'text/html' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `tsc-capture_${slug}.html` });
  document.body.append(a);
  a.click();
  a.remove();
  console.log(`stardust capture: tsc-capture_${slug}.html (${Math.round(blob.size / 1024)} KB, ${css.length} sheets inlined, ${keepLinks.length} kept as links)`);
})();
