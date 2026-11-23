/*
 * Builds the two "after" pages for the TSC journey demo from facts already on TSC's own pages
 * (the replicas in content/ and the captured pages). Nothing here is invented: every price,
 * rate, date and service comes from content/cms/credit.html or content/index.html, and the
 * store's address, phone and opening time from the captured tractorsupply.com header.
 *   node stardust/scripts/build-new-pages.mjs
 * Writes content/new/credit.html and content/new/store-franklin-tn-37069-2314.html.
 */
import {
  read, write, section, faq, faqLd, page, btn, TSC,
} from './page-kit.mjs';

const credit = read('content/cms/credit.html').split('\n');
const home = read('content/index.html');
const CITI_MANAGE = 'https://citiretailservices.citibankonline.com/RSnextgen/svc/launch/index.action?siteId=PLCN_TRACTORSUPPLY#signon';
const CITI_APPLY = 'https://citiretailservices.citibankonline.com/apply/tractor-supply-credit-card?app=UNSOL&amp;siteId=PLCN_TRACTORSUPPLY&amp;sc=03201';

// ---------- credit ----------
const byHeading = (h) => {
  const line = credit.find((l) => l.includes(`>${h}<`));
  if (!line) throw new Error(`credit.html has no section "${h}"`);
  return line;
};
const legal = credit.find((l) => l.includes('REWARD OFFERS'));

const creditQa = [
  ['How do I pay my Tractor Supply credit card bill?', `<p>Sign in at Citi to make a payment or manage your account: <a href="${CITI_MANAGE}">Manage account &amp; make a payment</a>. You can also manage your TSC Credit Card in the <a href="${TSC}/tsc/cms/app">TSC App</a>.</p>`],
  ['What rewards does the TSC Credit Card earn?', '<p>5% in rewards every day on eligible Tractor Supply purchases, with the TSC Store Card or the TSC Visa Card. The TSC Visa Card also earns 3% at gas stations, grocery stores and on veterinary services, and 1% on all other purchases. Rewards are Neighbor&rsquo;s Club points, issued at set point thresholds, and expire in 30 days.</p>'],
  ['Is there an annual fee?', '<p>No. There is no annual fee and no membership fee.</p>'],
  ['Can I check if I prequalify without affecting my credit score?', `<p>Yes. <a href="${CITI_APPLY}">See if you prequalify</a> with no impact to your credit score.</p>`],
  ['What financing is available?', '<p>Special financing (no interest if paid in full within the promotional period): 6 months on purchases of $199 or more, 12 months on $399 or more and 24 months on $799 or more, valid 11/2/26 &ndash; 11/29/26. Major purchase plan: 36 months at 3.99% APR on purchases of $1,599 or more. Subject to credit approval.</p>'],
  ['What is the new cardmember offer?', '<p>New cardmembers earn $50 in rewards with a first qualifying purchase of $50 or more, for accounts opened 11/9/26 &ndash; 1/10/27. You must be a Neighbor&rsquo;s Club member. In store only, through 11/29/26: $50 off plus $50 in rewards on a qualifying purchase of $100 or more with a new card.</p>'],
  ['What Neighbor&rsquo;s Club status comes with the card?', '<p>Cardmembers get the top tier, Preferred Plus Neighbor.</p>'],
  ['What is the APR?', '<p>As of September 22, 2026, the purchase APR is variable 29.74% &ndash; 32.74% or non-variable 25.99%, depending on the card. The minimum interest charge is $2.00. See your card agreement for the rates that apply to you.</p>'],
  ['Does Tractor Supply have benefits for military and first responders?', `<p>Yes. Hometown Heroes honors military and first responder communities. Verify your status in your account at <a href="${TSC}/tsc/myaccount/herobenefits">Hero Benefits</a>; verified Hometown Heroes earn bonus Neighbor&rsquo;s Club points on select promotions.</p>`],
];

