/**
 * Image banner(s). Rows: picture | link. The link wraps its picture (EW6); variants: "stack"
 * (rows one under another) and "pair" (two half-width banners).
 * @param {Element} block The block element
 */
export default function decorate(block) {
  [...block.children].forEach((row) => {
    const picture = row.querySelector('picture');
    const a = row.querySelector('a');
    if (picture && a) {
      a.textContent = '';
      a.className = 'banner-link';
      a.append(picture);
      row.replaceChildren(a);
    } else if (picture) row.replaceChildren(picture);
    row.className = 'banner-item';
  });
}
