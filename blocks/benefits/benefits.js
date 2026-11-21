/**
 * Benefits band (sign-in benefits). Rows: heading | benefit list | CTA.
 * Authored nodes are moved into layout wrappers, never rebuilt (EW1).
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const [head, list, cta] = [...block.children].map((row) => row.firstElementChild);
  block.classList.add('has-lock');
  [head, list, cta].forEach((cell, n) => {
    if (!cell) return;
    cell.classList.add(['benefits-head', 'benefits-list', 'benefits-cta'][n]);
  });
}
