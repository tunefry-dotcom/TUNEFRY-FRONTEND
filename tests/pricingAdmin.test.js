import { describe, it, expect } from 'vitest'
import {
  istToIso, isoToIstLocal, pctOff, validateOfferForm, offerBody, emptyForm, formFromOffer,
} from '../src/lib/pricingAdmin.js'

const LIST = { 'single-song': 299, starter: 999, 'single-artist': 1599, 'double-artist': 2999, label: 6999 }
const form = (over = {}) => ({
  ...emptyForm(), name: 'Christmas', start: '2026-12-24T00:00', end: '2026-12-27T00:00',
  prices: { label: '6299' }, ...over,
})

describe('IST conversion', () => {
  it('tags a typed time as IST', () => {
    expect(istToIso('2026-12-24T00:00')).toBe('2026-12-24T00:00:00+05:30')
  })
  it('round-trips through UTC', () => {
    const iso = new Date(istToIso('2026-12-24T09:30')).toISOString()
    expect(iso).toBe('2026-12-24T04:00:00.000Z')
    expect(isoToIstLocal(iso)).toBe('2026-12-24T09:30')
  })
  it('handles empty input', () => {
    expect(istToIso('')).toBe('')
    expect(isoToIstLocal('')).toBe('')
  })
})

describe('pctOff', () => {
  it('rounds and clamps', () => {
    expect(pctOff(6999, 6299)).toBe(10)
    expect(pctOff(299, 299)).toBe(0)
    expect(pctOff(0, 5)).toBe(0)
  })
})

describe('validateOfferForm', () => {
  it('accepts a good form', () => expect(validateOfferForm(form(), LIST)).toBe(''))
  it('needs a name, dates and a price', () => {
    expect(validateOfferForm(form({ name: ' ' }), LIST)).toMatch(/name/)
    expect(validateOfferForm(form({ start: '' }), LIST)).toMatch(/start/)
    expect(validateOfferForm(form({ prices: {} }), LIST)).toMatch(/at least one/)
  })
  it('end must follow start', () => {
    expect(validateOfferForm(form({ end: '2026-12-23T00:00' }), LIST)).toMatch(/after start/)
  })
  it('offer must be a whole number below the main price', () => {
    expect(validateOfferForm(form({ prices: { label: '6999' } }), LIST)).toMatch(/below/)
    expect(validateOfferForm(form({ prices: { label: '12.5' } }), LIST)).toMatch(/whole number/)
    expect(validateOfferForm(form({ prices: { label: '0' } }), LIST)).toMatch(/whole number/)
  })
})

describe('offerBody / formFromOffer', () => {
  it('blank plans become null and dates carry IST offsets', () => {
    const b = offerBody(form({ label: ' Christmas Offer ' }))
    expect(b.prices.label).toBe(6299)
    expect(b.prices.starter).toBeNull()
    expect(b.label).toBe('Christmas Offer')
    expect(b.starts_at).toBe('2026-12-24T00:00:00+05:30')
  })
  it('loads an existing event back into the form', () => {
    const f = formFromOffer({ id: 'x', name: 'Diwali', label: null, enabled: false,
      starts_at: '2026-12-23T18:30:00+00:00', ends_at: '2026-12-26T18:30:00+00:00', prices: { label: 6299 } })
    expect(f).toMatchObject({ id: 'x', name: 'Diwali', enabled: false, start: '2026-12-24T00:00', end: '2026-12-27T00:00' })
    expect(f.prices.label).toBe('6299')
  })
})
