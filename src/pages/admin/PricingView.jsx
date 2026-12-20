import { useState, useEffect, useCallback } from 'react'
import { API_BASE as BASE } from '../../lib/config.js'
import DateTimePicker from '../../components/admin/DateTimePicker'
import { PLANS as SHIPPED_PLANS } from '../../data/plans.jsx'
import {
  PAID_PLANS, EVENT_PRESETS, STATUS_STYLE, emptyForm, formFromOffer, fmtIst, pctOff,
  validateOfferForm, offerBody,
} from '../../lib/pricingAdmin.js'

// Admin "Plans & Offers": edit each plan's main price and schedule named offer
// events (Diwali, Christmas, ...). The server decides what is charged and what
// every pricing page shows; this screen only edits the two tables behind it.

const card = { background: '#111', border: '1px solid #1f1f1f', borderRadius: 12, padding: '1.1rem 1.25rem', marginBottom: '1.1rem' }
const input = { background: '#0a0a0a', border: '1px solid #2a2a2a', borderRadius: 8, color: '#f0f0f0', padding: '.5rem .65rem', fontSize: '.85rem', outline: 'none', width: '100%', boxSizing: 'border-box' }
const label = { color: '#9ca3af', fontSize: '.72rem', letterSpacing: '.04em', textTransform: 'uppercase', marginBottom: 4, display: 'block' }
const btn = (primary, disabled) => ({
  padding: '.5rem 1rem', borderRadius: 8, fontSize: '.84rem', fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1,
  border: primary ? 'none' : '1px solid #2a2a2a', background: primary ? 'linear-gradient(135deg,#ff6b2b,#ff4500)' : '#141414', color: primary ? '#fff' : '#d1d5db',
})
const MARKS = [
  { v: 'green', label: 'Green tick' },
  { v: 'orange', label: 'Orange tick' },
  { v: 'faded', label: 'Faded tick' },
  { v: 'cross', label: 'Cross (not included)' },
]
const shippedFeats = (id) => (SHIPPED_PLANS.find((p) => p.id === id)?.feats || []).map(({ ck, text }) => ({ ck, text }))
const sameFeats = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const money = (n) => '₹' + Number(n).toLocaleString('en-IN')

