// Earnings + withdrawal API helpers. All calls send the session cookie.
import { API_BASE as BASE } from './config.js'

async function getJSON(path) {
  const res = await fetch(`${BASE}${path}`, { credentials: 'include' })
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json()
}

// { total_streams, total_revenue, available_balance, monthly, platforms, songs, period }
// `months` (optional) = trailing N months ending at the artist's latest data month;
// the response then carries `period` ({ months, from, to }); null otherwise.
export function getEarnings(months) {
  return getJSON(months ? `/earnings/me?months=${encodeURIComponent(months)}` : '/earnings/me')
}

// { song_title, platforms: [{platform_group, streams, revenue}], monthly: [...] }
export function getSongEarnings(submissionId) {
  return getJSON(`/earnings/songs/${encodeURIComponent(submissionId)}`)
}

// Same shape as getSongEarnings, keyed on the exact stats title — for Your Tracks
// rows that have no resolvable release.
export function getTrackEarnings(title) {
  return getJSON(`/earnings/tracks/detail?title=${encodeURIComponent(title)}`)
}

// { releases: [{ submission_id, streams, revenue }], unmatched_streams, unmatched_revenue }
// Per-release rollup for the Releases table (one request, no N+1).
export function getReleaseStats() {
  return getJSON('/earnings/releases')
}

// { available_balance, total_earned, total_withdrawn, min_withdrawal, eligible }
export function getBalance() {
  return getJSON('/earnings/balance')
}

// [{ id, amount, status, method, requested_at, processed_at, comment }]
// status is 'pending' | 'paid' | 'declined'; comment is the admin's note
// (required on paid/declined), null while still pending.
export function getWithdrawalHistory() {
  return getJSON('/withdrawals/me')
}

// body = { method: 'upi'|'bank', ...payout fields }. Amount is server-derived.
export async function requestWithdrawal(body) {
  const res = await fetch(`${BASE}/withdrawals`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(typeof data.detail === 'string' ? data.detail : 'Withdrawal request failed')
  }
  return data
}
