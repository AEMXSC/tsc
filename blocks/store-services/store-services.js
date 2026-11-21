/**
 * Store services. Row 1: heading + store | change + view-all links. Rows 2+: one service each:
 * icon, <h3>, description, availability | More Info + Other Locations links. Authored nodes are
 * moved into card wrappers (EW1).
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const head = block.firstElementChild;
  if (head) head.className = 'store-services-head';
  const rows = [...block.children].slice(1);
  const list = document.createElement('ul');
  rows.forEach((row) => {
    const li = document.createElement('li');
    const info = row.children[0];
    const links = row.children[1];
    if (info) { info.className = 'store-services-info'; li.append(info); }
    if (links) { links.className = 'store-services-links'; li.append(links); }
    list.append(li);
    row.remove();
  });
  block.append(list);
}
