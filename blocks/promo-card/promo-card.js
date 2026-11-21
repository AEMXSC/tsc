/**
 * Promo card (picture over heading, text and link). Rows: picture | text cell. The text cell's
 * authored nodes stay in place (EW1); only wrapper classes are added.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const [media, text] = [...block.children];
  if (media) media.className = 'promo-card-media';
  if (text) text.className = 'promo-card-text';
}
