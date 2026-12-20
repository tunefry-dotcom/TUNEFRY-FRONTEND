// Pure helpers for the admin "Plans & Offers" screen (src/pages/admin/PricingView.jsx).

export const PAID_PLANS = [
  { id: 'single-song', name: 'Single Song' },
  { id: 'starter', name: 'Starter' },
  { id: 'single-artist', name: 'Single Artist' },
  { id: 'double-artist', name: 'Double Artist' },
  { id: 'label', name: 'Label Plan' },
]

// Quick-pick events. The admin can still type anything.
export const EVENT_PRESETS = ['Diwali', 'Christmas', 'New Year', 'Holi', 'Independence Day', 'Black Friday']

const IST_OFFSET_MIN = 330

// <input type="datetime-local"> value ("2026-12-24T00:00") typed as IST -> ISO with +05:30.
export function istToIso(local) {
  if (!local) return ''
  const withSeconds = local.length === 16 ? `${local}:00` : local
  return `${withSeconds}+05:30`
}

// ISO instant -> datetime-local value in IST.
export function isoToIstLocal(iso) {
  if (!iso) return ''
  const ms = new Date(iso).getTime()
  if (Number.isNaN(ms)) return ''
  return new Date(ms + IST_OFFSET_MIN * 60000).toISOString().slice(0, 16)
}

export function fmtIst(iso) {
  if (!iso) return '-'
  const ms = new Date(iso).getTime()
  if (Number.isNaN(ms)) return '-'
  const d = new Date(ms + IST_OFFSET_MIN * 60000)
  const date = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  const time = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'UTC' })
  return `${date}, ${time} IST`
}

export function pctOff(list, offer) {
  if (!(list > 0) || !(offer > 0) || offer >= list) return 0
  return Math.round(((list - offer) * 100) / list)
}

// Client-side mirror of the server's validation (the server stays the authority).
// Returns an error string, or '' when the form is fine to submit.
export function validateOfferForm(form, listPrices) {
  if (!form.name.trim()) return 'Give the event a name.'
  if (!form.start || !form.end) return 'Set a start and an end date.'
  if (new Date(istToIso(form.end)) <= new Date(istToIso(form.start))) return 'End must be after start.'
  let any = false
  for (const { id, name } of PAID_PLANS) {
    const raw = String(form.prices[id] ?? '').trim()
    if (raw === '') continue
    const n = Number(raw)
    if (!Number.isInteger(n) || n < 1) return `${name}: offer price must be a whole number of rupees.`
    if (n >= listPrices[id]) return `${name}: offer ₹${n} must be below the main price ₹${listPrices[id]}.`
    any = true
  }
  return any ? '' : 'Set an offer price for at least one plan.'
}

// Form -> request body.
export function offerBody(form) {
  const prices = {}
  for (const { id } of PAID_PLANS) {
    const raw = String(form.prices[id] ?? '').trim()
    prices[id] = raw === '' ? null : Number(raw)
  }
  return {
    name: form.name.trim(),
    label: form.label.trim() || null,
    enabled: form.enabled,
    starts_at: istToIso(form.start),
    ends_at: istToIso(form.end),
    prices,
  }
}

export function emptyForm() {
  return { id: null, name: '', label: '', enabled: true, start: '', end: '', prices: {} }
}

export function formFromOffer(o) {
  const prices = {}
  for (const [k, v] of Object.entries(o.prices || {})) prices[k] = String(v)
  return {
    id: o.id, name: o.name || '', label: o.label || '', enabled: o.enabled !== false,
    start: isoToIstLocal(o.starts_at), end: isoToIstLocal(o.ends_at), prices,
  }
}

export const STATUS_STYLE = {
  live: { text: 'Live', color: '#4ade80', bg: 'rgba(74,222,128,.12)' },
  scheduled: { text: 'Scheduled', color: '#60a5fa', bg: 'rgba(96,165,250,.12)' },
  ended: { text: 'Ended', color: '#9ca3af', bg: 'rgba(156,163,175,.12)' },
  off: { text: 'Off', color: '#f87171', bg: 'rgba(248,113,113,.12)' },
}
