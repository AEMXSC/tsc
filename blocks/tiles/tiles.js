/**
 * Tiles: round category icons with a label (default) or brand logos (variant "brands").
 * Rows: picture | link. Each row becomes one tile; the authored link wraps its picture (EW6).
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const picture = row.querySelector('picture');
    const a = row.querySelector('a');
    const li = document.createElement('li');
    if (a) {
      const label = document.createElement('span');
      label.className = 'tiles-label';
      if (!block.classList.contains('brands')) label.append(...a.childNodes);
      else a.textContent = '';
      if (picture) a.prepend(picture);
      if (label.childNodes.length) a.append(label);
      li.append(a);
    } else if (picture) li.append(picture);
    ul.append(li);
  });
  block.replaceChildren(ul);
}
