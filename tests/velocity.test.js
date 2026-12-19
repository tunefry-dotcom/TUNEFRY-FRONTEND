import { describe, it, expect } from 'vitest'
import { buildVelocityBars, barHeight, compactIN, periodText, MIN_BAR_PX, MAX_BAR_PX, MAX_BARS } from '../src/lib/velocity.js'

const P = (platform_group, streams, revenue = 0) => ({ platform_group, streams, revenue })

describe('compactIN', () => {
  it('uses Indian units', () => {
    expect(compactIN(11872768)).toBe('1.19 Cr')
    expect(compactIN(735781)).toBe('7.36 L')
    expect(compactIN(11013)).toBe('11.01 K')
    expect(compactIN(34)).toBe('34')
    expect(compactIN(undefined)).toBe('0')
  })
})

describe('barHeight', () => {
  it('maps max to the ceiling and zero to the floor', () => {
    expect(barHeight(100, 100)).toBe(MAX_BAR_PX)
    expect(barHeight(0, 100)).toBe(MIN_BAR_PX)
    expect(barHeight(5, 0)).toBe(MIN_BAR_PX)
  })
  it('keeps a tiny platform visible next to a dominant one (sqrt scale)', () => {
    const h = barHeight(11013, 11872768) // Spotify next to Other
    expect(h).toBeGreaterThan(MIN_BAR_PX + 4)
  })
})

describe('buildVelocityBars', () => {
  const data = [P('Spotify', 11013, 346), P('Other', 11872768, 4872), P('Facebook', 735781, 184), P('YouTube', 3179, 36)]

  it('sorts by streams desc and flags only the top as hot', () => {
    const bars = buildVelocityBars(data)
    expect(bars.map((b) => b.label)).toEqual(['Other', 'Facebook', 'Spotify', 'YouTube'])
    expect(bars.filter((b) => b.hot).map((b) => b.label)).toEqual(['Other'])
  })
  it('hides UGC groups when includeUgc is false', () => {
    const bars = buildVelocityBars([...data, P('TikTok', 500)], { includeUgc: false })
    expect(bars.map((b) => b.label)).toEqual(['Other', 'Spotify', 'YouTube'])
  })
  it('drops zero-stream rows, caps at MAX_BARS, and handles empty input', () => {
    const many = Array.from({ length: 12 }, (_, i) => P(`G${i}`, i + 1))
    expect(buildVelocityBars(many)).toHaveLength(MAX_BARS)
    expect(buildVelocityBars([P('Spotify', 0)])).toEqual([])
    expect(buildVelocityBars(null)).toEqual([])
  })
})

describe('periodText', () => {
  it('formats single month, same-year and cross-year ranges', () => {
    expect(periodText({ from: { month: 'July', year: 2026 }, to: { month: 'July', year: 2026 } })).toBe('Jul 2026')
    expect(periodText({ from: { month: 'February', year: 2026 }, to: { month: 'July', year: 2026 } })).toBe('Feb – Jul 2026')
    expect(periodText({ from: { month: 'November', year: 2025 }, to: { month: 'February', year: 2026 } })).toBe('Nov 2025 – Feb 2026')
    expect(periodText(null)).toBe('')
  })
})
