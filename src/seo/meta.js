// Per-route titles and descriptions for the public pages (from the SEO audit's
// fix kit: tunefry.com-audit/fixes/04-titles-and-descriptions.csv). Dynamic
// pages (articles, 404) set their own <Seo> instead.
import { SITE_URL } from './head'
import { PLANS } from '../data/plans'

const ORG_ID = `${SITE_URL}/#organization`

export const ORGANIZATION_JSONLD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': ORG_ID,
      name: 'Tunefry',
      legalName: 'Tunefry Artist Services Pvt. Ltd.',
      url: `${SITE_URL}/`,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/tunefry-logo.png` },
      email: 'support@tunefry.com',
      description: 'Music distribution for independent artists in India.',
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: 'Tunefry',
      publisher: { '@id': ORG_ID },
      inLanguage: 'en-IN',
    },
  ],
}

// Offers come straight from the plan catalogue the Pricing page renders, so the
// structured data can never disagree with the visible prices.
const offer = (plan) => ({
  '@type': 'Offer',
  name: plan.name,
  price: String(plan.price).replace(/,/g, ''),
  priceCurrency: 'INR',
  description: plan.per,
  url: `${SITE_URL}/pricing`,
  availability: 'https://schema.org/InStock',
})

const PRICING_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'Service',
  '@id': `${SITE_URL}/pricing#service`,
  name: 'Tunefry Music Distribution',
  serviceType: 'Music distribution',
  provider: { '@id': ORG_ID },
  areaServed: 'Worldwide',
  url: `${SITE_URL}/pricing`,
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Tunefry plans',
    itemListElement: PLANS.map(offer),
  },
}

// About page: AboutPage plus the org facts the page itself states (Delhi, founded 2020).
const ABOUT_JSONLD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'AboutPage',
      '@id': `${SITE_URL}/about#webpage`,
      url: `${SITE_URL}/about`,
      name: 'About Tunefry',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': ORG_ID },
      inLanguage: 'en-IN',
    },
    {
      '@type': 'Organization',
      '@id': ORG_ID,
      name: 'Tunefry',
      legalName: 'Tunefry Artist Services Pvt. Ltd.',
      url: `${SITE_URL}/`,
      foundingDate: '2020',
      address: { '@type': 'PostalAddress', addressLocality: 'Delhi', addressCountry: 'IN' },
    },
  ],
}

