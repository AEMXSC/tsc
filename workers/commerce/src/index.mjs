/*
 * A small mock of the HCL Commerce REST API for the TSC demo (not HCL; prices are the ones captured
 * from tractorsupply.com, deals are illustrative). Pattern from keepthebyte/weeks-table's
 * commercetools mock.
 *
 *   GET  /search/resources/api/v2/products?storeId=…   searchTerm, partNumber (repeatable), limit, offset
 *   GET  /wcs/resources/store/{storeId}/promotion      every promotion, its state and catalog entries
 *   GET  /admin                                        demo control: change a price, end a promotion
 *   GET  /admin/api                                    the demo overrides
 *   POST /admin/api/products/{partNumber}              { offer: "17.19", list: "19.99" | "" }   x-admin-key
 *   POST /admin/api/promotions/{promotionId}           { status: "Active" | "Inactive" }       x-admin-key
 *   POST /admin/api/reset                                                                      x-admin-key
 */
import { DurableObject } from 'cloudflare:workers';
import seed from './seed.json';
import adminHtml from './admin.html';
import {
  catalogue, searchProducts, listPromotions, priceInput,
} from './hcl.mjs';

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type, x-admin-key',
  'access-control-max-age': '86400',
};
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS },
});
// HCL's error envelope
const error = (status, errorKey, errorMessage) => json({ errors: [{ errorKey, errorMessage, errorCode: String(status) }] }, status);

/** Demo state (price overrides, ended promotions): one Durable Object, so a change is seen everywhere at once. */
export class Store extends DurableObject {
  async read() { return (await this.ctx.storage.get('state')) || {}; }

  async write(state) { await this.ctx.storage.put('state', state); }
}
const store = (env) => env.STATE.get(env.STATE.idFromName('tsc'));

async function authorized(request, env) {
  const given = new TextEncoder().encode(request.headers.get('x-admin-key') || '');
  const want = new TextEncoder().encode(env.ADMIN_KEY || '');
  // no key configured means no writes (secure by default)
  return want.length > 0 && given.length === want.length && crypto.subtle.timingSafeEqual(given, want);
}

async function admin(request, env, path) {
  const db = store(env);
  if (request.method === 'GET' && path === '/admin/api') return json(await db.read());
  if (request.method !== 'POST') return error(405, '_ERR_METHOD', 'Use POST');
  if (!(await authorized(request, env))) return error(401, '_ERR_INVALID_KEY', 'Admin key required');
  if (path === '/admin/api/reset') {
    await db.write({});
    return json({ ok: true });
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return error(400, '_ERR_BAD_JSON', 'Send a JSON object');
  const state = await db.read();
  let m = /^\/admin\/api\/products\/(\d{1,12})$/.exec(path);
  if (m) {
    if (!seed.products.some((p) => p.partNumber === m[1])) return error(404, '_ERR_NOT_FOUND', `No product ${m[1]}`);
    let change;
    try {
      change = { offerPrice: priceInput(body.offer), listPrice: priceInput(body.list ?? '', { allowEmpty: true }) };
    } catch (e) {
      return error(400, '_ERR_BAD_PRICE', e.message);
    }
    state.products = { ...state.products, [m[1]]: { ...change, at: new Date().toISOString() } };
    await db.write(state);
    return json({ ok: true, product: state.products[m[1]] });
  }
  m = /^\/admin\/api\/promotions\/([a-z0-9-]{1,64})$/.exec(path);
  if (m) {
    if (!seed.promotions.some((p) => p.promotionId === m[1])) return error(404, '_ERR_NOT_FOUND', `No promotion ${m[1]}`);
    if (!['Active', 'Inactive'].includes(body.status)) return error(400, '_ERR_BAD_STATUS', 'status is Active or Inactive');
    state.promotions = { ...state.promotions, [m[1]]: { status: body.status, at: new Date().toISOString() } };
    await db.write(state);
    return json({ ok: true, promotion: state.promotions[m[1]] });
  }
  return error(404, '_ERR_NOT_FOUND', `No route ${path}`);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    try {
      if (path === '/') {
        return json({
          name: 'HCL Commerce API mock (demo)', storeId: seed.storeId, products: seed.products.length, admin: '/admin',
        });
      }
      if (path === '/admin') {
        return new Response(adminHtml, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
      }
      if (path.startsWith('/admin/api')) return await admin(request, env, path);
      if (request.method !== 'GET') return error(405, '_ERR_METHOD', 'Use GET');

      if (path === '/search/resources/api/v2/products') {
        const storeId = url.searchParams.get('storeId');
        if (storeId !== seed.storeId) return error(400, '_ERR_STORE_ID', `storeId must be ${seed.storeId}`);
        const list = catalogue(seed, await store(env).read());
        return json(searchProducts(list, url.searchParams, seed.storeId));
      }
      const m = /^\/wcs\/resources\/store\/([^/]+)\/promotion$/.exec(path);
      if (m) {
        if (m[1] !== seed.storeId) return error(404, '_ERR_STORE_ID', `No store ${m[1]}`);
        return json(listPromotions(seed, await store(env).read()));
      }
      return error(404, '_ERR_NOT_FOUND', `No route ${request.method} ${path}`);
    } catch (e) {
      // fail securely: no stack traces to callers
      return error(500, '_ERR_GENERIC', 'The commerce mock failed');
    }
  },
};
