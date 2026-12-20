import { describe, it, expect } from 'vitest'
import { PLANS, applyPricing, priceFor } from '../src/data/plans.jsx'

const byId = (list, id) => list.find((p) => p.id === id)

// Shape of GET /billing/plans (only the fields the UI reads).
const entry = (id, price_inr, offer_price_inr = price_inr, extra = {}) => ({
  id, price_inr, offer_price_inr, offer_pct: 0, offer_label: null, offer_ends_at: null, ...extra,
})
const CHRISTMAS = {
  offer_pct: 10, offer_label: 'Christmas Offer', offer_ends_at: '2026-12-27T00:00:00+00:00',
}

describe('shipped catalogue (fallback)', () => {
  it('has list prices and no offer fields', () => {
    expect(byId(PLANS, 'label').price).toBe('6,999')
    expect(byId(PLANS, 'double-artist').price).toBe('2,999')
    for (const p of PLANS) {
      expect(p.priceStrike).toBeUndefined()
      expect(p.offerBadge).toBeUndefined()
    }
  })
})

describe('applyPricing', () => {
  it('returns the shipped plans when the server has not answered', () => {
    expect(applyPricing(PLANS, null)).toBe(PLANS)
    expect(applyPricing(PLANS, undefined)).toBe(PLANS)
  })

  it('shows the offer price with the main price struck through', () => {
    const cat = [entry('label', 6999, 6299, CHRISTMAS), entry('double-artist', 2999, 2699, { ...CHRISTMAS })]
    const out = applyPricing(PLANS, cat)
    const label = byId(out, 'label')
    expect(label.price).toBe('6,299')
    expect(label.priceStrike).toBe('₹6,999')
    expect(label.offerPct).toBe(10)
    expect(label.offerLabel).toBe('Christmas Offer')
    expect(label.offerBadge).toBeDefined()
    expect(byId(out, 'double-artist').price).toBe('2,699')
  })

  it('shows a plain main price when no offer applies to that plan', () => {
    const out = applyPricing(PLANS, [entry('starter', 999)])
    const starter = byId(out, 'starter')
    expect(starter.price).toBe('999')
    expect(starter.priceStrike).toBeUndefined()
    expect(starter.offerBadge).toBeUndefined()
  })

  it('uses an admin-edited main price', () => {
    const out = applyPricing(PLANS, [entry('label', 7499)])
    expect(byId(out, 'label').price).toBe('7,499')
  })

  it('ignores an offer that is not below the main price', () => {
    const out = applyPricing(PLANS, [entry('label', 6999, 6999, CHRISTMAS)])
    expect(byId(out, 'label').priceStrike).toBeUndefined()
    expect(byId(out, 'label').price).toBe('6,999')
  })

  it('leaves plans missing from the response, and Free, untouched', () => {
    const out = applyPricing(PLANS, [entry('label', 6999, 6299, CHRISTMAS)])
    expect(byId(out, 'starter').price).toBe('999')
    expect(byId(out, 'free').price).toBe('0')
    expect(byId(out, 'free').offerBadge).toBeUndefined()
  })

  it('does not mutate the shipped catalogue', () => {
    applyPricing(PLANS, [entry('label', 6999, 6299, CHRISTMAS)])
    expect(byId(PLANS, 'label').price).toBe('6,999')
  })
})

describe('priceFor', () => {
  it('falls back to the given list price when unknown', () => {
    expect(priceFor(null, 'single-artist', 1599)).toMatchObject({ list: 1599, price: 1599, pct: 0, known: false })
  })

  it('reports offer details when discounted', () => {
    const q = priceFor([entry('single-artist', 1599, 1439, { ...CHRISTMAS, offer_pct: 10 })], 'single-artist', 1599)
    expect(q).toMatchObject({ list: 1599, price: 1439, pct: 10, label: 'Christmas Offer', known: true })
  })

  it('treats a zero or inverted offer as no offer', () => {
    expect(priceFor([entry('label', 6999, 0)], 'label').pct).toBe(0)
    expect(priceFor([entry('label', 6999, 7500)], 'label').price).toBe(6999)
  })
})
