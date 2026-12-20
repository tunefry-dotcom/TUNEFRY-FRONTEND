import { describe, it, expect } from 'vitest'
import {
  parseLocal, formatLocal, monthGrid, shiftMonth, to12h, from12h, displayLocal, dateKey,
} from '../src/lib/calendar.js'

describe('parse / format', () => {
  it('round-trips', () => {
    const p = parseLocal('2026-12-24T09:05')
    expect(p).toEqual({ y: 2026, m: 11, d: 24, h: 9, min: 5 })
    expect(formatLocal(p)).toBe('2026-12-24T09:05')
  })
  it('rejects junk', () => {
    expect(parseLocal('')).toBeNull()
    expect(parseLocal('nope')).toBeNull()
  })
})

describe('monthGrid', () => {
  it('is 42 cells, Sunday first', () => {
    const g = monthGrid(2026, 11) // Dec 2026 starts on a Tuesday
    expect(g).toHaveLength(42)
    expect(g[2]).toMatchObject({ y: 2026, m: 11, d: 1, inMonth: true })
    expect(g[0]).toMatchObject({ y: 2026, m: 10, d: 29, inMonth: false })
  })
  it('covers every day of the month once', () => {
    const days = monthGrid(2028, 1).filter((c) => c.inMonth).map((c) => c.d) // Feb 2028 is a leap month
    expect(days).toHaveLength(29)
    expect(new Set(days).size).toBe(29)
  })
})

describe('shiftMonth', () => {
  it('rolls over years both ways', () => {
    expect(shiftMonth(2026, 11, 1)).toEqual({ y: 2027, m: 0 })
    expect(shiftMonth(2026, 0, -1)).toEqual({ y: 2025, m: 11 })
    expect(shiftMonth(2026, 5, 0)).toEqual({ y: 2026, m: 5 })
  })
})

describe('12-hour clock', () => {
  it('maps midnight, noon and evening', () => {
    expect(to12h(0)).toEqual({ hour12: 12, pm: false })
    expect(to12h(12)).toEqual({ hour12: 12, pm: true })
    expect(to12h(23)).toEqual({ hour12: 11, pm: true })
  })
  it('round-trips every hour', () => {
    for (let h = 0; h < 24; h++) {
      const { hour12, pm } = to12h(h)
      expect(from12h(hour12, pm)).toBe(h)
    }
  })
})

describe('displayLocal', () => {
  it('reads like a date', () => {
    expect(displayLocal('2026-12-24T00:00')).toBe('24 Dec 2026, 12:00 AM')
    expect(displayLocal('2026-12-27T23:59')).toBe('27 Dec 2026, 11:59 PM')
    expect(displayLocal('')).toBe('')
  })
  it('dateKey pads', () => expect(dateKey(2026, 0, 5)).toBe('2026-01-05'))
})

import { placePopover } from '../src/components/admin/DateTimePicker.jsx'

describe('placePopover', () => {
  const rect = { top: 500, bottom: 540, left: 700, right: 1000 }
  it('opens below when there is room', () => {
    expect(placePopover({ top: 100, bottom: 140, left: 50, right: 350 }, 296, 430, 1400, 1000)).toEqual({ top: 146, left: 50 })
  })
  it('flips above when below is too tight', () => {
    expect(placePopover(rect, 296, 430, 1400, 700).top).toBe(64)
  })
  it('pins inside the viewport when neither side fits', () => {
    expect(placePopover({ top: 300, bottom: 340, left: 50, right: 350 }, 296, 430, 1400, 600).top).toBe(162)
  })
  it('right-aligns and clamps horizontally', () => {
    expect(placePopover({ top: 0, bottom: 40, left: 900, right: 1000 }, 296, 100, 1400, 900, true).left).toBe(704)
    expect(placePopover({ top: 0, bottom: 40, left: 1300, right: 1390 }, 296, 100, 1400, 900).left).toBe(1096)
  })
})
