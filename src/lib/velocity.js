// Pure helpers for the Overview "Streaming Velocity" chart. The bars come from
// GET /earnings/me `platforms[]` ({ platform_group, streams, revenue }).

export const UGC_GROUPS = new Set(['Facebook', 'TikTok'])

export const MAX_BARS = 8
export const MIN_BAR_PX = 14
export const MAX_BAR_PX = 180

// Indian compact count: 1,18,72,768 -> "1.19 Cr", 735781 -> "7.36 L", 11013 -> "11 K".
export function compactIN(n) {
  const v = Number(n) || 0
  const fmt = (x) => String(Math.round(x * 100) / 100)
  if (v >= 1e7) return `${fmt(v / 1e7)} Cr`
  if (v >= 1e5) return `${fmt(v / 1e5)} L`
  if (v >= 1e3) return `${fmt(v / 1e3)} K`
  return String(Math.round(v))
}

// sqrt scaling: one group often holds ~99% of streams, so a linear scale would
// flatten every other platform to nothing. Zero stays at the floor height.
export function barHeight(streams, max) {
  if (!max || max <= 0) return MIN_BAR_PX
  const ratio = Math.sqrt(Math.max(0, streams) / max)
  return Math.round(MIN_BAR_PX + ratio * (MAX_BAR_PX - MIN_BAR_PX))
}

// platforms -> bars: optional UGC filter (matches the Total Streams toggle),
// streams desc, capped, the top platform flagged `hot`. Zero-stream rows dropped.
export function buildVelocityBars(platforms, { includeUgc = true } = {}) {
  const rows = (Array.isArray(platforms) ? platforms : [])
    .filter((p) => (Number(p.streams) || 0) > 0)
    .filter((p) => includeUgc || !UGC_GROUPS.has(p.platform_group))
    .sort((a, b) => Number(b.streams) - Number(a.streams))
    .slice(0, MAX_BARS)
  const max = rows.length ? Number(rows[0].streams) : 0
  return rows.map((p, i) => ({
    label: p.platform_group,
    streams: Number(p.streams) || 0,
    revenue: Number(p.revenue) || 0,
    height: barHeight(Number(p.streams), max),
    hot: i === 0,
    delay: `${(i * 0.08).toFixed(2)}s`,
  }))
}

// { months, from:{month,year}, to:{month,year} } -> "Feb – Jul 2026" / "Jul 2026".
const SHORT = { January: 'Jan', February: 'Feb', March: 'Mar', April: 'Apr', May: 'May', June: 'Jun',
  July: 'Jul', August: 'Aug', September: 'Sep', October: 'Oct', November: 'Nov', December: 'Dec' }
export function periodText(period) {
  if (!period?.from || !period?.to) return ''
  const f = period.from, t = period.to
  const fm = SHORT[f.month] || f.month, tm = SHORT[t.month] || t.month
  if (f.year === t.year && f.month === t.month) return `${tm} ${t.year}`
  return f.year === t.year ? `${fm} – ${tm} ${t.year}` : `${fm} ${f.year} – ${tm} ${t.year}`
}

export const RANGE_OPTIONS = [
  { value: 'all', label: 'All time', months: null },
  { value: '3', label: 'Last 3 months', months: 3 },
  { value: '6', label: 'Last 6 months', months: 6 },
  { value: '12', label: 'Last 12 months', months: 12 },
]
