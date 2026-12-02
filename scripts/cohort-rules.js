/*
 * Tractor Supply homepage cohort rules (homepage-cohorts engine; first match wins).
 * MODELLED: tractorsupply.com's homepage is a Next.js app that sends no Optel data, so shares are
 * sized on Optel bundles of the site's AEM content pages (30 days to 2026-12-02). Treat them as
 * estimates of how visitors arrive at tractorsupply.com; review.js measures the real shares once
 * the experiment runs on this EDS homepage. Rule ids are measurement keys: never rename them.
 */
export default {
  experiment: 'homepage-cohorts',
  pocPath: '/new',

  // Meta Muse doesn't sign its page loads: the agent front door Worker names it from its network.
  // Asked only by Linux desktop Chrome (how Muse browses), at most 800 ms (cohorts.js lookupAgent).
  agentLookup: { url: 'https://agent-front-door-tsc.compass-xsc.workers.dev/__agent', ua: 'X11; Linux x86_64', timeoutMs: 800 },

  intents: [
    ['poultry', 'chick|poultry|coop|layer'],
    ['pet', 'pet|dog|cat|vet|vaccin|petvet'],
    ['prepare', 'storm|generator|heater|propane|winter|cold-weather|drought'],
    ['gifts', 'gift|holiday|christmas|black-friday'],
    ['credit', 'credit|tsc-card|klarna'],
    // personas (Brand Visibility personas of the brand): what the visitor browsed on earlier visits
    ['livestock', 'livestock|horse|equine|cattle|goat|sheep|forage|hay|fencing|stall'],
    ['tools', 'tool|mower|chainsaw|trailer|hardware|workwear|welding'],
  ],

  // notes by id (/cohorts/insights.json) and cohorts.json are previewed, never published:
  // the numbers stay on *.aem.page, where Experience Workspace and the demo run
  insights: {
    src: '/cohorts/cohorts.json', notes: '/cohorts/insights.json', label: 'Optel (TSC content pages)', pages: { '/tsc/cms/credit': 'Credit center', '/tsc/services/petvet': 'PetVet clinics' },
  },

  // loyalty (some evidence the visitor knows TSC) or new / unknown. Evidence measured on TSC's
  // content pages (stardust/.work/known-customers.js): 18% of views show a known customer, and
  // where the cookie banner applies 45% of visits arrive with it already answered.
  relationship: {
    groups: {
      loyalty: { label: 'Loyalty', sub: 'Members, cardmembers, email readers and visitors who came back', goalLabel: 'sign in, manage the card or pick up where they left' },
      new: { label: 'New or unknown', sub: 'Nothing says they know TSC: the request is all we have', goalLabel: 'take the first step: shop or find a store' },
    },
    signals: [
      { id: 'signed-in', label: 'Signed in on this device before', strength: 'strong', when: { signedIn: true } },
      { id: 'email', label: 'Clicked a TSC email', strength: 'strong', when: { utm: { medium: '^e-?mail$' } } },
      { id: 'credit-center', label: 'Came back to the credit center (cardmember)', strength: 'medium', when: { interest: ['credit'] } },
      { id: 'consent-before', label: 'Answered the cookie banner on an earlier visit', strength: 'medium', when: { consentBefore: true } },
      { id: 'repeat-visit', label: 'Visited before (on-device)', strength: 'weak', when: { visits: { min: 2 } } },
    ],
  },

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
    homesteader: { label: 'Backyard Homesteader: persona', sub: 'Feed, bedding and homestead picks, their Black Friday page' },
    ranch: { label: 'Small Ranch Operator: persona', sub: 'Forage, fencing and shop gear, their Black Friday page' },
    'pet-family': { label: 'Pet-Centered Family: persona', sub: 'Pets, kids and the house in one trip, their Black Friday page' },
    property: { label: 'Property Maintainer: persona', sub: 'Tools, power and storage, their Black Friday page' },
  },

  sources: [
    { id: 'weather', label: 'From a weather site', referrer: ['weather.com', 'wunderground.com', 'accuweather.com'] },
    { id: 'email', label: 'From an email client', referrer: ['mail.google.com', 'outlook.live.com', 'mail.yahoo.com'] },
  ],

  rules: [
    {
      id: 'agent', label: 'A personal AI agent', experience: 'agent', group: 'new', intent: 'utm',
      when: { agent: true }, goal: { click: 'store|hours|service|add to cart' },
    },
    {
      id: 'paid-search', label: 'Paid search click', experience: 'paid-search', group: 'new', intent: 'utm',
      when: { paid: ['google', 'microsoft'] }, goal: { click: 'add to cart|choose options|shop' },
    },
    {
      id: 'email', label: 'From an email', experience: 'email', group: 'loyalty', intent: 'utm',
      when: { any: [{ utm: { medium: '^e-?mail$' } }, { referrer: ['mail.google.com', 'outlook.live.com', 'mail.yahoo.com'] }] },
      goal: { click: 'shop|offer|deal|add to cart' },
    },
    {
      id: 'paid-social', label: 'Social, paid or organic', experience: 'social', group: 'new',
      when: { any: [{ paid: ['facebook', 'tiktok', 'pinterest'] }, { source: 'social' }] }, goal: { click: 'shop|read|add to cart' },
    },
    {
      id: 'weather', label: 'From a weather site', experience: 'weather', group: 'new',
      when: { referrer: ['weather.com', 'wunderground.com', 'accuweather.com'] }, goal: { click: 'generator|heater|propane|add to cart' },
    },
    {
      id: 'member', label: 'Signed-in Neighbor\'s Club member', experience: 'member', group: 'loyalty',
      when: { signedIn: true },
      // not in Optel: views that click sign-in or rewards today are recognised on their next visit
      // (TSC's own controls: /tsc/auth, the header profile button, account, orders, reward points)
      model: { click: 'logon|sign in|rewards|neighbors-club|/tsc/auth|AccountDashboardView|/tsc/orders|profile-(mobile-)?(primary|secondary)-text|rewardPointText' },
      goal: { click: 'reorder|buy it again|rewards|add to cart' },
    },
    {
      id: 'cardholder', label: 'TSC credit cardmember', experience: 'cardholder', group: 'loyalty', intent: 'memory',
      // on this site: the credit center is the visitor's main interest (pages visited)
      when: { interest: ['credit'] },
      // not in Optel: views that open the card account today (Citi servicing) are recognised next visit
      model: { click: 'citiretailservices\\.citibankonline' },
      goal: { click: 'manage account|make payment|citibankonline|offer' },
      goalLabel: 'manage the card or open a cardmember offer',
    },
    // Personas: a returning visitor whose main interest (pages browsed before, on-device) matches
    // one of the brand's personas. DEMO: not sized on Optel; the hero is the persona's variation
    // of /content/dam/tsc/homepage-hero and links to the persona's Black Friday page.
    {
      id: 'homesteader', label: 'Backyard Homesteader (browsed poultry)', experience: 'homesteader', group: 'loyalty', intent: 'memory',
      when: { visits: { min: 2 }, interest: ['poultry'] }, goal: { click: 'black friday|shop|add to cart' },
    },
    {
      id: 'ranch', label: 'Working Small Ranch Operator (browsed livestock)', experience: 'ranch', group: 'loyalty', intent: 'memory',
      when: { visits: { min: 2 }, interest: ['livestock'] }, goal: { click: 'black friday|shop|add to cart' },
    },
    {
      id: 'pet-family', label: 'Rural Pet-Centered Family (browsed pet)', experience: 'pet-family', group: 'loyalty', intent: 'memory',
      when: { visits: { min: 2 }, interest: ['pet'] }, goal: { click: 'black friday|shop|add to cart' },
    },
    {
      id: 'property', label: 'Self-Reliant Property Maintainer (browsed tools or storm prep)', experience: 'property', group: 'loyalty', intent: 'memory',
      when: { visits: { min: 2 }, interest: ['tools', 'prepare'] }, goal: { click: 'black friday|shop|add to cart' },
    },
    {
      id: 'returning', label: 'Back with an interest', experience: 'returning', group: 'loyalty', intent: 'memory',
      when: { visits: { min: 2 }, interest: true, source: ['direct', 'search', 'other'] },
      model: { clickIntent: true },
      goal: { click: 'shop|store|add to cart' },
    },
    {
      id: 'mobile', label: 'First visit on a phone', experience: 'mobile', group: 'new',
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
    ['Came back, rejected cookies', { consent: 'rejected' }],
    ['Persona: Backyard Homesteader', {}, { visits: 2, interests: { poultry: 3 } }],
    ['Persona: Small Ranch Operator', {}, { visits: 2, interests: { livestock: 3 } }],
    ['Persona: Pet-Centered Family', {}, { visits: 2, interests: { pet: 3 } }],
    ['Persona: Property Maintainer', {}, { visits: 2, interests: { tools: 3 } }],
    ['Back, browsed holiday gifts', {}, { visits: 2, interests: { gifts: 3 } }],
    ['First visit on a phone', { cohort: 'mobile' }],
  ],
};
