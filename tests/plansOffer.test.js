import { describe, it, expect } from 'vitest'
import { PLANS, offerAmount, DIWALI_OFFER_ACTIVE } from '../src/data/plans.jsx'

const byId = (id) => PLANS.find((p) => p.id === id)

// Must match backend billing/plans.py (DIWALI_OFFER_ACTIVE / DIWALI_OFFER_PCT):
// the server charges the offer price, so the UI has to display the same number.
describe('Plan catalogue with the Diwali offer switched on', () => {
  it('mirrors the backend switch', () => {
    expect(DIWALI_OFFER_ACTIVE).toBe(true)
  })

  it('shows the discounted price with the list price struck through', () => {
    const expected = {
      'single-song': ['269', '₹299'],
      starter: ['899', '₹999'],
      'single-artist': ['1,439', '₹1,599'],
      'double-artist': ['2,699', '₹2,999'],
      label: ['6,299', '₹6,999'],
    }
    for (const [id, [price, strike]] of Object.entries(expected)) {
      expect(byId(id).price).toBe(price)
      expect(byId(id).priceStrike).toBe(strike)
      expect(byId(id).offerPct).toBe(10)
      expect(byId(id).offerBadge).toBeDefined()
    }
  })

  it('leaves the Free plan untouched', () => {
    const free = byId('free')
    expect(free.price).toBe('0')
    expect(free.priceStrike).toBeUndefined()
    expect(free.offerBadge).toBeUndefined()
  })

  it('offerAmount floors the 10% discount like the backend', () => {
    expect(offerAmount(299)).toBe(269)
    expect(offerAmount(6999)).toBe(6299)
    expect(offerAmount(1260)).toBe(1134)
    expect(offerAmount(0)).toBe(0)
  })
})
