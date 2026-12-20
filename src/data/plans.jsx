// Shared marketing plan catalogue — used by the public Pricing page and the
// dashboard "Your Plan" page so the cards/perks stay in sync (single source).
// Array order is ascending rank: free → single-song → starter → single-artist →
// double-artist → label (index doubles as the tier rank for upgrade comparisons).

// ── Live pricing ───────────────────────────────────────────
// The prices below are only the SHIPPED FALLBACK (used until / unless the server
// answers). What a plan costs right now, including any admin-scheduled offer, is
// decided by the backend (GET /billing/plans -> admin "Plans & Offers") and merged
// in by applyPricing(). The server is also what actually charges, so the page and
// the charge cannot disagree.

const fmtINR = (n) => Number(n).toLocaleString('en-IN')

// Offer fields from one /billing/plans entry -> { list, price, pct, label, endsAt }.
// `price` equals `list` (pct 0) when the plan is not discounted.
export function priceFor(catalogue, id, fallbackList = 0) {
  const c = Array.isArray(catalogue) ? catalogue.find((x) => x.id === id) : null
  if (!c) return { list: fallbackList, price: fallbackList, pct: 0, label: null, endsAt: null, known: false }
  const list = Number(c.price_inr)
  const price = Number(c.offer_price_inr)
  const discounted = list > 0 && price > 0 && price < list
  return {
    list,
    price: discounted ? price : list,
    pct: discounted ? Number(c.offer_pct) || Math.round(((list - price) * 100) / list) : 0,
    label: discounted ? c.offer_label || 'Special offer' : null,
    endsAt: discounted ? c.offer_ends_at || null : null,
    known: true,
  }
}

function offerBadgeFor(label, pct) {
  return (
    <div style={{ display:'inline-flex',alignItems:'center',gap:6,background:'rgba(249,115,22,0.12)',border:'0.5px solid rgba(249,115,22,0.35)',borderRadius:100,padding:'4px 12px',fontSize:10.5,fontWeight:600,color:'#F97316',marginBottom:8,width:'fit-content' }}>
      🪔 {label}{pct ? ` · ${pct}% off` : ''}
    </div>
  )
}

// Merge a /billing/plans response into the display catalogue: price → what is
// charged, priceStrike → main price (only while an offer is live). With no
// catalogue the shipped plans come back unchanged.
export function applyPricing(plans, catalogue) {
  if (!Array.isArray(catalogue)) return plans
  return plans.map((shippedPlan) => {
    // Admin-edited feature points (Plans & Offers) replace the shipped list; null/empty
    // keeps it. Marks are validated server-side, but guard anyway so a bad row can't
    // blank out a pricing card.
    const entry = catalogue.find((x) => x.id === shippedPlan.id)
    const edited = Array.isArray(entry?.feats)
      ? entry.feats.filter((f) => f && typeof f.text === 'string' && f.text.trim())
      : []
    const plan = edited.length ? { ...shippedPlan, feats: edited } : shippedPlan
    const shipped = Number(String(plan.price).replace(/,/g, ''))
    const q = priceFor(catalogue, plan.id, shipped)
    if (!q.known) return plan
    if (!(q.pct > 0)) return { ...plan, price: fmtINR(q.list) }
    return {
      ...plan,
      price: fmtINR(q.price),
      priceStrike: '₹' + fmtINR(q.list),
      listPrice: q.list,
      offerPct: q.pct,
      offerLabel: q.label,
      offerEndsAt: q.endsAt,
      offerBadge: offerBadgeFor(q.label, q.pct),
    }
  })
}

