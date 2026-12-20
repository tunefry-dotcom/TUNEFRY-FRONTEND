import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import {
  MONTHS, WEEKDAYS, parseLocal, formatLocal, monthGrid, shiftMonth, to12h, from12h,
  displayLocal, dateKey, todayParts,
} from '../../lib/calendar.js'

// Dark calendar + time picker for the admin panel (the browser's native
// datetime-local control is unreadable on this theme). `value` / `onChange` use
// "YYYY-MM-DDTHH:mm"; `minValue` greys out earlier days. Esc or an outside click closes it.

const ACCENT = '#ff6b2b'
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5)
const QUICK_TIMES = [
  { label: '12:00 AM', h: 0, min: 0 },
  { label: '9:00 AM', h: 9, min: 0 },
  { label: '6:00 PM', h: 18, min: 0 },
  { label: '11:59 PM', h: 23, min: 59 },
]

const trigger = {
  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, width: '100%', boxSizing: 'border-box',
  background: '#0a0a0a', border: '1px solid #2a2a2a', borderRadius: 8, color: '#f0f0f0', padding: '.5rem .65rem',
  fontSize: '.85rem', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
}
// Where to put a popover of size (w, h) next to `rect` so it stays fully on screen:
// below the trigger if it fits, else above, else pinned to the viewport edge.
export function placePopover(rect, w, h, vw, vh, alignRight = false, gap = 6, pad = 8) {
  let left = alignRight ? rect.right - w : rect.left
  left = Math.max(pad, Math.min(left, vw - w - pad))
  let top = rect.bottom + gap
  if (top + h > vh - pad) {
    const above = rect.top - gap - h
    top = above >= pad ? above : Math.max(pad, vh - h - pad)
  }
  return { top, left }
}

const select = {
  background: '#0a0a0a', border: '1px solid #2a2a2a', borderRadius: 6, color: '#f0f0f0', padding: '.35rem .4rem',
  fontSize: '.82rem', fontFamily: 'inherit', cursor: 'pointer',
}

function CalendarIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ff8a4c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
}

