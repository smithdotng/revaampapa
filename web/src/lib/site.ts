/**
 * Site-wide content and contact details. Edit here, not in components.
 */
export const SITE = {
  name: 'RevaampAPA',
  legalName: 'Revacom Nigeria Limited',
  tagline: 'Aggregation, Promotions & Agency Platform',
  description:
    'Real estate development across Africa: verified listings, a promoter network that earns on every deal, hotel room off-takes through the Premium Discount Scheme, and project management for your build.',
  url: process.env.BASE_URL || 'https://revaampapa.com',
  email: 'info@revaampapa.com',
  supportEmail: 'support@revaampapa.com',
  // Revaamp lines (from the Partner Vendor flyer)
  phones: ['0703 210 4576', '0915 867 1211'],
  phone: '0703 210 4576',
  address: ['2 Ahmadu Ali Crescent', 'Utako, Abuja FCT', 'Nigeria'],
  // Account for fees, deposits and off-take payments
  bank: { bank: 'Fidelity Bank', name: 'Revacom Ltd', number: '5601419395' },
  // Premium Discount Scheme applications go to Revacom's COO (per the hotel proposal)
  schemeEmail: process.env.SCHEME_EMAIL || 'info@revacomnigeria.com',
  hours: [
    ['Monday – Friday', '9:00 – 18:00'],
    ['Saturday', '10:00 – 14:00'],
    ['Sunday', 'Closed'],
  ] as const,
  social: [
    { label: 'Facebook', href: 'https://www.facebook.com/revaampap' },
    { label: 'Instagram', href: 'https://www.instagram.com/revaampap' },
    { label: 'X (Twitter)', href: 'https://www.twitter.com/revaampap' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/revaampap' },
  ],
}

/** tel: link for a Nigerian number written as 0703 210 4576 */
export const telHref = (p: string) => `tel:+234${p.replace(/\D/g, '').replace(/^0/, '')}`

export type Role = {
  slug: string
  name: string
  short: string
  summary: string
  /** The single number that matters most for this role */
  figure: string
  figureLabel: string
  benefits: string[]
  cta: { label: string; href: string }
  group: 'property' | 'earn' | 'hotels' | 'vendors' | 'professional'
}

export const ROLES: Role[] = [
  {
    slug: 'promoter',
    name: 'Property Promoter',
    short: 'Promoter',
    summary: 'Share listings with your network and earn on every introduction. Free to join.',
    figure: '90%',
    figureLabel: 'of the buyer’s agency fee',
    benefits: [
      'List a property for sale under Option A (estates and projects only): 40% of the agency fee payable by the property owner',
      'Introduce a buyer for a property listed under Option A: 90% of the agency fee from the buyer, plus 50% of the agency fee from the seller',
      'List a property for sale or lease under Option B: earn the agency fee payable by the property owner, as agreed between you and the owner',
      'Introduce a promoter: residual income of 70% of the administrative fee they pay on every agency fee they earn, and 10% of the administrative fee on every income they make from Revaamp Premium Discount forward and supply contracts',
      'Introduce a Partner Hotel: 30% of the aggregation fee on every Premium Discount off-take contract from the hotel',
      'Introduce a Partner Vendor: 30% of the aggregation fee on every Premium Discount off-take contract from the vendor',
      'Introduce a Revaamp Business Partner: 50% of their registration fee and 50% of their yearly renewal fee',
      'Introduce a Revaamp Sub-aggregator: 50% of their registration fee and 50% of their yearly renewal fee',
    ],
    cta: { label: 'Become a promoter — free', href: '/promoter/register' },
    group: 'earn',
  },
  {
    slug: 'property-owner',
    name: 'Property Owner',
    short: 'Property owner',
    summary: 'List unlimited properties in front of a promoter network across Africa.',
    figure: '₦20,000',
    figureLabel: 'verification fee per listing',
    benefits: [
      'List unlimited properties — pay only when you list',
      'Connect with verified developers and off-takers',
      'Access to cheap development funds',
      'Unlock capital from your property before it sells',
      'Sell or lease for a Revacom Food Court and earn daily income',
    ],
    cta: { label: 'List your property', href: '/register' },
    group: 'property',
  },
  {
    slug: 'project-subscriber',
    name: 'Project Management Subscriber',
    short: 'Build my home',
    summary: 'Build your home or project with no upfront payment for construction milestones.',
    figure: '₦0',
    figureLabel: 'upfront for each milestone',
    benefits: [
      'Pay only after each milestone is delivered to your satisfaction',
      'Construction finance credit and instalment design fees',
      'Discounts and quality assurance on building materials',
      'Pre-qualified contractors, design professionals and artisans',
      'Monitoring and evaluation at no extra cost',
    ],
    cta: { label: 'Subscribe', href: '/project-subscriber/register' },
    group: 'property',
  },
  {
    slug: 'business-partner',
    name: 'Business Partner',
    short: 'Business partner',
    summary: 'Everything a promoter earns, plus partner referrals, supply contracts and white-label tools.',
    figure: '₦20,000',
    figureLabel: 'one-off partnership fee',
    benefits: [
      'All promoter income streams',
      '20% of the administrative fee from partners you introduce',
      'Premium Discount Forward & Supply Contracts, created weekly',
      'White-label solutions under your own brand',
      'Dedicated account manager and priority support',
    ],
    cta: { label: 'Apply as a partner', href: '/business-partner/register' },
    group: 'earn',
  },
  {
    slug: 'partner-hotel',
    name: 'Partner Hotel',
    short: 'Partner hotel',
    summary: 'Join the Premium Discount Scheme: rooms taken up in advance, working capital upfront, marketing across Africa.',
    figure: '40%',
    figureLabel: 'of your room rate paid upfront',
    benefits: [
      'Revaamp partners off-take an agreed number of rooms for an agreed number of days, paying 40% of your daily rate in advance',
      'You rent the rooms to your guests and guests from our marketing; gross profit is shared 80% to you, 20% to partners',
      'Your advert shared by Business Partners and Promoters through referral links, WhatsApp, Facebook, Instagram, X and QR codes',
      'Listed on the Revaamp hotel directory',
      '₦250,000 refundable caution deposit, or a bank guarantee for off-takes above ₦1,000,000',
    ],
    cta: { label: 'Join the scheme', href: '/partner-hotel/register' },
    group: 'hotels',
  },
  {
    slug: 'partner-vendor',
    name: 'Building Materials Partner Vendor',
    short: 'Partner vendor',
    summary: 'For producers and major distributors of building materials across Africa. Turn future sales into working capital today.',
    figure: 'Free',
    figureLabel: 'marketing and advertisement',
    benefits: [
      'Leverage the future sales of some of your products to create immediate working capital',
      'Free marketing and advertisement by Revaamp Business Partners and Promoters',
      'Huge sales and patronage from developers, contractors and project subscribers',
      'Cement, blocks, steel, roofing, timber, pipes and other building materials',
    ],
    cta: { label: 'Apply as a Partner Vendor', href: '/contact?subject=vendor' },
    group: 'vendors',
  },
  {
    slug: 'partner-solicitor',
    name: 'Partner Solicitor',
    short: 'Solicitor',
    summary: 'Provide legal services across Africa’s real estate ecosystem. 10+ years’ practice required.',
    figure: '70%',
    figureLabel: 'of legal fees on transactions you initiate',
    benefits: [
      'Free training on Revaamp solutions and schemes',
      'Access to a pan-African legal ecosystem',
      '60% of monthly legal fees from aggregation',
      'Participate in the Revaamp HbH programme',
    ],
    cta: { label: 'Apply as Partner Solicitor', href: '/solicitor/register' },
    group: 'professional',
  },
  {
    slug: 'hbh-solicitor',
    name: 'HbH Solicitor',
    short: 'HbH solicitor',
    summary: 'Support cooperative societies in agriculture and real estate, Hectare by Hectare.',
    figure: 'Project fees',
    figureLabel: 'from assigned cooperatives',
    benefits: [
      'Provide legal services to assigned cooperative societies',
      'Learn agricultural financing mechanisms',
      'End-to-end support for agribusiness transactions',
      'No minimum experience; documents optional',
    ],
    cta: { label: 'Join as HbH Solicitor', href: '/solicitor/hectare/register' },
    group: 'professional',
  },
  {
    slug: 'partner-architect',
    name: 'Partner Architect',
    short: 'Architect',
    summary: 'Put your practice to work across Africa’s project pipeline.',
    figure: '54',
    figureLabel: 'African countries open to you',
    benefits: [
      'Conduct structural assessments of proposed projects',
      'A steady pipeline of design and project briefs',
      'Project-based and recurring design fees',
      'Collaborate with vetted contractors and developers',
    ],
    cta: { label: 'Register as Partner Architect', href: '/architect/register' },
    group: 'professional',
  },
]

/** Revaamp Agency Scheme: the two ways a property is listed through a promoter (from the Agency Scheme form) */
export type AgencyOption = {
  key: 'A' | 'B'
  name: string
  forWhom: string
  summary: string
  terms: { text: string; strong?: string; after?: string }[]
}
export const AGENCY_OPTIONS: AgencyOption[] = [
  {
    key: 'A',
    name: 'Option A',
    forWhom: 'For sale only: estates and special projects',
    summary: 'For estates and special projects for sale. Revaamp handles every enquiry.',
    terms: [
      { text: 'Only for properties ', strong: 'for sale' },
      { text: 'Verification and listing fee from ', strong: '₦20,000' },
      { text: 'Agency fee set by Revaamp: at least ', strong: '5%', after: ' of the price, paid by the seller' },
      { text: 'Shared by Promoters and Business Partners ', strong: '5 times a month' },
      { text: 'Revaamp administrators handle every enquiry' },
    ],
  },
  {
    key: 'B',
    name: 'Option B',
    forWhom: 'Properties for sale or lease',
    summary: 'For properties for sale or lease, up to 5 per listing. You handle every enquiry.',
    terms: [
      { text: 'Listing fee from ', strong: '₦10,000', after: ' for up to 5 properties' },
      { text: 'Promotion and marketing fee of ', strong: '₦10,000 a month' },
      { text: 'Shared by Promoters and Business Partners ', strong: 'once a week' },
      { text: 'Twice a week for an extra ₦10,000 weekly' },
      { text: 'You set the agency fee, as a percentage or a fixed amount' },
      { text: 'Every enquiry is handled by ', strong: 'you', after: ', the promoter who listed it' },
    ],
  },
]
/** WhatsApp help lines for promoters (messages only) */
export const PROMOTER_WHATSAPP = ['0802 268 0636', '0915 867 1211']
export const waHref = (p: string) => `https://wa.me/234${p.replace(/\D/g, '').replace(/^0/, '')}`

export const AGENCY_NOTE = 'Fees are in naira or the equivalent in any local currency. Every listing goes through a Revaamp Promoter.'

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
/** "nine", kept in step with ROLES so headings never go stale */
export const ROLE_COUNT = WORDS[ROLES.length] || String(ROLES.length)

export const FAQ: { q: string; a: string }[] = [
  {
    q: 'What is RevaampAPA?',
    a: 'RevaampAPA (Revaamps — Aggregation, Promotions and Agency Platform) is one programme for real estate development across Africa, bringing together aggregation, promotion and project management. Owners list verified property, promoters market it and earn, and subscribers build with milestone-based payments.',
  },
  {
    q: 'How much does it cost to become a promoter?',
    a: 'Nothing. There is no registration fee. You earn when a property, buyer or promoter you introduce leads to a transaction.',
  },
  {
    q: 'What is the difference between a promoter and a Business Partner?',
    a: 'Business Partners earn everything a promoter does, plus 20% from partner referrals, access to Premium Discount Forward & Supply Contracts, white-label solutions and a dedicated account manager. The partnership fee is ₦20,000.',
  },
  {
    q: 'What does a property owner pay?',
    a: 'Registration is free. You pay a ₦20,000 verification fee when you list a property; our team then verifies it before it goes live.',
  },
  {
    q: 'What are the administrative fee deductions?',
    a: 'Income from the Revaamp Agency Scheme carries a 10% administrative fee. All other programme income carries 3.5%.',
  },
  {
    q: 'How does the Premium Discount Scheme work for hotels?',
    a: 'Revacom signs a sales and marketing agreement with the hotel on behalf of Revaamp Business Partners and Promoters. They take up an agreed number of rooms for an agreed number of days, paying the hotel 40% of its daily rate in advance, and market the hotel to their networks. The hotel rents the rooms out and the gross profit is shared, usually 80% to the hotel and 20% to the partners. For example, on a ₦100,000 room the hotel receives ₦40,000 upfront and keeps ₦48,000 of the ₦60,000 profit.',
  },
  {
    q: 'What does a hotel need to join?',
    a: 'A refundable caution deposit of ₦250,000, or an irrevocable payment instruction or bank guarantee for each off-take worth more than ₦1,000,000. Apply with the number of rooms for daily off-take, your daily room rate and the off-take period you want, and Revacom sends a formal Offer Letter.',
  },
]

/** How-to videos shown on /how-to. Add a new entry to add a video to the gallery. */
export type HowToVideo = {
  slug: string
  title: string
  summary: string
  src: string
  poster: string
  duration: string
  audience: string
  /** What the video shows, step by step: also the text version for anyone who can't watch */
  steps: string[]
  cta?: { label: string; href: string }
}
export const HOW_TO_VIDEOS: HowToVideo[] = [
  {
    slug: 'list-a-property',
    title: 'How to list a property on Revaamp',
    summary: 'Seven steps, all from your phone: register as a promoter, choose Option A or Option B, add the property and owner, submit, and pay the listing fee.',
    src: '/videos/how-to-list-a-property.mp4',
    poster: '/videos/how-to-list-a-property.jpg',
    duration: '1:22',
    audience: 'Promoters',
    steps: [
      'Register free as a Revaamp Promoter at revaampapa.com/promoter/register.',
      'Open List & introduce on your dashboard, or tap List under Option A or B on the Agency Scheme panel.',
      'Choose your option. Option A: estates and special projects for sale only; Revaamp sets the agency fee (at least 5%) and handles every enquiry. Option B: any property for sale or lease, up to 5 per listing; you set the agency fee and handle every enquiry.',
      'Add the details. On Option A: the project, location, prices and the inspection agent; there is no fee to set. On Option B: the property, location, price, sale or lease, how often it’s shared, and your agency fee as a percentage or fixed amount.',
      'Add the owner’s name and phone, and photos or documents. On Option A, the owner appoints Revacom Limited as agent.',
      'Submit. Revaamp contacts the owner within 48 hours to confirm the fee.',
      'Pay the listing fee by bank transfer to Revacom Ltd, account 5601419395, Fidelity Bank. Option A: ₦20,000 verification and listing fee, paid once. Option B: ₦10,000 for up to 5 properties, plus ₦10,000 a month for promotion (₦10,000 extra weekly to share twice a week). Keep your receipt; Revaamp verifies the property and lists it.',
    ],
    cta: { label: 'Become a promoter — free', href: '/promoter/register' },
  },
]

export const NAV = [
  { label: 'Properties', href: '/properties' },
  { label: 'Hotels', href: '/hotels' },
  { label: 'Projects', href: '/projects' },
  { label: 'How it works', href: '/how-it-works' },
  { label: 'Blog', href: '/blog' },
]
