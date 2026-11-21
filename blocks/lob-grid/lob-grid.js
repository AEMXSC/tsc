/**
 * LOB grid: one row of N cells (TSC landing-page columns). Variants: cols-1..6, hero (wide image +
 * side column), red (red caption tiles), card (white comparison cards), beige.
 * A picture followed by a link paragraph becomes an image link (EW6: the authored anchor's href is
 * read, the anchor is unwrapped into the image link); other authored nodes stay in place (EW1).
 * @param {Element} block The block element
 */
function linkPictures(cell) {
  cell.querySelectorAll('picture').forEach((picture) => {
    const p = picture.closest('p') || picture;
    const next = p.nextElementSibling;
    const a = next && next.tagName === 'P' && next.children.length === 1 ? next.querySelector('a') : null;
    if (!a || !/^https?:\/\//.test(a.textContent.trim())) return;
    const link = document.createElement('a');
    link.href = a.href;
    link.className = 'lob-grid-image';
    link.append(picture);
    p.replaceWith(link);
    next.remove();
  });
}

export default function decorate(block) {
  const cells = [...block.querySelectorAll(':scope > div > div')];
  cells.forEach((cell) => {
    cell.classList.add('lob-grid-cell');
    linkPictures(cell);
  });
}
