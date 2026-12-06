/*
 * The catalogue logic of the HCL Commerce mock, kept free of Workers APIs so it can be tested.
 * Response shapes follow HCL Commerce 9.1 (Query service v2 products, transaction-server promotions)
 * for the fields the TSC tools read; they are not a complete or exact copy of HCL.
 */

export const MAX_LIMIT = 500;
const USD = 'USD';
const dollars = (c) => (c / 100).toFixed(2);

/** A promotion's status as an admin set it (as in HCL, the dates are separate from the status). */
export function promotionStatus(override) {
  return override?.status === 'Inactive' ? 'Inactive' : 'Active';
}

/** Does the promotion price its products at this moment: Active, and inside its dates? */
export function promotionRunning(promo, override, now = Date.now()) {
  return promotionStatus(override) === 'Active'
    && Date.parse(promo.startDate) <= now && now < Date.parse(promo.endDate);
}

/** Seed products with promotions and demo price overrides applied (prices in cents). */
export function catalogue(seed, state = {}, now = Date.now()) {
  const promos = state.promotions || {};
  const live = new Set(seed.promotions
    .filter((p) => promotionRunning(p, promos[p.promotionId], now))
    .map((p) => p.promotionId));
  return seed.products.map((p) => {
    let { offerPrice, listPrice, promotionId } = p;
    if (promotionId && !live.has(promotionId)) {
      // the deal ended: back to the regular price
      offerPrice = listPrice || offerPrice;
      listPrice = null;
      promotionId = null;
    }
    const o = (state.products || {})[p.partNumber];
    if (o) {
      if (o.offerPrice != null) offerPrice = o.offerPrice;
      if (o.listPrice !== undefined) listPrice = o.listPrice;
      if (!listPrice || listPrice <= offerPrice) { listPrice = null; promotionId = null; }
    }
    return {
      ...p, offerPrice, listPrice, promotionId, changed: Boolean(o),
    };
  });
}

const attr = (identifier, name, value) => ({ identifier, name, values: [{ value: String(value) }] });

/** One catalogue entry in the Query service v2 shape. */
export function toHcl(p, storeId) {
  const price = [{
    usage: 'Offer', description: 'I', currency: USD, value: dollars(p.offerPrice), minimumQuantity: '1',
  }];
  if (p.listPrice) price.push({ usage: 'Display', description: 'L', currency: USD, value: dollars(p.listPrice) });
  return {
    id: p.id,
    partNumber: p.partNumber,
    type: 'item',
    buyable: 'true',
    storeID: storeId,
    name: p.name,
    manufacturer: p.manufacturer,
    seo: { href: `/tsc/product/${p.slug}` },
    thumbnail: p.image,
    fullImage: p.image,
    price,
    attributes: [
      attr('rating', 'Rating', p.rating),
      attr('reviewCount', 'Reviews', p.reviews),
      attr('ctaLabel', 'Call to action', p.cta),
    ],
  };
}

/** GET /search/resources/api/v2/products: searchTerm (every word), partNumber (repeatable), limit, offset. */
export function searchProducts(list, params, storeId) {
  const words = (params.get('searchTerm') || '').toLowerCase().split(/\s+/).filter(Boolean);
  const parts = params.getAll('partNumber').flatMap((s) => s.split(',')).map((s) => s.trim()).filter(Boolean);
  const limit = Math.min(Math.max(parseInt(params.get('limit') || '20', 10) || 20, 1), MAX_LIMIT);
  const offset = Math.max(parseInt(params.get('offset') || '0', 10) || 0, 0);
  const hits = list.filter((p) => {
    if (parts.length && !parts.includes(p.partNumber)) return false;
    const hay = `${p.manufacturer} ${p.name} ${p.partNumber}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  return {
    contents: hits.slice(offset, offset + limit).map((p) => toHcl(p, storeId)),
    total: hits.length,
    metaData: { price: '1' },
  };
}

/** GET /wcs/resources/store/{storeId}/promotion: each promotion, its status, dates and catalog entries. */
export function listPromotions(seed, state = {}) {
  const promos = state.promotions || {};
  const Promotion = seed.promotions.map((p) => ({
    promotionId: p.promotionId,
    promotionName: p.name,
    adminDescription: p.description,
    promotionType: 'CatalogEntryLevelPromotion',
    status: promotionStatus(promos[p.promotionId]),
    startDate: p.startDate,
    endDate: p.endDate,
    // demo simplification: the catalog entries the promotion prices, by part number
    catalogEntryPartNumbers: seed.products.filter((x) => x.promotionId === p.promotionId).map((x) => x.partNumber),
  }));
  return { Promotion, recordSetCount: String(Promotion.length), recordSetTotal: String(Promotion.length) };
}

/** Admin input: a dollar price as text or number → cents, or null for "none"; throws on bad input. */
export function priceInput(v, { allowEmpty = false } = {}) {
  if ((v === '' || v === null) && allowEmpty) return null;
  const n = typeof v === 'number' ? v : parseFloat(String(v));
  if (!Number.isFinite(n) || n <= 0 || n > 100000) throw new Error(`Not a price: ${v}`);
  return Math.round(n * 100);
}
