// song_stats.period_month is a full English month NAME ("January" … "December"),
// not a number, so anything that sorts or labels months must look it up here.
export const MONTH_ORDER = {
  January: 1, February: 2, March: 3, April: 4, May: 5, June: 6,
  July: 7, August: 8, September: 9, October: 10, November: 11, December: 12,
}

export const MONTH_SHORT = {
  January: 'Jan', February: 'Feb', March: 'Mar', April: 'Apr', May: 'May', June: 'Jun',
  July: 'Jul', August: 'Aug', September: 'Sep', October: 'Oct', November: 'Nov', December: 'Dec',
}

// Chronological comparator for { month, year } rows.
export const byPeriod = (a, b) =>
  (a.year || 0) !== (b.year || 0)
    ? (a.year || 0) - (b.year || 0)
    : (MONTH_ORDER[a.month] || 0) - (MONTH_ORDER[b.month] || 0)

export const periodLabel = (m) => `${MONTH_SHORT[m.month] || m.month} ${m.year}`
