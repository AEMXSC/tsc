/* Entry: node stardust/replica/tools/render-home.mjs → stardust/prototypes/index-proposed.html */
import fs from 'node:fs';
import path from 'node:path';
import { header, ROOT } from './build-home.mjs';
import { benefits, hero, categories, banners, gridCarousel, compactCarousel, disclaimerHeading } from './home-sections.mjs';
import { topSellersPair, petBrands, trending, recommended, storeServices, legal, siteFooter } from './home-lower.mjs';

// Section order = captured data-aem-item order on the source homepage (personalizedbar is 0px there).
const main = [
  benefits(),
  hero(),
  categories(),
  banners('retailmediabanner', 'promo-banner stack'),
  topSellersPair(),
  banners('promotionalbannerzon_865876099'),
  compactCarousel('targetcontainer_9363_526269585'),
  disclaimerHeading('legaldisclaimer_copy_1015580170'),
  banners('promotionalbannerzon_328895419'),
  compactCarousel('targetcontainer_9363_787237101'),
  banners('promotionalbannerzon_1819991872', 'promo-banner pair'),
  gridCarousel('targetcontainer', { tabs: true, cls: 'sale', extraHead: '<a class="product-panel-all" href="https://www.tractorsupply.com/tsc/sale">Shop All</a>' }),
  disclaimerHeading('legaldisclaimer_copy_725795866'),
  banners('promotionalbannerzon'),
  compactCarousel('targetcontainer_9363'),
  petBrands(),
  banners('dynamicncbanner'),
  trending(),
  recommended(),
  storeServices(),
  legal(),
].join('\n');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>For Life Out Here | Tractor Supply Co.</title>
<meta name="description" content="Tractor Supply Co. homepage (stardust replica archetype)">
<meta name="robots" content="noindex">
<link rel="stylesheet" href="tsc-canon.css">
<link rel="stylesheet" href="index.css">
</head>
<body>
${header()}
<main id="app-container-id" class="app-container home-main">
${main}
</main>
${siteFooter()}
</body>
</html>
`;
const out = path.join(ROOT, 'stardust/prototypes/index-proposed.html');
fs.writeFileSync(out, html);
console.log(`wrote ${out} (${(html.length / 1024).toFixed(0)} KB)`);
