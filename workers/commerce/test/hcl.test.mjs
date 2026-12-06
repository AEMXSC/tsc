import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  catalogue, searchProducts, listPromotions, priceInput, promotionStatus, promotionRunning,
} from '../src/hcl.mjs';

const NOW = Date.parse('2026-12-06T12:00:00Z');
const seed = {
  storeId: '10151',
  promotions: [{
    promotionId: 'promo-a', name: 'A', description: 'a', startDate: '2026-11-20T00:00:00Z', endDate: '2026-12-25T00:00:00Z',
  }],
  products: [
    {
      id: '1', partNumber: '111', name: 'Gas Mini Bike', manufacturer: 'Coleman', slug: 'mini-bike', image: 'i1', rating: '4.2', reviews: '9', cta: 'Add to cart', offerPrice: 79999, listPrice: 89999, promotionId: 'promo-a',
    },
    {
      id: '2', partNumber: '222', name: 'Layer Feed, 50 lb.', manufacturer: "Producer's Pride", slug: 'feed', image: 'i2', rating: '4.4', reviews: '1818', cta: 'Add to cart', offerPrice: 1719, listPrice: null, promotionId: null,
    },
  ],
};
const params = (q) => new URLSearchParams(q);

test('a running promotion keeps its deal price', () => {
  const [bike] = catalogue(seed, {}, NOW);
  assert.equal(bike.offerPrice, 79999);
  assert.equal(bike.listPrice, 89999);
  assert.equal(bike.promotionId, 'promo-a');
});

test('an ended promotion puts the regular price back', () => {
  const [bike] = catalogue(seed, { promotions: { 'promo-a': { status: 'Inactive' } } }, NOW);
  assert.equal(bike.offerPrice, 89999);
  assert.equal(bike.listPrice, null);
  assert.equal(bike.promotionId, null);
});

test('status is what the admin set; running also needs the dates', () => {
  const after = Date.parse('2026-12-26T00:00:00Z');
  assert.equal(promotionStatus(null), 'Active');
  assert.equal(promotionStatus({ status: 'Inactive' }), 'Inactive');
  assert.equal(promotionRunning(seed.promotions[0], null, NOW), true);
  assert.equal(promotionRunning(seed.promotions[0], null, after), false);
  assert.equal(promotionRunning(seed.promotions[0], { status: 'Inactive' }, NOW), false);
  // past its end date: back to the regular price, though its status stays Active
  assert.equal(catalogue(seed, {}, after)[0].offerPrice, 89999);
  assert.equal(listPromotions(seed, {}).Promotion[0].status, 'Active');
});

test('a price override wins; a was price at or below now is dropped', () => {
  const [, feed] = catalogue(seed, { products: { 222: { offerPrice: 1999, listPrice: 1500 } } }, NOW);
  assert.equal(feed.offerPrice, 1999);
  assert.equal(feed.listPrice, null);
  assert.equal(feed.changed, true);
});

test('search: every word must match, in the Query service v2 shape', () => {
  const r = searchProducts(catalogue(seed, {}, NOW), params('searchTerm=coleman bike'), '10151');
  assert.equal(r.total, 1);
  const [p] = r.contents;
  assert.equal(p.partNumber, '111');
  assert.equal(p.seo.href, '/tsc/product/mini-bike');
  assert.deepEqual(p.price.map((x) => [x.usage, x.value]), [['Offer', '799.99'], ['Display', '899.99']]);
  assert.equal(p.attributes.find((a) => a.identifier === 'rating').values[0].value, '4.2');
});

test('search: partNumber filter, limit and offset', () => {
  const list = catalogue(seed, {}, NOW);
  assert.equal(searchProducts(list, params('partNumber=222'), '10151').contents[0].partNumber, '222');
  assert.equal(searchProducts(list, params('partNumber=111,222'), '10151').total, 2);
  const paged = searchProducts(list, params('limit=1&offset=1'), '10151');
  assert.equal(paged.total, 2);
  assert.equal(paged.contents.length, 1);
  assert.equal(searchProducts(list, params('limit=99999'), '10151').contents.length, 2);
});

test('promotions list their state and catalog entries', () => {
  const r = listPromotions(seed, { promotions: { 'promo-a': { status: 'Inactive' } } }, NOW);
  assert.equal(r.Promotion[0].status, 'Inactive');
  assert.deepEqual(r.Promotion[0].catalogEntryPartNumbers, ['111']);
});

test('price input: dollars to cents; rejects junk', () => {
  assert.equal(priceInput('17.19'), 1719);
  assert.equal(priceInput('', { allowEmpty: true }), null);
  assert.throws(() => priceInput(''));
  assert.throws(() => priceInput('-3'));
  assert.throws(() => priceInput('abc'));
  assert.throws(() => priceInput('1e9'));
});
