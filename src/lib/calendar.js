// Pure calendar helpers for the admin DateTimePicker. Values are plain local-time
// strings "YYYY-MM-DDTHH:mm" (the same shape <input type="datetime-local"> uses),
// with no timezone maths here: the caller tags them as IST (see pricingAdmin.js).

const pad = (n) => String(n).padStart(2, '0')

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

export function parseLocal(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value || '')
  if (!m) return null
  return { y: +m[1], m: +m[2] - 1, d: +m[3], h: +m[4], min: +m[5] }
}

export function formatLocal({ y, m, d, h, min }) {
  return `${y}-${pad(m + 1)}-${pad(d)}T${pad(h)}:${pad(min)}`
}

export function dateKey(y, m, d) {
  return `${y}-${pad(m + 1)}-${pad(d)}`
}

// 6 rows x 7 columns (Sunday first) covering month `m` of year `y`.
export function monthGrid(y, m) {
  const first = new Date(Date.UTC(y, m, 1))
  const start = first.getUTCDay()
  const cells = []
  for (let i = 0; i < 42; i++) {
    const dt = new Date(Date.UTC(y, m, 1 - start + i))
    cells.push({ y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate(), inMonth: dt.getUTCMonth() === m })
  }
  return cells
}

export function shiftMonth(y, m, delta) {
  const t = y * 12 + m + delta
  return { y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 }
}

// 24h -> { hour12: 1..12, pm: boolean }
export function to12h(h) {
  return { hour12: h % 12 === 0 ? 12 : h % 12, pm: h >= 12 }
}

export function from12h(hour12, pm) {
  return (hour12 % 12) + (pm ? 12 : 0)
}

// "24 Dec 2026, 12:00 AM" for the trigger button; '' for an empty value.
export function displayLocal(value) {
  const p = parseLocal(value)
  if (!p) return ''
  const { hour12, pm } = to12h(p.h)
  return `${p.d} ${MONTHS[p.m].slice(0, 3)} ${p.y}, ${hour12}:${pad(p.min)} ${pm ? 'PM' : 'AM'}`
}

// Calendar "today" for the viewer's own clock, as { y, m, d }.
export function todayParts(now = new Date()) {
  return { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() }
}
