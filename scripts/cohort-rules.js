/*
 * Tractor Supply homepage cohort rules (homepage-cohorts engine; first match wins).
 * MODELLED: tractorsupply.com's homepage is a Next.js app that sends no Optel data, so shares are
 * sized on Optel bundles of the site's AEM content pages (30 days to 2026-11-20). Treat them as
 * estimates of how visitors arrive at tractorsupply.com; review.js measures the real shares once
 * the experiment runs on this EDS homepage. Rule ids are measurement keys: never rename them.
 */
export default {
  experiment: 'homepage-cohorts',
  pocPath: '/new',

  intents: [
    ['poultry', 'chick|poultry|coop|layer'],
    ['pet', 'pet|dog|cat|vet|vaccin|petvet'],
    ['prepare', 'storm|generator|heater|propane|winter|cold-weather|drought'],
    ['gifts', 'gift|holiday|christmas|black-friday'],
    ['credit', 'credit|tsc-card|klarna'],
  ],

  insights: { src: '/cohorts/cohorts.json', label: 'Optel (TSC content pages)', pages: { '/tsc/cms/credit': 'Credit center', '/tsc/services/petvet': 'PetVet clinics' } },

  conversion: { click: 'add to cart|choose options|checkout', path: '^/tsc/(cart|checkout)', label: 'add to cart' },

  memory: {
    storeKey: 'cohorts-v1',
    sessionGapMs: 30 * 60 * 1000,
    // US-only site: on-device memory without a consent gate (revisit if the site serves Quebec)
    requireConsent: false,
    signIn: 'a[href*="Logon"], a[href*="logon"], a[href*="AccountDashboard"], [data-signin]',
  },

  experiences: {
    agent: { label: 'Personal agent: plain facts', sub: 'Store, hours, services and prices as text, nothing behind carousels' },
    'paid-search': { label: 'Paid search: answer the ad', sub: 'The searched category and deals first, pickup today' },
    email: { label: 'Email: continue the offer', sub: 'The emailed deal first, Neighbor\'s Club points' },
    social: { label: 'Social: inspiration', sub: 'Life Out Here stories and seasonal projects' },
    weather: { label: 'Weather-driven: get ready', sub: 'Heat, generators and propane refill at your store' },
    member: { label: 'Neighbor\'s Club member', sub: 'Rewards and reorder first' },
    cardholder: { label: 'TSC cardmember: the card first', sub: 'Manage account and payment, cardmember offers' },
    returning: { label: 'Returning visitor', sub: 'Pick up the interest, local store services' },
    mobile: { label: 'Mobile: quick tasks', sub: 'Store, order status, weekly ad, shorter page' },
  },

  sources: [
    { id: 'weather', label: 'From a weather site', referrer: ['weather.com', 'wunderground.com', 'accuweather.com'] },
    { id: 'email', label: 'From an email client', referrer: ['mail.google.com', 'outlook.live.com', 'mail.yahoo.com'] },
  ],

  rules: [
    {
      id: 'agent', label: 'A personal AI agent', experience: 'agent', intent: 'utm',
      when: { agent: true }, goal: { click: 'store|hours|service|add to cart' },
    },
    {
      id: 'paid-search', label: 'Paid search click', experience: 'paid-search', intent: 'utm',
      when: { paid: ['google', 'microsoft'] }, goal: { click: 'add to cart|choose options|shop' },
    },
    {
      id: 'email', label: 'From an email', experience: 'email', intent: 'utm',
      when: { any: [{ utm: { medium: '^e-?mail$' } }, { referrer: ['mail.google.com', 'outlook.live.com', 'mail.yahoo.com'] }] },
      goal: { click: 'shop|offer|deal|add to cart' },
    },
    {
      id: 'paid-social', label: 'Social, paid or organic', experience: 'social',
      when: { any: [{ paid: ['facebook', 'tiktok', 'pinterest'] }, { source: 'social' }] }, goal: { click: 'shop|read|add to cart' },
    },
    {
      id: 'weather', label: 'From a weather site', experience: 'weather',
      when: { referrer: ['weather.com', 'wunderground.com', 'accuweather.com'] }, goal: { click: 'generator|heater|propane|add to cart' },
    },
    {
      id: 'member', label: 'Signed-in Neighbor\'s Club member', experience: 'member',
      when: { signedIn: true },
      // not in Optel: views that click sign-in or rewards today are recognised on their next visit
      // (TSC's own controls: /tsc/auth, the header profile button, account, orders, reward points)
      model: { click: 'logon|sign in|rewards|neighbors-club|/tsc/auth|AccountDashboardView|/tsc/orders|profile-(mobile-)?(primary|secondary)-text|rewardPointText' },
      goal: { click: 'reorder|buy it again|rewards|add to cart' },
    },
    {
      id: 'cardholder', label: 'TSC credit cardmember', experience: 'cardholder', intent: 'memory',
      // on this site: the credit center is the visitor's main interest (pages visited)
      when: { interest: ['credit'] },
      // not in Optel: views that open the card account today (Citi servicing) are recognised next visit
      model: { click: 'citiretailservices\\.citibankonline' },
      goal: { click: 'manage account|make payment|citibankonline|offer' },
      goalLabel: 'manage the card or open a cardmember offer',
    },
    {
      id: 'returning', label: 'Back with an interest', experience: 'returning', intent: 'memory',
      when: { visits: { min: 2 }, interest: true, source: ['direct', 'search', 'other'] },
      model: { clickIntent: true },
      goal: { click: 'shop|store|add to cart' },
    },
    {
      id: 'mobile', label: 'First visit on a phone', experience: 'mobile',
      when: { device: 'mobile', visits: { max: 1 } }, goal: { navigate: true },
    },
  ],

  scenarios: [
    ['No signal', {}],
    ['Paid search: chick feed', { gclid: 'demo', utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'poultry' }],
    ['From the weekly email', { utm_source: 'zeta', utm_medium: 'email', utm_campaign: 'black-friday' }],
    ['From a weather site', { ref: 'weather.com' }],
    ['A personal AI agent', { agent: 'chatgpt-agent' }],
    ['Neighbor\'s Club member', {}, { visits: 3, signedIn: true }],
    ['TSC cardmember', {}, { visits: 3, interests: { credit: 2 } }],
    ['Back, read about chicks', {}, { visits: 2, interests: { poultry: 3 } }],
    ['First visit on a phone', { cohort: 'mobile' }],
  ],
};
