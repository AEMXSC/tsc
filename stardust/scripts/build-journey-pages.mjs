/*
 * Builds the two journey pages for the TSC personalization demo: Chick Days and PetVet, each
 * from the first question to the next visit. Facts come only from TSC's own pages:
 *   - tractorsupply.com/tsc/cms/chick-days (read in the browser 2026-11-22)
 *   - tractorsupply.com/tsc/services/petvet with store #2314 selected (saved 2026-11-21)
 * Questions are the ones people search for (Semrush, US, 2026-11-20). Nothing is invented:
 * where TSC's pages give no answer (chick prices, vaccine schedules), the page sends the visitor
 * to the store or a veterinarian instead of answering.
 *   node stardust/scripts/build-journey-pages.mjs
 */
import {
  write, section, faq, faqLd, page, btn, list, TSC, STORE_PAGE,
} from './page-kit.mjs';

const info = (extra = []) => [...extra, ['Style', 'info']];
const slot = (name, cohorts) => info([['Slot', name], ['Cohorts', cohorts]]);
const pageMeta = (title, description, ld) => [
  ['Title', title],
  ['Description', description],
  ['Robots', 'noindex, nofollow'],
  ['Template', 'content'],
  ['Cohorts', 'on'],
  ['JSON-LD', JSON.stringify({ '@context': 'https://schema.org', ...ld })],
];

// ---------- Chick Days ----------
const LIVE_BIRDS = `${TSC}/tsc/catalog/live-birds`;
const CHICK_CARE = `${TSC}/tsc/cms/life-out-here/the-coop/start-your-flock/how-to-care-for-new-baby-chicks`;
const NEW_CHICK = `${TSC}/tsc/cms/new-chick-care`;
const cat = (slug, text) => `<a href="${TSC}/tsc/catalog/${slug}">${text}</a>`;

const chickQa = [
  ['When does Tractor Supply get chicks?', `<p>Chick Days starts in stores in late winter or early spring. Select breeds are also available year-round at tractorsupply.com. Timing and breeds vary by store, so check with <a href="${STORE_PAGE}">your local store</a>.</p>`],
  ['Can I order baby chicks online?', `<p>Yes. Order days-old chicks online in quantities as low as 10, with free delivery, or pick up live birds at a store near you. <a href="${LIVE_BIRDS}">Shop live birds</a>.</p>`],
  ['Which breeds lay the most eggs?', '<p>Rhode Island Reds are high-producing brown-egg layers, cold and heat hardy, and do well free-range or in a confined coop. Other popular laying breeds include Australorps, Copper Marans, Wyandottes and Bantams.</p>'],
  ['Which chickens lay blue or green eggs?', '<p>Easter Egger chickens lay blue and green eggs. Many other breeds grow into pullets that lay cream or brown eggs.</p>'],
  ['What do baby chicks eat?', `<p>Chick starter feed, such as starter-grower crumbles, then grower and layer feed as they grow. Tractor Supply carries feed for every stage of a bird&rsquo;s life from Purina, DuMOR, Nutrena, Producer&rsquo;s Pride and more. ${cat('poultry-feed', 'Shop poultry feed')}.</p>`],
  ['Does Tractor Supply sell ducklings and turkeys?', '<p>Yes. Besides chicks, Tractor Supply has baby ducks, turkeys, guineas and other live poultry.</p>'],
];

