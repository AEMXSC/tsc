/*
 * Builds src/seed.json from the TSC product lists the site already serves (/data/products.json):
 * one product per product page, its part number taken from the Scene7 image name, and two
 * promotions for the products the lists show with a was price.
 *
 *   node scripts/build-seed.mjs [products.json URL]
 */
import { writeFile } from 'node:fs/promises';

const SOURCE = process.argv[2] || 'https://main--tsc--aemxsc.aem.live/data/products.json';
const PDP = /^https:\/\/www\.tractorsupply\.com\/tsc\/product\/([^/?#]+)$/;
const GIFTS = 'promo-holiday-gifts';
const SAVINGS = 'promo-holiday-savings';

const cents = (s) => {
  const m = /\$?\s*([\d,]+(?:\.\d{2})?)/.exec(s || '');
  return m ? Math.round(parseFloat(m[1].replace(/,/g, '')) * 100) : null;
};

async function main() {
  const res = await fetch(SOURCE);
  if (!res.ok) throw new Error(`${SOURCE}: ${res.status}`);
  const lists = await res.json();
  const bySlug = new Map();
  lists[':names'].forEach((list) => {
    lists[list].data.forEach((row) => {
      const slug = (PDP.exec(row.href) || [])[1];
      const partNumber = (/\/TractorSupplyCompany\/(\d+)/.exec(row.image) || [])[1];
      if (!slug || !partNumber) throw new Error(`Unexpected row in ${list}: ${row.href}`);
      const offer = cents(row.price);
      const was = cents(row.was);
      const known = bySlug.get(slug);
      if (known) {
        // the same product in a second list: keep the first, but a deal seen anywhere counts
        if (!known.listPrice && was) Object.assign(known, { listPrice: was, offerPrice: offer, promotionId: list === 'gifts' ? GIFTS : SAVINGS });
        return;
      }
      bySlug.set(slug, {
        id: String(30000 + bySlug.size),
        partNumber,
        name: row.title,
        manufacturer: row.brand,
        slug,
        image: row.image.replace(/\?.*$/, ''),
        rating: row.rating,
        reviews: row.count,
        cta: row.cta,
        offerPrice: offer,
        listPrice: was && was > offer ? was : null,
        promotionId: null,
      });
      const p = bySlug.get(slug);
      if (p.listPrice) p.promotionId = list === 'gifts' ? GIFTS : SAVINGS;
    });
  });
  const seed = {
    storeId: '10151',
    source: SOURCE,
    products: [...bySlug.values()],
    promotions: [
      {
        promotionId: GIFTS,
        name: 'Holiday gift deals',
        description: 'Gifts for the family and the homestead, marked down until Christmas Eve.',
        startDate: '2026-11-20T00:00:00.000Z',
        endDate: '2026-12-25T04:59:59.000Z',
      },
      {
        promotionId: SAVINGS,
        name: 'Holiday savings event',
        description: 'Storewide markdowns on power equipment, pet and farm supplies.',
        startDate: '2026-11-20T00:00:00.000Z',
        endDate: '2027-01-03T04:59:59.000Z',
      },
    ],
  };
  await writeFile(new URL('../src/seed.json', import.meta.url), `${JSON.stringify(seed, null, 1)}\n`);
  const deals = seed.products.filter((p) => p.promotionId);
  process.stdout.write(`${seed.products.length} products, ${deals.length} on a promotion\n`);
}

main().catch((e) => { process.stderr.write(`${e.message}\n`); process.exit(1); });
