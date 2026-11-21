/**
 * Cohort hero: the hero slot's version for one cohort. Rows: text (eyebrow <p>, <h2>, body <p>,
 * CTA links: bold = primary, italic = secondary) | optional tiles (<ul> of picture + link).
 * Authored nodes stay in place (EW1); the tiles are re-parented into their own links (EW6).
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const [textRow, tilesRow] = [...block.children];
  if (textRow) textRow.className = 'cohort-hero-text';
  if (!tilesRow) {
    block.classList.add('text-only');
    return;
  }
  tilesRow.className = 'cohort-hero-tiles';
  tilesRow.querySelectorAll('li').forEach((li) => {
    const picture = li.querySelector('picture');
    const a = li.querySelector('a');
    if (picture && a) a.prepend(picture);
  });
}