const chickPage = page([
  section(`<h1>Chick Days at Tractor Supply</h1><p>Everything to start, grow and keep a backyard flock: live chicks in stores from late winter, select breeds online all year, and the feed, brooders and coops to raise them.</p>${btn(LIVE_BIRDS, 'Shop live birds', true)}${btn(STORE_PAGE, 'Check your store')}`,
    info()),
  section(`<h2>New to chicks? Start here</h2><p>Before your chicks come home, set up a warm, safe brooder. Then follow your flock from day one to laying eggs.</p>${btn(NEW_CHICK, 'New chick checklist', true)}${btn(CHICK_CARE, 'How to care for baby chicks')}`,
    slot('start', 'default')),
  section(`<h2>Order your chicks online</h2><p>Days-old chicks, available year-round at tractorsupply.com, in quantities as low as 10 and with free delivery. Or pick up live birds at a store near you during Chick Days.</p>${btn(LIVE_BIRDS, 'Shop live birds', true)}${btn(NEW_CHICK, 'New chick checklist')}`,
    slot('start', 'paid-search:poultry')),
  section(`<h2>Your chicks are home: what&rsquo;s next</h2><p>Keep them warm in the brooder, move from chick starter to grower and then layer feed, and get the coop ready before they move out.</p>${btn(CHICK_CARE, 'Baby chick care guide', true)}${btn(`${TSC}/tsc/catalog/poultry-feed`, 'Reorder feed')}`,
    slot('start', 'returning:poultry')),
  section(`<h2>Cold snap? Keep your flock warm</h2><p>Chicks need steady heat: check your brooder, heat lamp and thermometer, and prep the coop for winter.</p>${btn(`${TSC}/tsc/catalog/brooders-accessories`, 'Brooders and heat lamps', true)}${btn(STORE_PAGE, 'Check your store')}`,
    slot('start', 'weather')),
  section(`<h2>1. Choose your birds</h2>${list([
    '<strong>Rhode Island Reds:</strong> high-producing brown-egg layers, cold and heat hardy, free-range or confined.',
    '<strong>More layers:</strong> Australorps, Copper Marans, Wyandottes and Bantams.',
    '<strong>Colored eggs:</strong> Easter Eggers lay blue and green eggs.',
    '<strong>Beyond chickens:</strong> ducklings, turkeys, guineas and other live poultry.',
  ])}${btn(LIVE_BIRDS, 'Shop live birds', true)}`, info()),
  section(`<h2>2. Get the brooder ready</h2>${list([
    `${cat('brooders-accessories', 'A brooder')}, a heat lamp with bulbs and a brooder thermometer, to keep chicks warm and corralled.`,
    `${cat('poultry-bedding', 'Bedding')}, such as pine shavings.`,
    `${cat('poultry-feeders-waterers', 'A feeder and a drinker')} sized for chicks.`,
    `${cat('poultry-feed', 'Chick starter feed')}.`,
  ])}${btn(NEW_CHICK, 'New chick checklist', true)}`, info()),
  section(`<h2>3. Raise them to laying hens</h2>${list([
    'Move from chick starter to grower feed, then to layer feed (pellets or crumbles) when they start laying.',
    `Plan the move outside: ${cat('coops-pens', 'coops and pens')}, kits or pre-built, and ${cat('chicken-wire-poultry-netting', 'poultry netting')} for free-range birds.`,
    `Make care easier with ${cat('smart-coops-accessories', 'smart coops')}: automatic doors, temperature control and coop cams.`,
  ])}${btn(`${TSC}/tsc/cms/life-out-here`, 'Life Out Here guides', true)}`, info()),
  section('<h2>Quick answers</h2>' + faq(chickQa), info()),
  section('<p>Chick Days timing and bird selection may vary by location: check with your local store for the most up-to-date information. Tractor Supply works year-round with reputable poultry hatcheries, the U.S. Department of Agriculture, the Centers for Disease Control and the Livestock Conservancy on bio-security, chicken care and poultry education.</p>',
    [['Style', 'legal']]),
], pageMeta(
  'Chick Days: when chicks arrive, breeds and baby chick care | Tractor Supply Co.',
  'When Tractor Supply gets chicks, ordering chicks online (as few as 10, free delivery), the best laying breeds and what to set up before your chicks come home.',
  faqLd(chickQa),
));
write('content/new/chick-days.html', chickPage);

// ---------- PetVet ----------
const PETVET = `${TSC}/tsc/services/petvet`;
const PRICING = 'https://petvet.vippetcare.com/services-pricing';
const PACKAGES = 'https://petvet.vippetcare.com/services-pricing/service-packages';
const VACCINE_TYPES = `${TSC}/tsc/cms/life-out-here/pet/dogs/dog-vaccination-types`;
const CLINICS = `${TSC}/tsc/store-locator?storeFilter=PET%20VET%20CLINIC`;
const VACCINES = `${TSC}/tsc/cms/life-out-here/pet/dogs/pet-deworming-and-vaccine-schedule-for-dog`;

const vetQa = [
  ['Do I need an appointment at PetVet?', '<p>Usually not: at most PetVet clinics you simply show up during clinic hours. Some stores may require appointments, so check with your local store for clinic hours and services.</p>'],
  ['Is there an office visit fee?', '<p>No. Unlike veterinary offices, PetVet clinics provide necessary services with no office visit fee.</p>'],
  ['Who are the veterinarians?', '<p>PetVet clinics are run by state-licensed veterinarians, offering affordable, convenient preventative care.</p>'],
  ['What vaccines does my dog need?', `<p>It depends on your dog&rsquo;s age, health and lifestyle, so a PetVet veterinarian recommends them at the visit. Puppies need frequent visits to keep up with vaccinations. Read our <a href="${VACCINES}">dog deworming and vaccine schedule</a> and <a href="${VACCINE_TYPES}">dog vaccination types</a>.</p>`],
  ['How much do dog vaccines cost at PetVet?', `<p>See current <a href="${PRICING}">PetVet services and pricing</a>, or save with an annual <a href="${PACKAGES}">wellness package</a>.</p>`],
  ['What services does PetVet offer?', '<p>Vaccines, deworming, microchipping and wellness packages for adult dogs, puppies, adult cats and kittens.</p>'],
];

