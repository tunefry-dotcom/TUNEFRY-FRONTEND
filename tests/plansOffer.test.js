import { describe, it, expect } from 'vitest'
import { PLANS, offerAmount } from '../src/data/plans.jsx'

const byId = (id) => PLANS.find((p) => p.id === id)

describe('Plan catalogue with the Diwali offer switched off', () => {
  it('shows list prices with no strike-through or badge', () => {
    const expected = {
      'single-song': '299',
      starter: '999',
      'single-artist': '1,599',
      'double-artist': '2,999',
      label: '6,999',
    }
    for (const [id, price] of Object.entries(expected)) {
      expect(byId(id).price).toBe(price)
      expect(byId(id).priceStrike).toBeUndefined()
      expect(byId(id).offerBadge).toBeUndefined()
      expect(byId(id).offerPct).toBeUndefined()
    }
  })

  it('leaves the Free plan untouched', () => {
    const free = byId('free')
    expect(free.price).toBe('0')
    expect(free.priceStrike).toBeUndefined()
    expect(free.offerBadge).toBeUndefined()
  })

  it('offerAmount returns the list price', () => {
    expect(offerAmount(299)).toBe(299)
    expect(offerAmount(1260)).toBe(1260)
    expect(offerAmount(0)).toBe(0)
  })
})
