/*
 * Commerce client shared by the product-carousel block and the Commerce panel.
 * Reads the HCL Commerce API (Query service v2 shapes); for the demo that is the mock in
 * workers/commerce. Pointing at real HCL means changing COMMERCE_API and STORE_ID.
 */

export const COMMERCE_API = 'https://tsc-commerce.compass-xsc.workers.dev';
export const STORE_ID = '10151';
export const PDP_ORIGIN = 'https://www.tractorsupply.com';

/** The product slug a product-page link names, or '' (https://www.tractorsupply.com/tsc/product/<slug>). */
export function slugOf(href) {
  try {
    const url = new URL(href, PDP_ORIGIN);
    if (!/(^|\.)tractorsupply\.com$/.test(url.hostname)) return '';
    return (/^\/tsc\/product\/([^/?#]+)\/?$/.exec(url.pathname) || [])[1] || '';
  } catch {
    return '';
  }
}

const priceOf = (p, usage) => {
  const v = (p.price || []).find((x) => x.usage === usage)?.value;
  return v ? parseFloat(v) : null;
};
const attrOf = (p, id) => (p.attributes || []).find((a) => a.identifier === id)?.values?.[0]?.value || '';

/** An HCL catalogue entry as the plain product the site renders (prices in dollars). */
export function toProduct(p) {
  const now = priceOf(p, 'Offer');
  const list = priceOf(p, 'Display');
  return {
    partNumber: p.partNumber,
    slug: slugOf(p.seo?.href || ''),
    brand: p.manufacturer || '',
    title: p.name,
    name: [p.manufacturer, p.name].filter(Boolean).join(' '),
    href: `${PDP_ORIGIN}${p.seo?.href || ''}`,
    image: p.thumbnail,
    rating: attrOf(p, 'rating'),
    count: attrOf(p, 'reviewCount'),
    cta: attrOf(p, 'ctaLabel'),
    now,
    was: list && now != null && list > now ? list : null,
  };
}

const money = (n) => `$${n.toFixed(2)}`;

/** The card fields the product-carousel renders (the same fields as the /data/products.json rows). */
export function toCard(p, label = { was: 'Was', save: 'Save' }) {
  return {
    brand: p.brand,
    title: p.title,
    href: p.href,
    image: `${p.image}?$456$`,
    alt: p.name,
    rating: p.rating,
    count: p.count,
    price: money(p.now),
    was: p.was ? `${label.was} ${money(p.was)}` : '',
    save: p.was ? `${label.save} (${Math.round(((p.was - p.now) / p.was) * 100)}%)` : '',
    cta: p.cta,
  };
}

let catalogue;
/** Every product in the catalogue, once per page; rejects when commerce can't be read. */
export function loadCatalogue() {
  if (!catalogue) {
    const url = `${COMMERCE_API}/search/resources/api/v2/products?storeId=${STORE_ID}&limit=500`;
    catalogue = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`commerce ${r.status}`);
        return r.json();
      })
      .then((json) => (json.contents || []).map(toProduct))
      .catch((e) => {
        catalogue = null; // let a later call try again
        throw e;
      });
  }
  return catalogue;
}