const vetPage = page([
  section(`<h1>PetVet clinics at Tractor Supply</h1><p>Affordable, convenient preventative care from state-licensed veterinarians: vaccines, deworming, microchipping and wellness packages for dogs, puppies, cats and kittens. No office visit fee.</p>${btn(CLINICS, 'Find a PetVet clinic', true)}${btn(PRICING, 'Services and pricing')}`,
    info()),
  section(`<h2>Walk in during clinic hours</h2><p>At most clinics there is no appointment: simply show up for the best recommended care for your dog, cat, puppy or kitten. Some stores may require appointments, so check clinic hours first.</p>${btn(CLINICS, 'Find a clinic near you', true)}`,
    slot('first', 'default')),
  section(`<h2>PetVet services and pricing</h2><p>Vaccines, deworming and microchipping, with no office visit fee. Compare single services with annual wellness packages.</p>${btn(PRICING, 'See services and pricing', true)}${btn(PACKAGES, 'Wellness packages')}`,
    slot('first', 'paid-search:pet')),
  section(`<h2>Welcome back: your pet&rsquo;s next visit</h2><p>Puppies and kittens need frequent visits to keep up with vaccinations; annual service packages fit adult dogs and cats. Through January 3, 2027, save up to $100 when you buy a Total Health Package with a six-month supply of NexGard PLUS (dogs) or NexGard COMBO (cats).^</p>${btn(PACKAGES, 'Wellness packages', true)}${btn(CLINICS, 'Find your clinic')}`,
    slot('first', 'returning:pet')),
  section(`<h2>1. Before the visit</h2>${list([
    `Know what your pet is due for: <a href="${VACCINES}">dog deworming and vaccine schedule</a>.`,
    `Check prices and packages: <a href="${PRICING}">services and pricing</a>.`,
    `Find a clinic and its hours: <a href="${CLINICS}">PetVet clinics near you</a>. Not every store has one: <a href="${STORE_PAGE}">Grassland (Franklin) TN</a>, for example, does not.`,
  ])}`, info()),
  section(`<h2>2. Choose a wellness package</h2>${list([
    '<strong>Adult dog:</strong> annual service packages for your dog&rsquo;s individual needs.',
    '<strong>Puppy:</strong> frequent visits to keep up with vaccinations.',
    '<strong>Adult cat:</strong> annual service packages for your cat&rsquo;s individual needs.',
    '<strong>Kitten:</strong> frequent visits to keep up with vaccinations.',
  ])}${btn(PACKAGES, 'View packages', true)}`, info()),
  section(`<h2>3. Between visits</h2>${list([
    'Save when you buy a Total Health Package with a six-month supply of NexGard PLUS (dogs) or NexGard COMBO (cats).^',
    `Bath time at the store: the self-serve pet wash costs $9.99 (<a href="${STORE_PAGE}">at Grassland (Franklin) TN</a>).`,
    'Come back when the next vaccination or annual package is due.',
  ])}`, info()),
  section('<h2>Quick answers</h2>' + faq(vetQa), info()),
  section('<p>Please check with your local store for clinic hours, appointment requirements, and availability of services offered. Some stores may require appointments.</p><p>^Offer valid through January 3rd, 2027, or while supplies last. For dogs, save $100 when you purchase a Total Health Package and a six-month supply of NexGard PLUS in the same transaction: $40 off the package and $60 off the six-month supply of NexGard PLUS. For cats, save $80 when you purchase a Total Health Package and a six-month supply of NexGard COMBO in the same transaction: $40 off the package and $40 off the six-month supply of NexGard COMBO. Limit one promotional discount per qualifying package and six-month supply purchased. Cannot be combined with other coupons, discounts, or offers. Discounts exclude medical disposal fees and package add-ons. Not redeemable for cash. Terms and conditions are subject to change.</p>',
    [['Style', 'legal']]),
], pageMeta(
  'PetVet clinics: no appointment, vaccines and wellness packages | Tractor Supply Co.',
  'PetVet at Tractor Supply: state-licensed veterinarians, no office visit fee, no appointment at most clinics. Vaccines, deworming, microchipping and wellness packages.',
  faqLd(vetQa),
));
write('content/new/petvet.html', vetPage);
process.stdout.write(`chick-days ${chickPage.length} bytes, petvet ${vetPage.length} bytes\n`);
