import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

/**
 * TSC footer (replica). Reads the authored /footer fragment, three sections:
 *   1. email signup: icon, <h2>, <p>, "Sign Up" link
 *   2. link columns: <h3> + <ul> per column, then Stay Connected / Tractor Supply App
 *   3. legal links <ul> + copyright <p>
 * Authored nodes are moved into column wrappers (EW1); the signup fields are presentational.
 * @ew-exempt signup inputs: presentational form fields, captured state (submit goes to the live site).
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : '/footer';
  const fragment = await loadFragment(footerPath);
  if (!fragment) return;
  const [signup, columns, legal] = [...fragment.children];

  if (signup) {
    signup.classList.add('footer-signup');
    const copy = document.createElement('div');
    copy.className = 'footer-signup-copy';
    const h2 = signup.querySelector('h2');
    const p = h2 && h2.nextElementSibling;
    if (h2) h2.before(copy);
    if (h2) copy.append(h2);
    if (p) copy.append(p);
    const fields = document.createElement('div');
    fields.className = 'footer-signup-fields';
    [['First Name', ''], ['Last Name', ''], ['Email', 'wide']].forEach(([name, cls]) => {
      const input = document.createElement('input');
      input.setAttribute('aria-label', name);
      input.placeholder = `${name}*`;
      if (cls) input.className = cls;
      fields.append(input);
    });
    copy.after(fields);
  }

  if (columns) {
    columns.classList.add('footer-columns');
    const wrap = columns.querySelector('.default-content-wrapper') || columns;
    const kids = [...wrap.children];
    const groups = [];
    kids.forEach((el) => {
      if (el.tagName === 'H3') groups.push([el]);
      else if (groups.length) groups.at(-1).push(el);
    });
    // Neighbor's Club + Credit Center share a column; Stay Connected + Tractor Supply App share one.
    const stack = { "Neighbor's Club": 'a', 'Credit Center': 'a', 'Stay Connected': 'b', 'Tractor Supply App': 'b' };
    const cols = {};
    groups.forEach((g) => {
      const key = stack[g[0].textContent.trim()] || g[0].textContent.trim();
      if (!cols[key]) {
        cols[key] = document.createElement('div');
        cols[key].className = 'footer-col';
        wrap.append(cols[key]);
      }
      cols[key].append(...g);
    });
    const last = cols.b;
    if (last) last.classList.add('footer-connect');
  }

  if (legal) legal.classList.add('footer-legal');

  block.textContent = '';
  block.append(...fragment.children);
}
