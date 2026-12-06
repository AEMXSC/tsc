import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  findDates, civil, civilToMs, CLAIM, ENDS_HEADER,
} from '../dates.js';

const iso = (ms) => new Date(ms).toISOString();

test('Central midnight round-trips, across daylight saving', () => {
  assert.equal(iso(civilToMs({ y: 2026, mo: 11, d: 29 })), '2026-11-29T06:00:00.000Z'); // CST, UTC-6
  assert.equal(iso(civilToMs({ y: 2026, mo: 7, d: 4 })), '2026-07-04T05:00:00.000Z'); // CDT, UTC-5
  assert.deepEqual(civil(Date.parse('2026-11-29T06:00:00Z')).d, 29);
});

test('a same-month range with a year: "November 23–29, 2026"', () => {
  const [r] = findDates('Black Friday Deals — Valid November 23–29, 2026 for small acreage', 2026);
  assert.equal(r.kind, 'range');
  assert.equal(r.phrase, 'November 23–29, 2026');
  assert.equal(iso(r.start), '2026-11-23T06:00:00.000Z');
  assert.equal(iso(r.end), '2026-11-30T06:00:00.000Z');
});

test('numeric ranges with 4- and 2-digit years', () => {
  const [a] = findDates('Offer valid 11/9/2026–11/29/2026', 2026);
  assert.equal(a.kind, 'range');
  assert.equal(iso(a.start), '2026-11-09T06:00:00.000Z');
  const [b] = findDates('between 10/28/26–11/11/26', 2026);
  assert.equal(iso(b.end), '2026-11-12T06:00:00.000Z');
});

test('a cross-month range takes the year from its end', () => {
  const [r] = findDates('Runs Nov 30 – Dec 2, 2026', 2025);
  assert.equal(r.kind, 'range');
  assert.equal(civil(r.start).y, 2026);
  assert.equal(civil(r.start).mo, 11);
});

test('a single day after "through" is an end date; a missing year is the given one', () => {
  const [d] = findDates('Black Friday deals run through November 29', 2026);
  assert.equal(d.kind, 'day');
  assert.equal(d.endsBy, true);
  assert.equal(iso(d.end), '2026-11-30T06:00:00.000Z');
  const [plain] = findDates('Pick up on Dec 12', 2026);
  assert.equal(plain.endsBy, false);
});

test('records of the past and non-dates are skipped', () => {
  assert.equal(findDates('Prices as of Nov 2, 2026', 2026).length, 0);
  assert.equal(findDates('December 2026 catalogue, 13/45/2026', 2026).length, 0);
});

test('deal wording and end-date column headers', () => {
  ['20% off, from $3.19', 'Save up to $500', '$10 off + 1,000 Bonus Points', 'On sale now'].forEach((s) => assert.ok(CLAIM.test(s), s));
  assert.ok(!CLAIM.test('Free delivery on eligible orders'));
  assert.ok(ENDS_HEADER.test('Valid through'));
  assert.ok(!ENDS_HEADER.test('Price / Savings'));
});