export default function DateTimePicker({ id, value, onChange, placeholder = 'Pick date & time', minValue = '', alignRight = false }) {
  const [open, setOpen] = useState(false)
  const parsed = parseLocal(value)
  const today = todayParts()
  const [view, setView] = useState(() => ({ y: (parsed || today).y, m: (parsed || today).m }))
  const root = useRef(null)
  const pop = useRef(null)
  const [pos, setPos] = useState(null)

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => { if (root.current && !root.current.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    // The popover is position:fixed, so it would drift from its trigger if the page scrolled.
    const onScroll = (e) => { if (!pop.current || !pop.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onScroll)
    return () => {
      document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll, true); window.removeEventListener('resize', onScroll)
    }
  }, [open])

  // Measure the real popover once it is in the DOM, then place it on screen.
  useLayoutEffect(() => {
    if (!open || !root.current || !pop.current) return
    const r = root.current.getBoundingClientRect()
    const pr = pop.current.getBoundingClientRect()
    setPos(placePopover(r, pr.width, pr.height, window.innerWidth, window.innerHeight, alignRight))
  }, [open, view.m, view.y, alignRight])

  function toggle() {
    if (!open) { const p = parseLocal(value) || todayParts(); setView({ y: p.y, m: p.m }) }
    setPos(null)
    setOpen((o) => !o)
  }

  const time = parsed || { h: 0, min: 0 }
  const { hour12, pm } = to12h(time.h)
  const minKey = parseLocal(minValue) ? minValue.slice(0, 10) : ''

  function pickDay(c) {
    onChange(formatLocal({ y: c.y, m: c.m, d: c.d, h: time.h, min: time.min }))
    if (!c.inMonth) setView({ y: c.y, m: c.m })
  }
  function setTime(h, min) {
    const base = parsed || { ...today }
    onChange(formatLocal({ y: base.y, m: base.m, d: base.d, h, min }))
  }

  const cells = monthGrid(view.y, view.m)
  const selectedKey = parsed ? dateKey(parsed.y, parsed.m, parsed.d) : ''
  const todayKey = dateKey(today.y, today.m, today.d)
  const nav = (delta) => setView((v) => shiftMonth(v.y, v.m, delta))
  const navBtn = { background: 'transparent', border: '1px solid #2a2a2a', color: '#d1d5db', borderRadius: 6, width: 30, height: 30, cursor: 'pointer', fontSize: '1rem', lineHeight: 1 }

  return (
    <div ref={root} style={{ position: 'relative' }}>
      <button type="button" id={id} style={{ ...trigger, borderColor: open ? 'rgba(255,107,43,.6)' : '#2a2a2a' }}
        aria-haspopup="dialog" aria-expanded={open} onClick={toggle}>
        <span style={{ color: parsed ? '#f0f0f0' : '#6b7280' }}>{parsed ? displayLocal(value) : placeholder}</span>
        <CalendarIcon />
      </button>

      {open && (
        <div ref={pop} role="dialog" aria-label="Choose date and time"
          style={{ position: 'fixed', zIndex: 60, top: pos ? pos.top : -9999, left: pos ? pos.left : -9999, visibility: pos ? 'visible' : 'hidden', width: 296, background: '#121212', border: '1px solid #2a2a2a', borderRadius: 12, padding: 12, boxShadow: '0 18px 50px rgba(0,0,0,.65)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <button type="button" style={navBtn} onClick={() => nav(-1)} aria-label="Previous month">‹</button>
            <div style={{ fontWeight: 600, fontSize: '.9rem', color: '#f0f0f0' }}>{MONTHS[view.m]} {view.y}</div>
            <button type="button" style={navBtn} onClick={() => nav(1)} aria-label="Next month">›</button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2, marginBottom: 4 }}>
            {WEEKDAYS.map((w) => <div key={w} style={{ textAlign: 'center', fontSize: '.68rem', color: '#6b7280', padding: '4px 0' }}>{w}</div>)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2 }}>
            {cells.map((c) => {
              const key = dateKey(c.y, c.m, c.d)
              const selected = key === selectedKey
              const isToday = key === todayKey
              const before = minKey && key < minKey
              return (
                <button key={key} type="button" disabled={Boolean(before)} aria-pressed={selected}
                  aria-label={`${c.d} ${MONTHS[c.m]} ${c.y}`} onClick={() => pickDay(c)}
                  style={{
                    height: 31, borderRadius: 8, fontSize: '.8rem', fontFamily: 'inherit', cursor: before ? 'not-allowed' : 'pointer',
                    border: isToday && !selected ? `1px solid ${ACCENT}` : '1px solid transparent',
                    background: selected ? ACCENT : 'transparent',
                    color: selected ? '#fff' : before ? '#3f3f46' : c.inMonth ? '#e5e7eb' : '#52525b',
                    fontWeight: selected ? 700 : 400,
                  }}>
                  {c.d}
                </button>
              )
            })}
          </div>

          <div style={{ borderTop: '1px solid #232323', marginTop: 10, paddingTop: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '.72rem', color: '#9ca3af', marginRight: 2 }}>Time</span>
              <select aria-label="Hour" style={select} value={hour12} onChange={(e) => setTime(from12h(Number(e.target.value), pm), time.min)}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
              <span style={{ color: '#6b7280' }}>:</span>
              <select aria-label="Minute" style={select} value={time.min} onChange={(e) => setTime(time.h, Number(e.target.value))}>
                {(MINUTES.includes(time.min) ? MINUTES : [...MINUTES, time.min].sort((a, b) => a - b)).map((mm) => <option key={mm} value={mm}>{String(mm).padStart(2, '0')}</option>)}
              </select>
              <div role="group" aria-label="AM or PM" style={{ display: 'flex', border: '1px solid #2a2a2a', borderRadius: 6, overflow: 'hidden' }}>
                {[false, true].map((isPm) => (
                  <button key={String(isPm)} type="button" aria-pressed={pm === isPm} onClick={() => setTime(from12h(hour12, isPm), time.min)}
                    style={{ padding: '.35rem .6rem', fontSize: '.78rem', border: 'none', cursor: 'pointer', fontFamily: 'inherit', background: pm === isPm ? 'rgba(255,107,43,.2)' : '#0a0a0a', color: pm === isPm ? '#ff8a4c' : '#9ca3af', fontWeight: 600 }}>
                    {isPm ? 'PM' : 'AM'}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
              {QUICK_TIMES.map((q) => (
                <button key={q.label} type="button" onClick={() => setTime(q.h, q.min)}
                  style={{ padding: '.25rem .55rem', fontSize: '.72rem', borderRadius: 100, border: '1px solid #2a2a2a', background: '#0a0a0a', color: '#d1d5db', cursor: 'pointer', fontFamily: 'inherit' }}>
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>
            <button type="button" style={{ background: 'transparent', border: 'none', color: '#9ca3af', fontSize: '.8rem', cursor: 'pointer', fontFamily: 'inherit' }}
              onClick={() => { onChange(''); setOpen(false) }}>Clear</button>
            <button type="button" onClick={() => setOpen(false)}
              style={{ background: 'linear-gradient(135deg,#ff6b2b,#ff4500)', border: 'none', color: '#fff', borderRadius: 8, padding: '.4rem 1rem', fontSize: '.82rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
