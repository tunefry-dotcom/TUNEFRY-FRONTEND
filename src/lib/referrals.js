// Refer & Earn API helpers. All calls send the session cookie.
import { API_BASE as BASE } from './config.js'

// { referral_code, referred_count, referrals: [{email, plan, joined_at}], total_referral_earned }
export async function getMyReferrals() {
  const res = await fetch(`${BASE}/referrals/me`, { credentials: 'include' })
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json()
}

// Public (no auth): { commission_pct } - the live, admin-set referral commission.
export async function getReferralSettings() {
  const res = await fetch(`${BASE}/referrals/settings`)
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json()
}

// 10 -> "10", 12.5 -> "12.5" (no trailing zeros), for "{pct}%" copy.
export function formatPct(n) {
  const v = Number(n)
  return Number.isFinite(v) ? String(Math.round(v * 100) / 100) : '10'
}
