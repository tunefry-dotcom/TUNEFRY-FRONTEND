import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ImportPreview from '../src/pages/admin/ImportPreview'

const base = {
  already_uploaded: false, usd_to_inr: 1, months: ['September 2026'], file: { rows: 86, streams: 1793767, revenue: 1629.9 },
  rows_new: 0, rows_same: 0, rows_changed: 0, changed: [], not_in_file: { rows: 0, revenue: 0, songs: [] },
  balance_before: { total_earned: 10, available_balance: 5 }, balance_after: { total_earned: 10, available_balance: 5 }, warnings: [],
}
const html = (over) => renderToStaticMarkup(createElement(ImportPreview, { data: { ...base, ...over }, fileName: 'r.xlsx' }))

describe('ImportPreview', () => {
  it('offers no save for a repeat upload', () => {
    const out = html({ already_uploaded: true, rows_same: 86 })
    expect(out).toContain('Already uploaded. Nothing to change.')
    expect(out.match(/<button/g)).toHaveLength(1)
  })
  it('shows old and new amounts and asks to replace', () => {
    const out = html({
      rows_changed: 1, balance_after: { total_earned: 30, available_balance: 25 },
      changed: [{ song_title: 'Turn up', platform: 'Spotify', month: 'May', year: 2026, old_streams: 1, streams: 2, old_revenue: 100, revenue: 120 }],
    })
    for (const t of ['₹100.00', '₹120.00', 'Replace and save', '₹5.00', '₹25.00']) expect(out).toContain(t)
  })
  it('offers a refresh when rows are saved but the balance is behind', () => {
    expect(html({ already_uploaded: true, balance_after: { total_earned: 12, available_balance: 7 } })).toContain('Refresh balance')
  })
})
