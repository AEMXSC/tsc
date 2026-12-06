/*
 * Time and wording rules for the Promotions tool, kept free of the DOM so they can be tested.
 * TSC is a US retailer: Central time, and US date wording ("November 23–29, 2026",
 * "through November 29", "11/9/2026–11/29/2026", "10/28/26–11/11/26").
 */

export const TZ = 'America/Chicago';
export const TZ_LABEL = 'Central time';
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const PARTS = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23', weekday: 'short',
});

/** The Central-time calendar fields of a moment. */
export function civil(ms) {
  const p = Object.fromEntries(PARTS.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return {
    y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, wd: WEEKDAYS.indexOf(p.weekday.slice(0, 3)),
  };
}

/** The moment of a Central-time calendar time (two passes settle daylight saving). */
export function civilToMs({
  y, mo, d, h = 0, mi = 0,
}) {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let ms = guess;
  for (let i = 0; i < 2; i += 1) {
    const c = civil(ms);
    ms += guess - Date.UTC(c.y, c.mo - 1, c.d, c.h, c.mi);
  }
  return ms;
}

/** Calendar arithmetic that rolls over months and years ("Nov 31" is Dec 1). */
export function norm(y, mo, d, h = 0) {
  const n = new Date(Date.UTC(y, mo - 1, d, h));
  return {
    y: n.getUTCFullYear(), mo: n.getUTCMonth() + 1, d: n.getUTCDate(), h: n.getUTCHours(),
  };
}

const MON = '(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?';
const DASH = '\\s*(?:–|—|-|to|through|thru)\\s*';
const NUM = '(\\d{1,2})/(\\d{1,2})/(\\d{4}|\\d{2})';
const PATTERNS = [
  // 11/9/2026–11/29/2026, 10/28/26 - 11/11/26
  { kind: 'range', re: new RegExp(`\\b${NUM}${DASH}${NUM}\\b`, 'gi'), read: (m) => [[m[3], m[1], m[2]], [m[6], m[4], m[5]]] },
  // November 23, 2026 – December 1, 2026
  { kind: 'range', re: new RegExp(`\\b${MON}\\s+(\\d{1,2})(?:,\\s*(\\d{4}))?${DASH}${MON}\\s+(\\d{1,2})(?:,\\s*(\\d{4}))?\\b`, 'gi'), read: (m) => [[m[3] || m[6], m[1], m[2]], [m[6], m[4], m[5]]] },
  // November 23–29, 2026
  { kind: 'range', re: new RegExp(`\\b${MON}\\s+(\\d{1,2})${DASH}(\\d{1,2})(?:,\\s*(\\d{4}))?\\b`, 'gi'), read: (m) => [[m[4], m[1], m[2]], [m[4], m[1], m[3]]] },
  // 11/29/2026
  { kind: 'day', re: new RegExp(`\\b${NUM}\\b`, 'gi'), read: (m) => [[m[3], m[1], m[2]]] },
  // November 29, 2026 · Nov 29 · Sat, Nov 28
  { kind: 'day', re: new RegExp(`\\b${MON}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,\\s*(\\d{4}))?\\b`, 'gi'), read: (m) => [[m[3], m[1], m[2]]] },
];

function monthOf(word) {
  const n = Number(word);
  if (n) return n;
  return MONTHS.findIndex((x) => x.toLowerCase() === word.toLowerCase().slice(0, 3)) + 1;
}

/** [year, month, day] as written (year optional, 2 or 4 digits) → a calendar day, or null. */
function dayOf([y, mo, d], fallbackYear) {
  const year = !y ? fallbackYear : Number(y) + (String(y).length === 2 ? 2000 : 0);
  const month = monthOf(String(mo));
  const day = Number(d);
  if (!month || month > 12 || day < 1 || day > 31) return null;
  return { y: year, mo: month, d: day };
}

// wording that makes a date the end of something, or a record of the past
const ENDS_BEFORE = /\b(through|thru|until|till|ends?|ending|expires?|valid|by|before|last day)\b[^.]{0,12}$/i;
const PAST_BEFORE = /\b(last order|as of|saved|ago|since|posted|updated)\b[^.]{0,12}$/i;

/**
 * Every date or date range in one piece of text: { phrase, index, kind: 'range' | 'day', start, end, day, endsBy }.
 * `start` and `end` are Central-time moments; a day runs to the next midnight. A missing year is `year`.
 */
export function findDates(text, year) {
  const out = [];
  const taken = [];
  PATTERNS.forEach(({ kind, re, read }) => {
    [...text.matchAll(re)].forEach((m) => {
      const at = m.index;
      if (taken.some(([s, e]) => at < e && at + m[0].length > s)) return;
      const days = read(m).map((parts) => dayOf(parts, year));
      if (days.some((x) => !x)) return;
      const before = text.slice(Math.max(0, at - 30), at);
      if (kind === 'day' && PAST_BEFORE.test(before)) return;
      taken.push([at, at + m[0].length]);
      const last = days[days.length - 1];
      out.push({
        phrase: m[0].trim(),
        index: at,
        kind,
        start: kind === 'range' ? civilToMs(days[0]) : null,
        end: civilToMs(norm(last.y, last.mo, last.d + 1)),
        day: last,
        endsBy: kind === 'day' && ENDS_BEFORE.test(before),
      });
    });
  });
  return out.sort((a, b) => a.index - b.index);
}

/** Wording that claims a deal is on. */
export const CLAIM = /\b\d{1,2}\s?% off\b|\bsave (?:up to )?\$\s?\d|\$\s?\d+(?:\.\d\d)? off\b|\b(?:on sale|half price|bogo|buy one,? get one|clearance|special (?:price|offer))\b/i;

/** A column header that makes every date under it an end date ("Valid through", "Ends", "Expires"). */
export const ENDS_HEADER = /\b(valid (through|until|thru)|ends?|expires?|offer ends|through)\b/i;