const LIST_PLANS = [
  {
    id: 'free', name: 'Free', tag: 'Get started at zero cost',
    price: '0', per: 'forever free',
    royalty: { cls: 'or', text: '★ 75% royalties' },
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>,
    feats: [
      { ck: 'faded', text: 'Up to 10 song releases' },
      { ck: 'faded', text: '100+ DSPs' },
      { ck: 'faded', text: '75% performing royalties' },
      { ck: 'faded', text: 'Lifetime legacy' },
      { ck: 'faded', text: 'Customised caller tune' },
      { ck: 'faded', text: 'Customised release date' },
      { ck: 'faded', text: 'Spotify verification' },
      { ck: 'faded', text: '7-day mail support only' },
      { ck: 'cross', text: 'Instagram account linking' },
      { ck: 'cross', text: 'Content ID' },
      { ck: 'cross', text: 'Catalogue transfer & migration' },
      { ck: 'cross', text: 'Album releases' },
      { ck: 'cross', text: 'Playlist & radio pitching' },
      { ck: 'cross', text: 'Custom label name' },
      { ck: 'cross', text: 'No collaboration' },
      { ck: 'cross', text: 'Official Artist Channel' },
      { ck: 'cross', text: 'Second primary artist' },
    ],
    cta: 'Get Started Free', ctaCls: 'out', link: '/',
    info: '4 working days approval · Live within 10 working days*',
  },
  {
    id: 'single-song', name: 'Single Song', tag: 'Perfect for one release',
    price: '299', per: 'per song',
    royalty: { cls: 'or', text: '★ 85% royalties' },
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 18v-6a9 9 0 0118 0v6"/><path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3z"/><path d="M3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3z"/></svg>,
    feats: [
      { ck: 'orange', text: '1 song release' },
      { ck: 'orange', text: '100+ DSPs' },
      { ck: 'orange', text: '85% performing royalties' },
      { ck: 'orange', text: 'Lifetime legacy' },
      { ck: 'orange', text: 'Customised caller tune' },
      { ck: 'orange', text: 'Customised release date' },
      { ck: 'orange', text: 'Spotify verification' },
      { ck: 'orange', text: '7-day mail support only' },
      { ck: 'cross', text: 'Instagram account linking' },
      { ck: 'cross', text: 'Content ID' },
      { ck: 'cross', text: 'Catalogue transfer & migration' },
      { ck: 'cross', text: 'Album releases' },
      { ck: 'cross', text: 'Playlist & radio pitching' },
      { ck: 'cross', text: 'Custom label name' },
      { ck: 'cross', text: 'No collaboration' },
      { ck: 'cross', text: 'Official Artist Channel' },
      { ck: 'cross', text: 'Second primary artist' },
    ],
    cta: 'Choose Plan', ctaCls: 'out', link: '/checkout?plan=single-song',
    info: '48 working hrs approval · Live within 4 working days*',
  },
  {
    id: 'starter', name: 'Starter', tag: 'More releases, growing control',
    price: '999', per: 'per year · unlimited releases',
    royalty: { cls: 'or', text: '★ 90% royalties' },
    badge: <div style={{ display:'inline-flex',alignItems:'center',gap:6,background:'rgba(45,202,114,0.12)',border:'0.5px solid rgba(45,202,114,0.3)',borderRadius:100,padding:'4px 12px',fontSize:10.5,fontWeight:600,color:'#2DCA72',marginBottom:8,width:'fit-content' }}>✦ Newly Added</div>,
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 00-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 012-3.95A12.88 12.88 0 0122 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 01-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>,
    feats: [
      { ck: 'orange', text: 'Unlimited releases (1 artist)' },
      { ck: 'orange', text: 'Singles only (no albums)' },
      { ck: 'orange', text: '100+ DSPs' },
      { ck: 'orange', text: '90% performing royalties' },
      { ck: 'orange', text: 'Content ID' },
      { ck: 'orange', text: 'Lifetime legacy' },
      { ck: 'orange', text: 'Customised caller tune' },
      { ck: 'orange', text: 'Customised release date' },
      { ck: 'orange', text: 'Spotify verification' },
      { ck: 'orange', text: 'Instagram account linking' },
      { ck: 'green',  text: '3-day support response' },
      { ck: 'cross', text: 'Catalogue transfer & migration' },
      { ck: 'cross', text: 'Album releases' },
      { ck: 'cross', text: 'Playlist & radio pitching' },
      { ck: 'cross', text: 'Custom label name' },
      { ck: 'cross', text: 'No collaboration' },
      { ck: 'cross', text: 'Official Artist Channel' },
      { ck: 'cross', text: 'Second primary artist' },
    ],
    cta: 'Choose Plan', ctaCls: 'out', link: '/checkout?plan=starter',
    info: '48 working hrs approval · Live within 4 working days*',
  },
  {
    id: 'single-artist', name: 'Single Artist', tag: 'For serious independent artists', pop: true,
    price: '1,599', per: 'per year · unlimited releases',
    royalty: { cls: 'gr', text: '✓ 100% royalties' },
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 013 3v7a3 3 0 01-6 0V5a3 3 0 013-3z"/><path d="M19 10v2a7 7 0 01-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>,
    feats: [
      { ck: 'green', text: 'Unlimited releases (1 artist)' },
      { ck: 'green', text: 'Singles & album releases' },
      { ck: 'green', text: 'Catalogue transfer & migration' },
      { ck: 'green', text: '100+ DSPs' },
      { ck: 'green', text: '100% performing royalties' },
      { ck: 'green', text: 'Playlist & radio pitching' },
      { ck: 'green', text: 'Content ID' },
      { ck: 'green', text: 'Lifetime legacy' },
      { ck: 'green', text: 'Customised caller tune' },
      { ck: 'green', text: 'Customised release date' },
      { ck: 'green', text: 'Spotify verification' },
      { ck: 'green', text: 'Instagram account linking' },
      { ck: 'green', text: 'Official Artist Channel (YouTube)' },
      { ck: 'green', text: 'Mail / call / WhatsApp support' },
      { ck: 'cross', text: 'Custom label name' },
      { ck: 'cross', text: 'Second primary artist' },
    ],
    cta: 'Start Distributing', ctaCls: 'solid', link: '/checkout?plan=single-artist',
    info: '24 working hrs approval · Live within 48 working hrs*',
  },
  {
    id: 'double-artist', name: 'Double Artist', tag: 'For duos & collaborators',
    price: '2,999', per: 'per year · unlimited artists',
    royalty: { cls: 'gr', text: '✓ 100% royalties' },
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>,
    feats: [
      { ck: 'green', text: 'Custom label name' },
      { ck: 'green', text: 'Unlimited releases, unlimited artists' },
      { ck: 'green', text: 'Singles & album releases' },
      { ck: 'green', text: 'Catalogue transfer & migration' },
      { ck: 'green', text: 'Collab with multiple artists' },
      { ck: 'green', text: '100+ DSPs' },
      { ck: 'green', text: '100% performing royalties' },
      { ck: 'green', text: 'Playlist & radio pitching' },
      { ck: 'green', text: 'Content ID' },
      { ck: 'green', text: 'Lifetime legacy' },
      { ck: 'green', text: 'Customised caller tune' },
      { ck: 'green', text: 'Customised release date' },
      { ck: 'green', text: 'Spotify verification' },
      { ck: 'green', text: 'Instagram account linking' },
      { ck: 'green', text: 'Official Artist Channel (YouTube)' },
      { ck: 'green', text: 'Mail / call / WhatsApp support' },
    ],
    cta: 'Choose Plan', ctaCls: 'out', link: '/checkout?plan=double-artist',
    info: '24 working hrs approval · Live within 48 working hrs*',
  },
  {
    id: 'label', name: 'Label Plan', tag: 'Scale your roster', hasInfo: true,
    price: '6,999', per: 'per year · up to 5 artists',
    royalty: { cls: 'gr', text: '✓ 100% royalties' },
    royaltyNote: 'Max 5 artists included',
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"/><line x1="12" y1="12" x2="12" y2="17"/><line x1="9.5" y1="14.5" x2="14.5" y2="14.5"/></svg>,
    feats: [
      { ck: 'green', text: 'Custom label name' },
      { ck: 'green', text: 'Unlimited releases (up to 5 artists)' },
      { ck: 'green', text: 'Singles & album releases' },
      { ck: 'green', text: 'Catalogue transfer & migration' },
      { ck: 'green', text: 'Collab with multiple artists' },
      { ck: 'green', text: '100+ DSPs' },
      { ck: 'green', text: '100% performing royalties' },
      { ck: 'green', text: 'Playlist & radio pitching' },
      { ck: 'green', text: 'Content ID' },
      { ck: 'green', text: 'Lifetime legacy' },
      { ck: 'green', text: 'Customised caller tune' },
      { ck: 'green', text: 'Customised release date' },
      { ck: 'green', text: 'Spotify verification' },
      { ck: 'green', text: 'Instagram account linking' },
      { ck: 'green', text: 'Official Artist Channel (YouTube)' },
      { ck: 'green', text: 'Priority mail / call / WhatsApp' },
    ],
    cta: 'Choose Plan', ctaCls: 'out', link: '/checkout?plan=label',
    info: '24 working hrs approval · Live within 48 working hrs*',
    warning: '⚠ Max. 5 artists. Royalties will be reduced if artist count exceeds 5.',
  },
]

// Shipped catalogue (fallback prices, no offer). Pages should use usePricing()
// (src/lib/usePricing.js) to get the live, offer-aware version.
export const PLANS = LIST_PLANS