const creditPage = page([
  section(`<h1>TSC Credit Card</h1><p>Pay your bill, manage your account or see if you prequalify: everything for the Tractor Supply credit card in one place.</p>${btn(CITI_APPLY, 'See if you prequalify', true)}${btn(CITI_MANAGE, 'Manage account &amp; make a payment')}`,
    [['Slot', 'paths'], ['Cohorts', 'default'], ['Style', 'info']]),
  section(`<h1>Welcome back, cardmember</h1><p>Make a payment or manage your TSC Credit Card. Your card earns 5% in rewards every day at Tractor Supply.</p>${btn(CITI_MANAGE, 'Make a payment', true)}${btn(`${TSC}/tsc/cms/app`, 'Manage your card in the TSC App')}`,
    [['Slot', 'paths'], ['Cohorts', 'cardholder'], ['Style', 'info']]),
  section(`<h2>Quick answers</h2>${faq(creditQa)}`, [['Style', 'info']]),
  byHeading('Get more with a TSC Credit Card'),
  byHeading('Helpful tools for Life Out Here'),
  legal,
], [
  ['Title', 'TSC Credit Card: pay your bill, rewards and financing | Tractor Supply Co.'],
  ['Description', 'Pay your Tractor Supply credit card bill, and see the rewards (5% every day at TSC), financing, the new cardmember offer and the APR, with quick answers.'],
  ['Robots', 'noindex, nofollow'],
  ['Template', 'content'],
  ['Cohorts', 'on'],
  ['JSON-LD', JSON.stringify({ '@context': 'https://schema.org', ...faqLd(creditQa) })],
]);
write('content/new/credit.html', creditPage);

// ---------- store ----------
const STORE = {
  name: 'Grassland (Franklin) TN',
  number: '2314',
  street: '2176 Hillsboro Rd, Ste 122',
  city: 'Franklin',
  region: 'TN',
  zip: '37069',
  phone: '615-595-5700',
  opens: '8:00 am',
  // store card on tractorsupply.com/tsc/services/petvet with this store selected (saved 2026-11-21)
  hours: 'Mon&ndash;Sat 8:00 am &ndash; 9:00 pm, Sun 9:00 am &ndash; 7:00 pm',
  openingHours: ['Mo-Sa 08:00-21:00', 'Su 09:00-19:00'],
};
// The homepage's services block says PetVet is available here, but the PetVet page with this
// store selected says "Not Available at this store": the more specific page wins.
const PETVET_HERE = false;
const addr = `${STORE.street}, ${STORE.city}, ${STORE.region} ${STORE.zip}`;
const maps = `https://www.google.com/maps/dir/?api=1&amp;destination=${encodeURIComponent(addr).replace(/%20/g, '+')}`;
const tel = `tel:+1${STORE.phone.replace(/-/g, '')}`;
const services = (() => {
  const i = home.indexOf('<div class="store-services');
  const end = home.indexOf('</div></div></div>\n', i);
  if (i < 0 || end < 0) throw new Error('index.html has no store-services block');
  const block = home.slice(i, end + 18);
  if (PETVET_HERE) return block;
  return block.replace('<p><strong>Available</strong> at Grassland (Franklin) TN</p></div><div><p><a href="https://www.tractorsupply.com/tsc/services/petvet">More Info</a></p><p><a href="https://www.tractorsupply.com/tsc/store-locator?storeFilter=PET%20VET%20CLINIC">Other Locations</a>',
    '<p><strong>Not available</strong> at Grassland (Franklin) TN</p></div><div><p><a href="https://www.tractorsupply.com/tsc/services/petvet">More Info</a></p><p><a href="https://www.tractorsupply.com/tsc/store-locator?storeFilter=PET%20VET%20CLINIC">Nearby clinics</a>');
})();
if (!PETVET_HERE && !services.includes('<strong>Not available</strong>')) throw new Error('PetVet availability was not corrected in the services block');

const storeQa = [
  [`What are the hours of Tractor Supply ${STORE.name}?`, `<p>${STORE.hours}. Hours can change on holidays: call the store at <a href="${tel}">${STORE.phone}</a>.</p>`],
  [`Where is Tractor Supply ${STORE.name}?`, `<p>${addr}. <a href="${maps}">Get directions</a>.</p>`],
  ['Can I refill a propane tank here?', `<p>Yes. Propane tank refill is available at this store. <a href="${TSC}/tsc/services/propane-refill">How propane refill works</a>.</p>`],
  ['Can I rent a trailer here?', `<p>Yes. Trailer rental is available at this store. <a href="${TSC}/tsc/services/trailer-rental">Trailer rental details</a>.</p>`],
  ['Is there a PetVet clinic at this store?', `<p>No, this store does not have a PetVet clinic. <a href="${TSC}/tsc/store-locator?storeFilter=PET%20VET%20CLINIC">Find a nearby PetVet clinic</a>: most need no appointment, but check with the store, as some require one.</p>`],
  ['How much is the pet wash?', '<p>The self-serve pet wash station costs $9.99, with professional-grade grooming equipment. Preferred and Preferred Plus Neighbor&rsquo;s Club members get quarterly credits they can use for a free pet wash.</p>'],
];

const storeLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Store',
      name: `Tractor Supply ${STORE.name}`,
      branchCode: STORE.number,
      telephone: `+1-${STORE.phone}`,
      address: {
        '@type': 'PostalAddress', streetAddress: STORE.street, addressLocality: STORE.city, addressRegion: STORE.region, postalCode: STORE.zip, addressCountry: 'US',
      },
      openingHours: STORE.openingHours,
      parentOrganization: { '@type': 'Organization', name: 'Tractor Supply Co.', url: TSC },
      amenityFeature: ['Propane Tank Refill', 'Trailer Rental', 'Pet Wash Station', ...(PETVET_HERE ? ['PetVet Clinic'] : [])]
        .map((n) => ({ '@type': 'LocationFeatureSpecification', name: n, value: true })),
    },
    faqLd(storeQa),
  ],
};

const storePage = page([
  section(`<h1>Tractor Supply ${STORE.name}</h1><p>Store #${STORE.number}</p><p>${addr}</p><p><strong>${STORE.hours}</strong> &middot; <a href="${tel}">${STORE.phone}</a></p>${btn(maps, 'Get directions', true)}${btn(tel, 'Call the store')}${btn(`${TSC}/tsc/store-locator`, 'Make this my store')}`,
    [['Style', 'info']]),
  section(services),
  section(`<h2>Neighbor&rsquo;s Club perks at this store</h2><p>Preferred Neighbor&rsquo;s Club members get 2 credits a quarter, and Preferred Plus members 3, for a free pet wash, a free full-day trailer rental or free delivery. Each benefit uses one credit.&#9674;</p>${btn(`${TSC}/tsc/cms/neighbors-club`, 'Join Neighbor&rsquo;s Club', true)}`,
    [['Slot', 'offer'], ['Cohorts', 'default'], ['Style', 'info']]),
  section(`<h2>Cardmember? Pay or apply in store</h2><p>Open a TSC Credit Card in this store by 11/29/26 and get $50 off plus $50 in rewards on a qualifying purchase of $100 or more.&#8224; Already a cardmember? Your card earns 5% in rewards every day.</p>${btn(CITI_MANAGE, 'Make a payment', true)}${btn('/new/credit', 'Card rewards and financing')}`,
    [['Slot', 'offer'], ['Cohorts', 'cardholder'], ['Style', 'info']]),
  section(`<h2>Storm on the way?</h2><p>Refill your propane tanks and rent a trailer at Tractor Supply ${STORE.name}, open from ${STORE.opens}.</p>${btn(`${TSC}/tsc/services/propane-refill`, 'Propane refill', true)}${btn(maps, 'Get directions')}`,
    [['Slot', 'offer'], ['Cohorts', 'weather'], ['Style', 'info']]),
  section(`<h2>Quick answers</h2>${faq(storeQa)}`, [['Style', 'info']]),
  section('<p>&#9674;Preferred Neighbor&rsquo;s Club members receive 2 credits per quarter and Preferred Plus Neighbor&rsquo;s Club members receive 3 credits per quarter to redeem for one of the listed benefits (Pet Wash, Trailer Rental, Free Delivery). Each benefit requires one credit per use. Free Pet Wash is available at participating Tractor Supply locations. Free Trailer Rental (full day) not available in all locations. Heavy-Duty and Dump Trailers are not eligible for the Free Trailer Rental credit. Free Delivery available for select items only.</p><p>&#8224;Offer is valid for new accounts opened in store only from 11/9/26 - 11/29/26. Subject to credit approval. To qualify, you must be a member of Neighbor&rsquo;s Club, get approved for a TSC Credit Card in-store during the promotional period, and make a qualifying Tractor Supply purchase of $100 or more with your new TSC Store Card or TSC Visa Card within the promotional period. Limit one offer per New Account. Additional exclusions apply.</p>',
    [['Style', 'legal']]),
], [
  ['Title', `Tractor Supply ${STORE.name} | Store #${STORE.number} | Hours, Propane, Trailer Rental`],
  ['Description', `Tractor Supply ${STORE.name}, ${addr}. Open Mon-Sat 8 am-9 pm, Sun 9 am-7 pm. Propane refill, trailer rental and a $9.99 pet wash.`],
  ['Robots', 'noindex, nofollow'],
  ['Template', 'content'],
  ['Cohorts', 'on'],
  ['JSON-LD', JSON.stringify(storeLd)],
]);
write('content/new/store-franklin-tn-37069-2314.html', storePage);
process.stdout.write(`credit ${creditPage.length} bytes, store ${storePage.length} bytes\n`);