export const STATIC_META = {
  '/': {
    title: 'Tunefry | Music Distribution for Indian Artists',
    description:
      'Distribute your music to 100+ platforms including Spotify, JioSaavn and Apple Music. Start free, or keep 100% of royalties from ₹1,599 a year.',
    jsonLd: ORGANIZATION_JSONLD,
  },
  '/services': {
    title: 'Artist Services: Distribution, CRBT, Content ID | Tunefry',
    description:
      'Distribution, playlist pitching, caller tunes, Content ID, lyrics distribution, catalogue transfer and analytics for independent artists.',
  },
  '/pricing': {
    title: 'Tunefry Pricing: Free to ₹6,999 a Year',
    description:
      'Compare Free, Single Song (₹299), Starter (₹999), Single Artist (₹1,599), Double Artist (₹2,999) and Label (₹6,999) plans.',
    jsonLd: PRICING_JSONLD,
  },
  '/daily-public': {
    title: 'Tunefry Daily: Music Distribution Tips for Artists',
    description:
      'Guides on royalties, Spotify, playlist pitching, Content ID and CRBT for independent artists in India, from the Tunefry team.',
  },
  '/artists': {
    title: 'Tunefry Artists: Independent Musicians Across India',
    description:
      'Meet independent artists distributing with Tunefry across pop, hip-hop, folk, Punjabi and more. Join and release to 100+ platforms.',
  },
  '/trending': {
    title: 'Trending on Tunefry: Hot Tracks and Rising Artists',
    description:
      'Hot and rising tracks from Tunefry artists across pop, hip-hop, folk, electronic, R&B, indie and Punjabi.',
    // The page still shows placeholder tracks; keep it out of search until it lists real ones.
    robots: 'noindex, follow',
  },
  '/distribution': {
    title: 'Digital Music Distribution in India | Tunefry',
    description:
      'Release songs on Spotify, Apple Music, YouTube Music, JioSaavn, Gaana, Deezer and Amazon Music while keeping control of your catalogue.',
  },
  '/playlist-pitching': {
    title: 'Music Marketing and Playlist Pitching | Tunefry',
    description:
      'Promote releases with YouTube, Instagram, Facebook and Spotify campaigns plus playlist pitching for independent artists.',
  },
  '/callertune': {
    title: 'Caller Tune (CRBT) Service in India | Tunefry',
    description:
      'Turn your songs into caller tunes on JioTunes, Airtel Hello Tunes and Vi caller tunes through Tunefry.',
  },
  '/song-transfer': {
    title: 'Switch Distributor: Song Transfer to Tunefry',
    description:
      'Move your catalogue from another distributor to Tunefry and keep your tracks live on Spotify, Apple Music, YouTube Music and JioSaavn.',
  },
  '/content-id': {
    title: 'YouTube Content ID and Copyright Protection | Tunefry',
    description:
      'Protect your music on YouTube with Content ID: track usage and detect unauthorised use of your songs. Eligibility rules apply.',
  },
  '/about': {
    title: 'About Tunefry | Music Distribution from Delhi',
    description:
      'Tunefry Artist Services Pvt. Ltd. is a Delhi-based music distributor founded in 2020. Learn what we offer independent artists and labels in India.',
    jsonLd: ABOUT_JSONLD,
  },
  '/contact': {
    title: 'Contact Tunefry Support | Delhi, India',
    description:
      'Email support@tunefry.com or use the contact form for help with distribution, royalties, Content ID and billing.',
  },
  '/terms': {
    title: 'Terms of Service | Tunefry',
    description:
      'Tunefry terms: release timelines, playlist pitching, catalogue transfer, Content ID eligibility, royalties, takedown fees and policies.',
  },
  '/privacy': {
    title: 'Privacy Policy | Tunefry',
    description:
      'How Tunefry Artist Services Pvt. Ltd. collects, uses and protects the personal data of artists using the platform.',
  },
  '/refund': {
    title: 'Refund Policy | Tunefry',
    description:
      'Tunefry operates a no-refund policy on subscriptions and payments. Read why, and contact support@tunefry.com with questions.',
  },
  '/login': {
    title: 'Log in | Tunefry',
    description: 'Log in to your Tunefry account to manage releases, royalties and withdrawals.',
  },
  '/signup': {
    title: 'Sign up free | Tunefry',
    description:
      'Create a free Tunefry account and start distributing your music to Spotify, JioSaavn, Apple Music and 100+ platforms.',
  },
  '/forgot-password': {
    title: 'Reset your password | Tunefry',
    description: 'Reset the password for your Tunefry account.',
    robots: 'noindex, follow',
  },
}

// /reviews renders its own <Seo> (it adds ItemList JSON-LD), so it is kept out
// of STATIC_META: PublicLayout's route-level <Seo> would otherwise overwrite it
// on the client (parent effects run after child effects).
export const REVIEWS_META = {
  title: 'Tunefry Reviews: What Independent Artists Say',
  description:
    'Video and written Tunefry reviews from independent artists across India, each linked to the artist’s Spotify profile. See why artists release with Tunefry.',
  path: '/reviews',
}

// /refer-earn-public renders its own <Seo> from this (the % is admin-editable), so it is
// kept out of STATIC_META for the same reason as REVIEWS_META.
export function referEarnMeta(pct) {
  return {
    title: `Tunefry Refer and Earn: ${pct}% Commission Per Referral`,
    description: `Earn ${pct}% of the plan value when a friend joins Tunefry and buys a paid plan. Payouts go to your wallet.`,
    path: '/refer-earn-public',
  }
}

export function metaFor(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  const meta = STATIC_META[path]
  return meta ? { ...meta, path } : null
}