export default function PricingView({ secret, onSessionExpired }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [prices, setPrices] = useState({}) // editable main prices (strings)
  const [savingPrices, setSavingPrices] = useState(false)
  const [confirmPrices, setConfirmPrices] = useState(false)

  const [form, setForm] = useState(null) // null = closed
  const [formError, setFormError] = useState('')
  const [confirmOffer, setConfirmOffer] = useState(false)
  const [savingOffer, setSavingOffer] = useState(false)

  const [openPlan, setOpenPlan] = useState(null) // plan id whose points are being edited
  const [featsDraft, setFeatsDraft] = useState([])
  const [featsConfirm, setFeatsConfirm] = useState(false)
  const [savingFeats, setSavingFeats] = useState(false)

  const H = { 'X-Admin-Secret': secret, 'Content-Type': 'application/json' }

  const apply = useCallback((snap) => {
    setData(snap)
    const next = {}
    for (const p of snap.plans) if (p.plan !== 'free') next[p.plan] = String(p.price_inr)
    setPrices(next)
  }, [])

  const call = useCallback(async (path, init) => {
    const res = await fetch(`${BASE}/admin/pricing${path}`, { ...init, headers: H })
    if (res.status === 403) { onSessionExpired(); throw new Error('Session expired') }
    const body = await res.json().catch(() => ({}))
    if (!res.ok) {
      const d = body.detail
      throw new Error(typeof d === 'string' ? d : Array.isArray(d) ? d.map((x) => x.msg).join('; ') : `Error ${res.status}`)
    }
    return body
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secret, onSessionExpired])

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { apply(await call('', { method: 'GET' })) } catch (e) { setError(e.message) } finally { setLoading(false) }
  }, [call, apply])

  useEffect(() => { load() }, [load])

  const listPrices = Object.fromEntries((data?.plans || []).map((p) => [p.plan, p.price_inr]))
  const dirtyPrices = (data?.plans || []).filter((p) => p.plan !== 'free' && String(p.price_inr) !== String(prices[p.plan] ?? '').trim())

  async function savePrices() {
    setSavingPrices(true); setError(''); setNotice('')
    try {
      const changed = Object.fromEntries(dirtyPrices.map((p) => [p.plan, Number(prices[p.plan])]))
      apply(await call('/plans', { method: 'PUT', body: JSON.stringify({ prices: changed }) }))
      setNotice('Main prices saved. Customers see them within a minute.')
      setConfirmPrices(false)
    } catch (e) { setError(e.message) } finally { setSavingPrices(false) }
  }

  const pricesValid = dirtyPrices.every((p) => Number.isInteger(Number(prices[p.plan])) && Number(prices[p.plan]) >= 1)

  async function saveOffer() {
    setSavingOffer(true); setFormError(''); setNotice('')
    try {
      const body = JSON.stringify(offerBody(form))
      apply(form.id
        ? await call(`/offers/${form.id}`, { method: 'PATCH', body })
        : await call('/offers', { method: 'POST', body }))
      setNotice(`"${form.name.trim()}" saved.`)
      setForm(null); setConfirmOffer(false)
    } catch (e) { setFormError(e.message); setConfirmOffer(false) } finally { setSavingOffer(false) }
  }

  function reviewOffer() {
    const problem = validateOfferForm(form, listPrices)
    if (problem) { setFormError(problem); return }
    setFormError(''); setConfirmOffer(true)
  }

  async function toggleOffer(o) {
    setError(''); setNotice('')
    try { apply(await call(`/offers/${o.id}`, { method: 'PATCH', body: JSON.stringify({ enabled: !o.enabled }) })) }
    catch (e) { setError(e.message) }
  }

  async function removeOffer(o) {
    if (!window.confirm(`Delete the "${o.name}" event? This cannot be undone.`)) return
    setError(''); setNotice('')
    try { apply(await call(`/offers/${o.id}`, { method: 'DELETE' })); setNotice(`"${o.name}" deleted.`) }
    catch (e) { setError(e.message) }
  }

  // What a plan shows today: the admin's saved list, else the shipped one.
  const currentFeats = (id) => {
    const saved = (data?.plans || []).find((p) => p.plan === id)?.feats
    return Array.isArray(saved) && saved.length ? saved.map(({ ck, text }) => ({ ck, text })) : shippedFeats(id)
  }
  function openFeats(id) {
    if (openPlan === id) { setOpenPlan(null); return }
    setOpenPlan(id); setFeatsDraft(currentFeats(id)); setFeatsConfirm(false); setError(''); setNotice('')
  }
  const editDraft = (fn) => { setFeatsDraft((d) => fn([...d])); setFeatsConfirm(false) }
  const featsProblem = featsDraft.find((f) => !f.text.trim()) ? 'Fill in or delete the empty point.' : ''
  const featsDirty = openPlan ? !sameFeats(featsDraft, currentFeats(openPlan)) : false

  async function saveFeats(list) {
    setSavingFeats(true); setError(''); setNotice('')
    try {
      apply(await call(`/plans/${openPlan}/feats`, { method: 'PUT', body: JSON.stringify({ feats: list }) }))
      setNotice(list.length ? 'Plan points saved. Customers see them within a minute.' : 'Plan points reset to the default list.')
      setOpenPlan(null); setFeatsConfirm(false)
    } catch (e) { setError(e.message) } finally { setSavingFeats(false) }
  }

  const setField = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setConfirmOffer(false); setFormError('') }
  const setPrice = (id, v) => { setForm((f) => ({ ...f, prices: { ...f.prices, [id]: v } })); setConfirmOffer(false); setFormError('') }

  const live = (data?.offers || []).find((o) => o.id === data?.active_offer_id)

  return (
    <div style={{ padding: '1.5rem 2rem', overflowY: 'auto', color: '#f0f0f0' }}>
      <h1 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>Plans &amp; Offers</h1>
      <p style={{ color: '#9ca3af', fontSize: '.84rem', margin: '.35rem 0 1.25rem' }}>
        Set each plan&apos;s main price and schedule events like Diwali or Christmas with their own offer prices.
        Offers start and stop on their own. Changes apply to checkout and every pricing page within about a minute.
      </p>

      {error && <div role="alert" style={{ ...card, borderColor: '#7f1d1d', color: '#fca5a5' }}>{error}</div>}
      {notice && <div role="status" style={{ ...card, borderColor: '#166534', color: '#86efac' }}>{notice}</div>}
      {loading && !data && <div style={{ color: '#9ca3af' }}>Loading…</div>}

      {data && (
        <>
          <div style={{ ...card, borderColor: live ? '#166534' : '#1f1f1f' }}>
            <strong>Right now: </strong>
            {live
              ? <span style={{ color: '#4ade80' }}>{live.name} is live, until {fmtIst(live.ends_at)}</span>
              : <span style={{ color: '#9ca3af' }}>no offer is running, customers pay the main prices</span>}
          </div>

          {/* Main prices */}
          <div style={card}>
            <div style={{ fontWeight: 600, marginBottom: '.75rem' }}>Main prices (per year, ₹)</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', gap: '.75rem' }}>
              {data.plans.filter((p) => p.plan !== 'free').map((p) => (
                <div key={p.plan}>
                  <label style={label} htmlFor={`price-${p.plan}`}>{p.name}</label>
                  <input id={`price-${p.plan}`} style={input} inputMode="numeric" value={prices[p.plan] ?? ''}
                    onChange={(e) => { setPrices((s) => ({ ...s, [p.plan]: e.target.value.replace(/[^\d]/g, '') })); setConfirmPrices(false) }} />
                  {p.offer_pct > 0 && (
                    <div style={{ color: '#4ade80', fontSize: '.72rem', marginTop: 3 }}>Charging {money(p.offer_price_inr)} now ({p.offer_pct}% off)</div>
                  )}
                </div>
              ))}
            </div>
            <div style={{ marginTop: '.9rem', display: 'flex', gap: '.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {!confirmPrices ? (
                <button style={btn(true, !dirtyPrices.length || !pricesValid)} disabled={!dirtyPrices.length || !pricesValid} onClick={() => setConfirmPrices(true)}>
                  Review changes
                </button>
              ) : (
                <>
                  <span style={{ color: '#fbbf24', fontSize: '.84rem' }}>
                    {dirtyPrices.map((p) => `${p.name}: ${money(p.price_inr)} → ${money(prices[p.plan])}`).join(' · ')}. Customers will be charged these.
                  </span>
                  <button style={btn(true, savingPrices)} disabled={savingPrices} onClick={savePrices}>{savingPrices ? 'Saving…' : 'Confirm & save'}</button>
                  <button style={btn(false)} onClick={() => setConfirmPrices(false)}>Cancel</button>
                </>
              )}
            </div>
          </div>

          {/* Plan feature points */}
          <div style={card}>
            <div style={{ fontWeight: 600, marginBottom: '.3rem' }}>Plan points</div>
            <div style={{ color: '#9ca3af', fontSize: '.8rem', marginBottom: '.8rem' }}>
              The tick / cross list on each plan card (Pricing page and Your Plan). Add, reword, reorder or delete points.
            </div>
            {data.plans.map((p) => {
              const isOpen = openPlan === p.plan
              const custom = Array.isArray(p.feats) && p.feats.length > 0
              return (
                <div key={p.plan} style={{ borderTop: '1px solid #1f1f1f', padding: '.6rem 0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <strong style={{ flex: 1, minWidth: 140 }}>{p.name}
                      <span style={{ color: custom ? '#4ade80' : '#6b7280', fontWeight: 400, fontSize: '.74rem', marginLeft: 8 }}>
                        {custom ? 'edited' : 'default list'}
                      </span>
                    </strong>
                    <button style={{ ...btn(false), padding: '.35rem .8rem' }} onClick={() => openFeats(p.plan)}>{isOpen ? 'Close' : 'Edit points'}</button>
                  </div>

                  {isOpen && (
                    <div style={{ marginTop: '.7rem' }}>
                      {featsDraft.map((f, i) => (
                        <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6, alignItems: 'center' }}>
                          <select aria-label={`Mark for point ${i + 1}`} style={{ ...input, width: 'auto', flexShrink: 0 }} value={f.ck}
                            onChange={(e) => editDraft((d) => { d[i] = { ...d[i], ck: e.target.value }; return d })}>
                            {MARKS.map((m) => <option key={m.v} value={m.v}>{m.label}</option>)}
                          </select>
                          <input aria-label={`Text for point ${i + 1}`} style={input} value={f.text} maxLength={120}
                            onChange={(e) => editDraft((d) => { d[i] = { ...d[i], text: e.target.value }; return d })} />
                          <button type="button" aria-label="Move up" disabled={i === 0} style={{ ...btn(false, i === 0), padding: '.4rem .6rem' }}
                            onClick={() => editDraft((d) => { [d[i - 1], d[i]] = [d[i], d[i - 1]]; return d })}>↑</button>
                          <button type="button" aria-label="Move down" disabled={i === featsDraft.length - 1} style={{ ...btn(false, i === featsDraft.length - 1), padding: '.4rem .6rem' }}
                            onClick={() => editDraft((d) => { [d[i + 1], d[i]] = [d[i], d[i + 1]]; return d })}>↓</button>
                          <button type="button" aria-label="Delete point" style={{ ...btn(false), padding: '.4rem .6rem', color: '#f87171' }}
                            onClick={() => editDraft((d) => { d.splice(i, 1); return d })}>✕</button>
                        </div>
                      ))}
                      <div style={{ display: 'flex', gap: '.6rem', alignItems: 'center', flexWrap: 'wrap', marginTop: '.6rem' }}>
                        <button style={btn(false, featsDraft.length >= 40)} disabled={featsDraft.length >= 40}
                          onClick={() => editDraft((d) => [...d, { ck: 'green', text: '' }])}>+ Add point</button>
                        {custom && <button style={btn(false)} onClick={() => saveFeats([])} disabled={savingFeats}>Reset to default list</button>}
                        {!featsConfirm ? (
                          <button style={btn(true, !featsDirty || !!featsProblem)} disabled={!featsDirty || !!featsProblem} onClick={() => setFeatsConfirm(true)}>Review changes</button>
                        ) : (
                          <>
                            <span style={{ color: '#fbbf24', fontSize: '.84rem' }}>This replaces the {p.name} card&apos;s list for every customer.</span>
                            <button style={btn(true, savingFeats)} disabled={savingFeats} onClick={() => saveFeats(featsDraft.map(({ ck, text }) => ({ ck, text: text.trim() })))}>{savingFeats ? 'Saving…' : 'Confirm & save'}</button>
                            <button style={btn(false)} onClick={() => setFeatsConfirm(false)}>Cancel</button>
                          </>
                        )}
                      </div>
                      {featsProblem && <div role="alert" style={{ color: '#fca5a5', fontSize: '.8rem', marginTop: 6 }}>{featsProblem}</div>}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Events */}
          <div style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.75rem' }}>
              <div style={{ fontWeight: 600 }}>Offer events</div>
              {!form && <button style={btn(true)} onClick={() => { setForm(emptyForm()); setNotice(''); setConfirmOffer(false) }}>+ New event</button>}
            </div>

            {form && (
              <div style={{ background: '#0c0c0c', border: '1px solid #262626', borderRadius: 10, padding: '1rem', marginBottom: '1rem' }}>
                <div style={{ fontWeight: 600, marginBottom: '.6rem' }}>{form.id ? 'Edit event' : 'New event'}</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: '.75rem' }}>
                  {EVENT_PRESETS.map((n) => (
                    <button key={n} type="button" style={{ ...btn(false), padding: '.3rem .7rem', fontSize: '.78rem' }}
                      onClick={() => setForm((f) => ({ ...f, name: n, label: `${n} Offer` }))}>{n}</button>
                  ))}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: '.75rem' }}>
                  <div><label style={label} htmlFor="ev-name">Event name</label>
                    <input id="ev-name" style={input} value={form.name} maxLength={80} onChange={(e) => setField('name', e.target.value)} placeholder="Christmas" /></div>
                  <div><label style={label} htmlFor="ev-label">Badge shown to customers</label>
                    <input id="ev-label" style={input} value={form.label} maxLength={60} onChange={(e) => setField('label', e.target.value)} placeholder="Christmas Offer" /></div>
                  <div><label style={label} htmlFor="ev-start">Starts (IST)</label>
                    <DateTimePicker id="ev-start" value={form.start} onChange={(v) => setField('start', v)} placeholder="Pick start date & time" /></div>
                  <div><label style={label} htmlFor="ev-end">Ends (IST)</label>
                    <DateTimePicker id="ev-end" value={form.end} minValue={form.start} alignRight onChange={(v) => setField('end', v)} placeholder="Pick end date & time" /></div>
                </div>

                <div style={{ ...label, marginTop: '.9rem' }}>Offer price per plan (leave blank = no discount)</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', gap: '.75rem' }}>
                  {PAID_PLANS.map(({ id, name }) => {
                    const raw = String(form.prices[id] ?? '').trim()
                    const pct = pctOff(listPrices[id], Number(raw))
                    return (
                      <div key={id}>
                        <label style={label} htmlFor={`offer-${id}`}>{name} <span style={{ color: '#6b7280' }}>(main {money(listPrices[id])})</span></label>
                        <input id={`offer-${id}`} style={input} inputMode="numeric" value={raw}
                          onChange={(e) => setPrice(id, e.target.value.replace(/[^\d]/g, ''))} />
                        {raw !== '' && <div style={{ color: pct ? '#4ade80' : '#f87171', fontSize: '.72rem', marginTop: 3 }}>
                          {pct ? `${money(listPrices[id])} → ${money(raw)} · ${pct}% off` : 'Must be below the main price'}</div>}
                      </div>
                    )
                  })}
                </div>

                <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: '.9rem', color: '#d1d5db', fontSize: '.85rem' }}>
                  <input type="checkbox" checked={form.enabled} onChange={(e) => setField('enabled', e.target.checked)} />
                  Enabled (untick to keep it saved but never run it)
                </label>

                {formError && <div role="alert" style={{ color: '#fca5a5', fontSize: '.84rem', marginTop: '.7rem' }}>{formError}</div>}

                <div style={{ marginTop: '.9rem', display: 'flex', gap: '.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  {!confirmOffer ? (
                    <button style={btn(true)} onClick={reviewOffer}>Review &amp; save</button>
                  ) : (
                    <>
                      <span style={{ color: '#fbbf24', fontSize: '.84rem' }}>
                        From {fmtIst(offerBody(form).starts_at)} to {fmtIst(offerBody(form).ends_at)}, buyers are charged the offer prices above.
                      </span>
                      <button style={btn(true, savingOffer)} disabled={savingOffer} onClick={saveOffer}>{savingOffer ? 'Saving…' : 'Confirm & save'}</button>
                    </>
                  )}
                  <button style={btn(false)} onClick={() => { setForm(null); setConfirmOffer(false); setFormError('') }}>Cancel</button>
                </div>
              </div>
            )}

            {data.offers.length === 0 && !form && <div style={{ color: '#6b7280', fontSize: '.85rem' }}>No events yet. Create one to schedule an offer.</div>}

            {data.offers.map((o) => {
              const st = STATUS_STYLE[o.status] || STATUS_STYLE.off
              return (
                <div key={o.id} style={{ borderTop: '1px solid #1f1f1f', padding: '.8rem 0', display: 'flex', gap: '1rem', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 240 }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <strong>{o.name}</strong>
                      <span style={{ background: st.bg, color: st.color, borderRadius: 100, padding: '2px 10px', fontSize: '.7rem', fontWeight: 600 }}>{st.text}</span>
                    </div>
                    <div style={{ color: '#9ca3af', fontSize: '.78rem', marginTop: 3 }}>{fmtIst(o.starts_at)} → {fmtIst(o.ends_at)}</div>
                    <div style={{ color: '#d1d5db', fontSize: '.8rem', marginTop: 4 }}>
                      {Object.entries(o.prices || {}).map(([k, v]) => `${PAID_PLANS.find((p) => p.id === k)?.name || k} ${money(v)}`).join(' · ')}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button style={{ ...btn(false), padding: '.35rem .8rem' }} onClick={() => { setForm(formFromOffer(o)); setNotice(''); setConfirmOffer(false); setFormError('') }}>Edit</button>
                    <button style={{ ...btn(false), padding: '.35rem .8rem' }} onClick={() => toggleOffer(o)}>{o.enabled ? 'Turn off' : 'Turn on'}</button>
                    <button style={{ ...btn(false), padding: '.35rem .8rem', color: '#f87171' }} onClick={() => removeOffer(o)}>Delete</button>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
