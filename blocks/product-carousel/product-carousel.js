/**
 * Product carousel. Rows: heading cell (<h2> + optional <p>s / tab <ul>) | link to a products sheet |
 * sheet name. Variants: "grid" (Top Sellers / Sale / Trending cards) and "compact" (Target-zone cards);
 * "sale" and "trending" adjust the head. The heading cell's authored nodes are moved (EW1).
 * @ew-exempt product cards: rendered from the products sheet (captured-state commerce data, later
 *   Target / HCL recommendations), not authored text.
 * @param {Element} block The block element
 */

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function stars(name, size) {
  const s = el('span', `stars${size < 16 ? ' small' : ''}`);
  s.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 5; i += 1) {
    const img = el('img');
    Object.assign(img, { src: `/icons/${name}.svg`, alt: '', width: size, height: size });
    s.append(img);
  }
  return s;
}

function price(p, cls) {
  const [dollars, cents = ''] = String(p).split('.');
  const out = el('span', cls, dollars);
  out.append(el('sup', '', `.${cents}`));
  return out;
}

function title(item, tag) {
  const t = el(tag, 'product-title');
  if (item.brand) t.append(el('strong', '', item.brand), ' ');
  t.append(item.title);
  return t;
}

function gridCard(item) {
  const li = el('li', 'product-card');
  const media = el('a', 'product-card-image');
  media.href = item.href;
  const img = el('img');
  Object.assign(img, { src: item.image, alt: item.alt, width: 200, height: 200, loading: 'lazy' });
  media.append(img);
  const rating = el('p', 'product-card-rating');
  rating.append(stars('star', 16), el('span', 'product-card-score', item.rating), el('span', 'product-card-count', `(${item.count})`));
  const name = el('a', 'product-card-name');
  name.href = item.href;
  name.append(title(item, 'span'));
  li.append(media, rating, name, price(item.price, 'product-card-price'));
  if (item.was) li.append(el('p', 'product-card-was', item.was));
  if (item.save) li.append(el('p', 'product-card-save', item.save));
  const cta = el('a', 'button secondary', item.cta);
  cta.href = item.href;
  li.append(cta);
  return li;
}

function compactCard(item) {
  const li = el('li', 'compact-card');
  const a = el('a', 'compact-card-link');
  a.href = item.href;
  const img = el('img');
  Object.assign(img, { src: item.image, alt: item.alt, width: 120, height: 120, loading: 'lazy' });
  const rating = el('span', 'compact-card-rating');
  rating.append(stars('star-orange', 12), el('strong', '', item.rating), el('span', '', `(${item.count})`));
  a.append(img, rating, title(item, 'h4'), price(item.price, `compact-card-price${item.was ? ' sale' : ''}`));
  if (item.was) {
    const deal = el('span', 'compact-card-deal');
    deal.append(el('span', 'compact-card-was', item.was), el('span', 'compact-card-save', item.save));
    a.append(deal);
  }
  const cta = el('a', 'button secondary', item.cta);
  cta.href = item.href;
  li.append(a, cta);
  return li;
}

export default async function decorate(block) {
  const [headRow, linkRow, sheetRow] = [...block.children];
  const head = headRow ? headRow.firstElementChild : null;
  if (head) head.className = 'product-carousel-head';
  const link = linkRow && linkRow.querySelector('a');
  const sheet = sheetRow ? sheetRow.textContent.trim() : '';
  if (linkRow) linkRow.remove();
  if (sheetRow) sheetRow.remove();
  const compact = block.classList.contains('compact');
  const row = el('ul', compact ? 'compact-row' : 'product-row');
  const track = el('div', 'product-carousel-track');
  track.append(row);
  const next = el('button', 'carousel-next');
  next.type = 'button';
  next.setAttribute('aria-label', 'Next');
  const chevron = el('img');
  Object.assign(chevron, { src: '/icons/chevron-right.svg', alt: '', width: 24, height: 24 });
  next.append(chevron);
  next.addEventListener('click', () => row.scrollBy({ left: row.clientWidth * 0.8, behavior: 'smooth' }));
  track.append(next);
  block.append(track);
  if (!link || !sheet) return;
  try {
    const url = new URL(link.href, window.location);
    url.searchParams.set('sheet', sheet);
    const resp = await fetch(url.pathname + url.search);
    if (!resp.ok) throw new Error(`products ${resp.status}`);
    const json = await resp.json();
    (json.data || []).forEach((item) => row.append(compact ? compactCard(item) : gridCard(item)));
  } catch (e) {
    block.dataset.productsError = e.message;
  }
}
