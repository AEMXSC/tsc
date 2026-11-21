/**
 * Hero zone "1Main2Third". Row 1: main picture | list of hotspot links (one per tile painted in the
 * image, left to right). Rows 2+: side picture | link. Pictures are moved into their links (EW6:
 * the authored anchor is read for href, then unwrapped into the image link).
 * @param {Element} block The block element
 */
function linkPicture(picture, a, cls) {
  const link = document.createElement('a');
  link.className = cls;
  link.href = a.href;
  link.append(picture);
  return link;
}

export default function decorate(block) {
  const [mainRow, ...sideRows] = [...block.children];
  const main = document.createElement('div');
  main.className = 'hero-zone-main';
  const [picCell, spotCell] = [...mainRow.children];
  const picture = picCell.querySelector('picture');
  if (picture) main.append(picture);
  const img = picture && picture.querySelector('img');
  if (img) img.setAttribute('fetchpriority', 'high');
  [...(spotCell ? spotCell.querySelectorAll('a') : [])].forEach((a, n) => {
    a.className = `hero-zone-spot hero-zone-spot-${n + 1}`;
    a.setAttribute('aria-label', img ? img.alt : a.href);
    a.textContent = '';
    main.append(a);
  });
  const side = document.createElement('div');
  side.className = 'hero-zone-side';
  sideRows.forEach((row) => {
    const p = row.querySelector('picture');
    const a = row.querySelector('a');
    if (p && a) side.append(linkPicture(p, a, 'hero-zone-tile'));
    else if (p) side.append(p);
  });
  block.replaceChildren(main, side);
}
