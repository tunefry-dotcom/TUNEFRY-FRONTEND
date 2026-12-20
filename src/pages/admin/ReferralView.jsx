import { useState, useEffect, useCallback } from 'react'
import { API_BASE as BASE } from '../../lib/config.js'
import { formatPct } from '../../lib/referrals.js'

// Admin "Refer & Earn": the one commission percentage that is paid to a referrer
// whenever a referred user's plan activates. A change applies to commissions
// credited AFTER it is saved; past earnings are an audit trail and stay as they were.
// The marketing page, the artist dashboard and the SEO tags all read this value.

const card = { background: '#111', border: '1px solid #1f1f1f', borderRadius: 12, padding: '1.1rem 1.25rem', marginBottom: '1.1rem' }
const input = { background: '#0a0a0a', border: '1px solid #2a2a2a', borderRadius: 8, color: '#f0f0f0', padding: '.5rem .65rem', fontSize: '.95rem', outline: 'none', width: 120, boxSizing: 'border-box' }
const btn = (primary, disabled) => ({
  padding: '.5rem 1rem', borderRadius: 8, fontSize: '.84rem', fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1,
  border: primary ? 'none' : '1px solid #2a2a2a', background: primary ? 'linear-gradient(135deg,#ff6b2b,#ff4500)' : '#141414', color: primary ? '#fff' : '#d1d5db',
})

export default function ReferralView({ secret, onSessionExpired }) {
  const [saved, setSaved] = useState(null) // number currently live
  const [value, setValue] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const H = { 'X-Admin-Secret': secret, 'Content-Type': 'application/json' }

  const call = useCallback(async (init) => {
    const res = await fetch(`${BASE}/admin/referral-settings`, { ...init, headers: H })
    if (res.status === 403) { onSessionExpired(); throw new Error('Session expired') }
    const body = await res.json().catch(() => ({}))
    if (!res.ok) {
      const d = body.detail
      throw new Error(typeof d === 'string' ? d : Array.isArray(d) ? d.map((x) => x.msg).join('; ') : `Error ${res.status}`)
    }
    return body
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secret, onSessionExpired])

  useEffect(() => {
    let alive = true
    call({ method: 'GET' })
      .then((d) => { if (alive) { setSaved(d.commission_pct); setValue(formatPct(d.commission_pct)) } })
      .catch((e) => { if (alive) setError(e.message) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [call])

  const num = Number(value)
  const valid = value.trim() !== '' && Number.isFinite(num) && num >= 0 && num <= 100
  const changed = valid && saved !== null && num !== Number(saved)

  const save = async () => {
    if (!confirm) { setConfirm(true); return }
    setSaving(true); setError(''); setNotice('')
    try {
      const d = await call({ method: 'PUT', body: JSON.stringify({ commission_pct: num }) })
      setSaved(d.commission_pct); setValue(formatPct(d.commission_pct)); setConfirm(false)
      setNotice(`Saved. Referrers now earn ${formatPct(d.commission_pct)}% on new plan purchases. The website updates within about a minute.`)
    } catch (e) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <div style={{ padding: '1.5rem 2rem', overflowY: 'auto', color: '#f0f0f0', maxWidth: 820 }}>
      <h1 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>Refer &amp; Earn</h1>
      <p style={{ color: '#9ca3af', fontSize: '.84rem', margin: '.35rem 0 1.25rem' }}>
        The commission paid to a referrer each time a referred user&apos;s plan activates. The new rate applies to
        purchases made after you save; commissions already credited are not changed. The public Refer &amp; Earn page,
        the artist dashboard and the search-result title all show this number.
      </p>

      {error && <div role="alert" style={{ ...card, borderColor: '#7f1d1d', color: '#fca5a5' }}>{error}</div>}
      {notice && <div role="status" style={{ ...card, borderColor: '#166534', color: '#86efac' }}>{notice}</div>}
      {loading && <div style={{ color: '#9ca3af' }}>Loading…</div>}

      {!loading && saved !== null && (
        <div style={card}>
          <div style={{ color: '#9ca3af', fontSize: '.72rem', letterSpacing: '.04em', textTransform: 'uppercase', marginBottom: 6 }}>
            Live commission: <span style={{ color: '#4ade80' }}>{formatPct(saved)}%</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <input id="ref-pct" style={input} inputMode="decimal" aria-label="Commission percent" value={value}
              onChange={(e) => { setValue(e.target.value.replace(/[^\d.]/g, '')); setConfirm(false); setNotice('') }} />
            <span style={{ color: '#9ca3af' }}>%</span>
            <button style={btn(true, !changed || saving)} disabled={!changed || saving} onClick={save}>
              {saving ? 'Saving…' : confirm ? `Confirm ${formatPct(num)}%` : 'Update'}
            </button>
            {confirm && <button style={btn(false, saving)} disabled={saving} onClick={() => setConfirm(false)}>Cancel</button>}
          </div>
          {value !== '' && !valid && <div style={{ color: '#fca5a5', fontSize: '.78rem', marginTop: 8 }}>Enter a number from 0 to 100.</div>}
          {valid && num === 0 && changed && (
            <div style={{ color: '#fbbf24', fontSize: '.78rem', marginTop: 8 }}>0% turns referral payouts off for new purchases.</div>
          )}
        </div>
      )}
    </div>
  )
}
