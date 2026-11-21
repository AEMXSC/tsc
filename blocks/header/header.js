import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

/**
 * TSC header (replica). Reads the authored /nav fragment, three sections:
 *   1. promo bar: promo text <p>, "Learn More" <p>, utility links <ul>
 *   2. masthead: logo <p>, tools <ul> (store, deliver to, search, ScoutAI, account, cart)
 *   3. category nav <ul>
 * Authored nodes are moved, never rebuilt (EW1).
 * @ew-exempt search: the search <li> becomes a form; its placeholder is the authored link text.
 * @param {Element} block The header block element
 */
function iconImg(name, w, h) {
  const img = document.createElement('img');
  Object.assign(img, { src: `/icons/${name}.svg`, alt: '', width: w, height: h });
  return img;
}

export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/nav';
  const fragment = await loadFragment(navPath);
  if (!fragment) return;
  const sections = [...fragment.children];
  const [promo, masthead, categories] = sections;

  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Main');

  if (promo) {
    promo.classList.add('header-promo');
    const more = promo.querySelector('p:nth-of-type(2) a');
    if (more) {
      more.closest('p').classList.add('header-promo-more');
      more.append(iconImg('chevron-right-white', 24, 24));
    }
    nav.append(promo);
  }

  if (masthead) {
    masthead.classList.add('header-masthead');
    const tools = masthead.querySelector('ul');
    const names = ['store', 'deliver', 'search', 'scout', 'account', 'cart'];
    if (tools) {
      [...tools.children].forEach((li, n) => li.classList.add(`header-${names[n] || 'tool'}`));
      const search = tools.querySelector('.header-search');
      const a = search && search.querySelector('a');
      if (a) {
        const form = document.createElement('form');
        form.action = a.href;
        form.setAttribute('role', 'search');
        const label = document.createElement('label');
        label.className = 'header-search-box';
        const input = document.createElement('input');
        input.type = 'search';
        input.name = 'q';
        label.append(iconImg('search', 24, 24), input, iconImg('mic', 24, 24));
        form.append(label);
        input.placeholder = a.textContent.trim();
        input.setAttribute('aria-label', 'Search');
        a.replaceWith(form);
      }
    }
    nav.append(masthead);
  }

  if (categories) {
    categories.classList.add('header-categories');
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'header-categories-more';
    more.setAttribute('aria-label', 'More categories');
    more.append(iconImg('more-vertical', 25, 24));
    categories.append(more);
    nav.append(categories);
  }

  const wrapper = document.createElement('div');
  wrapper.className = 'nav-wrapper';
  wrapper.append(nav);
  block.textContent = '';
  block.append(wrapper);
}
